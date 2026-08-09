/**
 * Stage 4 — VICIdial live-agent session orchestration (server-only).
 *
 * Reproduces the FUNCTIONAL contract verified against this installation
 * (revision 4009 / db schema 1744, conf_engine = MEETME):
 *
 *   1. verify completed phone stage (native stage 1)
 *   2. verify authenticated active agent (native stage 2)
 *   3. verify a permitted, active, selected campaign
 *   4. resolve the active MEETME server
 *   5. resolve or reserve a `vicidial_conferences` room → conf_exten = session_id
 *   6. queue the agent-phone Originate in `vicidial_manager`
 *   7. insert `vicidial_live_agents` (branching on auto_dial_level)
 *   8. insert the `vicidial_agent_log` LOGIN record
 *   9. stamp `vicidial_campaigns.campaign_logindate`
 *
 * MEETME only: the conference extension is used verbatim — no CONFBRIDGE "2"
 * prefix. `conferences` is NOT used on this server.
 *
 * Asterisk consumes `vicidial_manager` asynchronously, so the session is
 * reported as `pending_asterisk` until the expected live-agent state is
 * observable. Dialing readiness is never asserted optimistically.
 */
import type { VicidialLiveSessionResult } from "@/lib/vicidial/contracts";
import { isVicidialConfigured, withVicidialTransaction } from "./db.server";
import {
  attachAgentLogId,
  clearStaleAgentSession,
  closeAgentLoginLog,
  findAssignedConference,
  findRecentAgentConference,
  findCampaignSessionDetail,
  findConfiguredServer,
  findLiveAgentState,
  insertAgentLoginLog,
  insertLiveAgent,
  insertUserDialLog,
  queueAgentLoginOriginate,
  releaseConference,
  resolveOrReserveConference,
  touchCampaignLoginDate,
} from "./repositories.server";
import { readAgentSession, writeAgentSession } from "./session.server";

const GENERIC_FAILURE = "The agent session could not be started. Please try again.";

/** Asterisk login context. Overridable per deployment; defaults to VICIdial's. */
function loginContext(): string {
  return process.env["VICIDIAL_LOGIN_CONTEXT"] || "default";
}

/** VICIdial-style login caller id (safe, non-secret, unique per attempt). */
function buildLoginCallerId(sipUser: string): string {
  const stamp = Math.floor(Date.now() / 1000)
    .toString()
    .slice(-8);
  const rand = Math.floor(Math.random() * 900 + 100);
  return `L${stamp}${rand}${sipUser}`.slice(0, 20);
}

/**
 * Establishes a real VICIdial live-agent session. Requires a selected, permitted
 * active campaign — it must never run without one, and never invents a campaign.
 */
export async function establishVicidialLiveAgentSession(input: {
  campaignId: string;
}): Promise<VicidialLiveSessionResult> {
  if (!isVicidialConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "VICIdial is not available in this environment.",
    };
  }

  const stored = await readAgentSession();
  const phoneStage = stored?.phoneStage ?? null;
  if (!stored || !phoneStage) {
    return {
      ok: false,
      reason: "phone_stage_required",
      message: "Authenticate your phone connection first.",
    };
  }

  const profile = stored.user;
  if (!profile || !profile.active) {
    return {
      ok: false,
      reason: "not_authenticated",
      message: "Authenticate your agent credentials first.",
    };
  }

  const campaignId = input.campaignId.trim();
  if (!campaignId) {
    return {
      ok: false,
      reason: "campaign_required",
      message: "Select an active campaign to start your session.",
    };
  }

  const server = await findConfiguredServer().catch(() => null);
  if (!server || !server.active) {
    return {
      ok: false,
      reason: "unavailable",
      message: "The telephony server is not available right now.",
    };
  }

  const detail = await findCampaignSessionDetail(campaignId).catch(() => null);
  if (!detail || !detail.campaign.active) {
    return {
      ok: false,
      reason: "campaign_required",
      message: "That campaign is not available to your agent profile.",
    };
  }

  const sipUser = phoneStage.phone.phoneLogin;
  const extension = phoneStage.phone.extension;
  const preferredAgentConference = await findRecentAgentConference(profile.user).catch(() => null);

  try {
    const outcome = await withVicidialTransaction(async (tx) => {
      // Minimum verified login-safe cleanup: only THIS agent's own stale rows on
      // THIS server. Broader native hopper/queue purges are intentionally not
      // mirrored, since they can affect other agents and in-progress calls.
      await clearStaleAgentSession({ user: profile.user, serverIp: server.serverIp, tx });

      const conference = await resolveOrReserveConference({
        sipUser,
        serverIp: server.serverIp,
        preferredAgentConference,
        tx,
      });
      if (!conference) {
        return { kind: "no_conference" as const };
      }

      const confExten = conference.conferenceId;
      const callerId = buildLoginCallerId(sipUser);

      // Native writes the user dial log before queuing the originate.
      const configuredProtocol = (phoneStage.phone.protocol ?? "SIP").toUpperCase();
      const dialProtocol =
        configuredProtocol === "IAX2" ? "IAX2" : configuredProtocol === "PJSIP" ? "PJSIP" : "SIP";
      await insertUserDialLog({
        user: profile.user,
        callerCode: callerId,
        confExten,
        loginContext: loginContext(),
        sipDial: `TEMP${dialProtocol}/${sipUser}-DiaL`,
        tx,
      });

      const originate = await queueAgentLoginOriginate({
        serverIp: server.serverIp,
        sipUser,
        protocol: phoneStage.phone.protocol,
        confExten,
        callerId,
        loginContext: loginContext(),
        tx,
      });

      const liveAgentId = await insertLiveAgent({
        user: profile.user,
        serverIp: server.serverIp,
        confExten,
        extension,
        campaignId,
        userLevel: profile.userLevel,
        autoDialLevelNumeric: detail.autoDialLevelNumeric,
        closerCampaigns: detail.closerCampaigns,
        tx,
      });

      const agentLogId = await insertAgentLoginLog({
        user: profile.user,
        serverIp: server.serverIp,
        campaignId,
        userGroup: profile.userGroupId,
        tx,
      });

      await attachAgentLogId({ liveAgentId, agentLogId, tx });
      await touchCampaignLoginDate({ campaignId, tx });

      return {
        kind: "created" as const,
        confExten,
        liveAgentId,
        agentLogId,
        manId: originate.manId,
      };
    });

    if (outcome.kind === "no_conference") {
      return {
        ok: false,
        reason: "no_conference_available",
        message: "No conference room is currently free on the telephony server. Please try again.",
      };
    }

    await writeAgentSession({
      ...stored,
      campaignId,
      liveSession: {
        confExten: outcome.confExten,
        sipUser,
        liveAgentId: String(outcome.liveAgentId),
        agentLogId: String(outcome.agentLogId),
        startedAt: new Date().toISOString(),
      },
    });

    // The originate is processed asynchronously by Asterisk; readiness is only
    // reported once the live-agent row is actually observable.
    const liveAgent = await findLiveAgentState({
      user: profile.user,
      serverIp: server.serverIp,
    }).catch(() => null);

    return {
      ok: true,
      sessionId: outcome.confExten,
      liveAgent,
      dialingReady: false,
      state: "pending_asterisk",
      message:
        "Agent session registered with the telephony server. Waiting for the phone channel to join the conference.",
    };
  } catch {
    // Any failure inside the transaction already rolled back the DB writes; the
    // conference reservation is released defensively in case it was committed
    // by an earlier attempt.
    await releaseConference({ sipUser, serverIp: server.serverIp }).catch(() => undefined);
    return { ok: false, reason: "unavailable", message: GENERIC_FAILURE };
  }
}

/**
 * VICIdial-compatible logout/cleanup. Closes the LOGIN agent-log record, removes
 * this agent's live-agent rows, and releases the conference room so no stale
 * conference or live-agent state is left behind.
 */
export async function teardownVicidialLiveAgentSession(): Promise<{ ok: true }> {
  if (!isVicidialConfigured()) return { ok: true };

  const stored = await readAgentSession();
  const live = stored?.liveSession ?? null;
  const user = stored?.user?.user ?? null;
  const server = await findConfiguredServer().catch(() => null);
  if (!server) return { ok: true };

  try {
    await withVicidialTransaction(async (tx) => {
      if (live?.agentLogId) {
        await closeAgentLoginLog({ agentLogId: Number(live.agentLogId), tx });
      }
      if (user) {
        await clearStaleAgentSession({ user, serverIp: server.serverIp, tx });
      }
      const sipUser = live?.sipUser ?? stored?.phoneStage?.phone.phoneLogin ?? null;
      if (sipUser) {
        // Only release the room still bound to this SIP user.
        const assigned = await findAssignedConference({ sipUser, serverIp: server.serverIp, tx });
        if (assigned) await releaseConference({ sipUser, serverIp: server.serverIp, tx });
      }
    });
  } catch {
    // Logout must never surface backend detail; the Artemis session is cleared
    // by the caller regardless.
  }

  return { ok: true };
}
