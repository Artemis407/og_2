/**
 * VICIdial agent authentication + session service (server-only).
 *
 * Reproduces the VERIFIED native VICIdial two-stage login contract:
 *   Stage 1 — phone authentication  (phones.login + phone credential)
 *   Stage 2 — agent authentication  (vicidial_users.user + pass) + campaign
 *
 * Milestone scope: READ-ONLY against VICIdial. No live-agent/session row is
 * written; that stage requires further inspection of the native implementation.
 */
import { randomUUID } from "node:crypto";

import type {
  ArtemisDialerBootstrapResult,
  VicidialCampaignDiscovery,
  VicidialCockpitBootstrap,
  VicidialLoginCapabilities,
  VicidialLoginField,
  VicidialLoginRequest,
  VicidialLoginResult,
  VicidialOperationalState,
  VicidialPhoneAuthResult,
  VicidialResolvedValue,
} from "@/lib/vicidial/contracts";
import type {
  VicidialAgentSession,
  VicidialAgentUser,
  VicidialCampaign,
  VicidialLiveAgentState,
} from "@/lib/vicidial/types";

import { isVicidialConfigured } from "./db.server";
import {
  authenticateAgent,
  authenticatePhone,
  findActiveAgentProfile,
  findAssignedPhone,
  findCampaignAccessDiagnostics,
  findConfiguredServer,
  findLiveAgentState,
  findLeadById,
  countReadyHopper,
  listCampaignDispositions,
  listCampaignPauseCodes,
  findUserGroup,
  listPermittedCampaigns,
  listPhonesForUser,
  touchLiveAgentHeartbeat,
} from "./repositories.server";
import { readAgentChannelState } from "./asterisk-readiness.server";
import { vicidialExecute } from "./db.server";

import { destroyAgentSession, readAgentSession, writeAgentSession } from "./session.server";
import { readAdminSession } from "./admin-session.server";

const GENERIC_FAILURE = "Invalid credentials or inactive account.";
const GENERIC_PHONE_FAILURE = "Invalid phone credentials or inactive phone.";
const BACKEND_UNAVAILABLE = "The telephony backend is temporarily unavailable. Please try again.";
const NO_CAMPAIGNS_MESSAGE = "Agent authenticated. No active campaigns are currently configured.";

export async function bootstrapMappedDialerSession(input: { personId: string }): Promise<ArtemisDialerBootstrapResult> {
  if (!isVicidialConfigured()) return { ok: false, reason: "not_configured", message: "VICIdial is not configured." };
  try {
    const { resolveDialerBinding } = await import("./identity-mapping.server");
    let binding = await resolveDialerBinding(input.personId).catch(() => null);
    if (!binding && input.personId.startsWith("vicidial:")) {
      const admin = await readAdminSession();
      if (admin?.user === input.personId.slice("vicidial:".length)) {
        binding = {
          personId: input.personId,
          dialerIdentityId: `vicidial:${admin.user}`,
          vicidialUser: admin.user,
          assignedPhone: { assignmentId: "initial-super-admin-phone", phoneLogin: "1001", extension: "1001", assignedAt: admin.startedAt },
        };
      }
    }
    if (!binding) return { ok: false, reason: "mapping_missing", message: "No dialer and phone assignment is configured for this Artemis account." };
    const server = await findConfiguredServer();
    if (!server) return { ok: false, reason: "unavailable", message: BACKEND_UNAVAILABLE };
    const [profile, phone] = await Promise.all([
      findActiveAgentProfile(binding.vicidialUser),
      findAssignedPhone({ phoneLogin: binding.assignedPhone.phoneLogin, extension: binding.assignedPhone.extension, serverIp: server.serverIp }),
    ]);
    if (!profile) return { ok: false, reason: "dialer_user_missing", message: "The assigned dialer identity is unavailable." };
    if (!phone) return { ok: false, reason: "phone_unavailable", message: "The assigned phone is unavailable." };
    const { campaigns } = await discoverCampaigns(profile);
    const now = new Date().toISOString();
    await writeAgentSession({ artemisSessionId: randomUUID(), startedAt: now, personId: binding.personId, dialerIdentityId: binding.dialerIdentityId, phoneAssignmentId: binding.assignedPhone.assignmentId, phoneStage: { phone, verifiedAt: now }, user: profile, campaignId: null, liveSession: null });
    return { ok: true, binding, campaigns: campaigns.filter((campaign) => campaign.active && campaign.permitted), message: `Dialer ${profile.user} is registered to extension ${phone.extension}. Select a campaign when you are ready; no call has been started.` };
  } catch {
    return { ok: false, reason: "unavailable", message: BACKEND_UNAVAILABLE };
  }
}

export async function prepareCurrentPersonDialerSession(): Promise<ArtemisDialerBootstrapResult> {
  const existing = await readAgentSession();
  if (existing?.personId && existing.phoneStage && existing.user) {
    const { campaigns } = await discoverCampaigns(existing.user);
    return {
      ok: true,
      binding: {
        personId: existing.personId,
        dialerIdentityId: existing.dialerIdentityId ?? "existing-session",
        vicidialUser: existing.user.user,
        assignedPhone: { assignmentId: existing.phoneAssignmentId ?? "existing-session", phoneLogin: existing.phoneStage.phone.phoneLogin, extension: existing.phoneStage.phone.extension, assignedAt: existing.phoneStage.verifiedAt },
      },
      campaigns: campaigns.filter((campaign) => campaign.active && campaign.permitted),
      message: "Existing phone registration reused; dialing remains paused.",
    };
  }
  const { readArtemisUserSession } = await import("@/server/auth/session.server");
  const person = await readArtemisUserSession();
  if (!person) return { ok: false, reason: "mapping_missing", message: "Authenticated Artemis account required." };
  return bootstrapMappedDialerSession({ personId: person.userId });
}

const PHONE_LOGIN_FIELD: VicidialLoginField = {
  key: "phoneLogin",
  label: "Phone login",
  secret: false,
  required: true,
  helpText: "The phone login registered for your station.",
};

const PHONE_PASSWORD_FIELD: VicidialLoginField = {
  key: "phonePassword",
  label: "Phone password",
  secret: true,
  required: true,
};

const USER_FIELD: VicidialLoginField = {
  key: "user",
  label: "Agent ID",
  secret: false,
  required: true,
  helpText: "Your VICIdial agent login.",
};

const PASSWORD_FIELD: VicidialLoginField = {
  key: "password",
  label: "Agent password",
  secret: true,
  required: true,
};

/**
 * Describes what the login form should collect. Server-derived values (server,
 * extension binding) are reported as `resolved` so the UI can say Artemis
 * handled them without exposing technical detail.
 */
export async function getLoginCapabilities(): Promise<VicidialLoginCapabilities> {
  if (!isVicidialConfigured()) {
    return {
      readiness: "not_configured",
      fields: [],
      resolved: [],
      server: null,
      message:
        "VICIdial is not configured for this environment yet. Agent sign-in stays in prototype mode.",
    };
  }

  let server: VicidialLoginCapabilities["server"] = null;
  try {
    const found = await findConfiguredServer();
    if (found) {
      server = { serverId: found.serverId, serverIp: found.serverIp, active: found.active };
    }
  } catch {
    // Unavailable backend must not break the login screen.
  }

  const resolved: VicidialResolvedValue[] = [];
  if (server) {
    resolved.push({
      key: "serverId",
      source: "derived",
      label: `Telephony server ${server.serverId}`,
    });
  }
  resolved.push({
    key: "extension",
    source: "derived",
    label: "Extension and dialplan resolved from your phone record",
  });

  return {
    readiness: "ready",
    fields: [PHONE_LOGIN_FIELD, PHONE_PASSWORD_FIELD, USER_FIELD, PASSWORD_FIELD],
    resolved,
    server,
    message: "VICIdial is connected. Authenticate your phone, then your agent session.",
  };
}

/* ----------------------- Stage 1 — phone authentication -------------------- */

/**
 * Real VICIdial phone authentication. The credential is verified server-side
 * against the live `phones` table and is never stored or returned.
 */
export async function authenticatePhoneStage(input: {
  phoneLogin: string;
  phonePassword: string;
}): Promise<VicidialPhoneAuthResult> {
  if (!isVicidialConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "VICIdial sign-in is not available in this environment.",
    };
  }

  const phoneLogin = input.phoneLogin.trim();
  const phonePassword = input.phonePassword;
  if (!phoneLogin || !phonePassword) {
    return { ok: false, reason: "invalid_phone_credentials", message: GENERIC_PHONE_FAILURE };
  }

  const server = await findConfiguredServer().catch(() => null);
  if (!server) {
    return { ok: false, reason: "unavailable", message: BACKEND_UNAVAILABLE };
  }

  let phone: Awaited<ReturnType<typeof authenticatePhone>>;
  try {
    phone = await authenticatePhone({
      phoneLogin,
      password: phonePassword,
      serverIp: server.serverIp,
    });
  } catch {
    return { ok: false, reason: "unavailable", message: BACKEND_UNAVAILABLE };
  }

  if (!phone) {
    return { ok: false, reason: "invalid_phone_credentials", message: GENERIC_PHONE_FAILURE };
  }

  // Stage 1 opens an Artemis session that carries ONLY safe phone facts.
  await writeAgentSession({
    artemisSessionId: randomUUID(),
    startedAt: new Date().toISOString(),
    phoneStage: { phone, verifiedAt: new Date().toISOString() },
    user: null,
    campaignId: null,
  });

  return {
    ok: true,
    phone,
    message: `Phone connected on extension ${phone.extension}. Continue with your agent credentials.`,
  };
}

/* -------------------------- Campaign discovery ----------------------------- */

async function discoverCampaigns(profile: VicidialAgentUser): Promise<{
  campaigns: VicidialCampaign[];
  userGroup: Awaited<ReturnType<typeof findUserGroup>>;
  discovery: VicidialCampaignDiscovery;
}> {
  const userGroup = profile.userGroupId ? await findUserGroup(profile.userGroupId) : null;

  const campaigns = await listPermittedCampaigns({
    user: profile.user,
    userGroupId: profile.userGroupId,
    ...(userGroup?.allowedCampaignIds ? { allowedCampaignIds: userGroup.allowedCampaignIds } : {}),
  }).catch(() => [] as VicidialCampaign[]);

  const permittedCampaigns = campaigns.filter((c) => c.permitted && c.active);

  // When nothing is selectable, explain WHY using real VICIdial state instead
  // of returning a silent empty selector.
  const diagnostics =
    permittedCampaigns.length === 0
      ? await findCampaignAccessDiagnostics({
          user: profile.user,
          ...(userGroup?.allowedCampaignIds
            ? { allowedCampaignIds: userGroup.allowedCampaignIds }
            : {}),
        }).catch(() => [])
      : [];

  const message =
    permittedCampaigns.length > 0
      ? "Select a campaign to start your session."
      : diagnostics.length > 0
        ? `No selectable campaign. ${diagnostics[0]!.detail}`
        : NO_CAMPAIGNS_MESSAGE;

  return {
    campaigns,
    userGroup,
    discovery: {
      ok: true,
      campaigns,
      permittedCampaigns,
      diagnostics,
      fresh: true,
      message,
    },
  };
}

/**
 * Re-queries the live backend for the authenticated agent's permitted campaigns
 * ("Refresh Campaign List"). Requires an authenticated agent session.
 */
export async function refreshPermittedCampaigns(input?: {
  user?: string;
  password?: string;
}): Promise<VicidialCampaignDiscovery> {
  const empty = (message: string): VicidialCampaignDiscovery => ({
    ok: false,
    campaigns: [],
    permittedCampaigns: [],
    diagnostics: [],
    fresh: false,
    message,
  });

  const stored = isVicidialConfigured() ? await readAgentSession() : null;
  let profile = stored?.user ?? null;

  // Allow refreshing before "Start Session" by validating the typed agent
  // credentials server-side first. Credentials are never persisted.
  if (!profile && stored?.phoneStage && input?.user && input?.password) {
    try {
      profile = await authenticateAgent({ user: input.user.trim(), password: input.password });
    } catch {
      return empty(BACKEND_UNAVAILABLE);
    }
    if (profile?.active) {
      await writeAgentSession({ ...stored, user: profile });
    } else {
      return empty(GENERIC_FAILURE);
    }
  }

  if (!profile) {
    return empty("Enter your agent credentials to load campaigns.");
  }

  try {
    const { discovery } = await discoverCampaigns(profile);
    return discovery;
  } catch {
    return empty(BACKEND_UNAVAILABLE);
  }
}

/* --------------------- Stage 2 — agent authentication ---------------------- */

function operationalFor(input: {
  authenticated: boolean;
  campaigns: VicidialCampaign[];
  phoneAssociated: boolean;
  /** The confirmed vicidial_live_agents row, when a stage-4 session exists. */
  liveAgent?: VicidialLiveAgentState | null;
}): VicidialOperationalState {
  const permitted = input.campaigns.filter((c) => c.permitted && c.active);
  const blockers: VicidialOperationalState["blockers"] = [];
  const liveSessionActive = Boolean(input.liveAgent && input.liveAgent.campaignId);

  if (!input.authenticated) blockers.push("not_authenticated");
  if (permitted.length === 0) blockers.push("no_active_campaign");
  if (!input.phoneAssociated) blockers.push("no_phone_association");
  if (input.authenticated && !liveSessionActive) blockers.push("live_agent_session_not_started");

  return {
    authenticated: input.authenticated,
    campaignSelectionRequired: permitted.length > 1,
    // Dialing is only advertised once VICIdial itself holds a live-agent row
    // for this agent on an active campaign.
    dialingAvailable:
      input.authenticated && input.phoneAssociated && liveSessionActive && permitted.length > 0,
    phoneAssociated: input.phoneAssociated,
    liveSessionActive,
    blockers,
  };
}

/**
 * Real agent authentication (native stage 2). Requires a verified phone stage.
 * Read-only: nothing is written to VICIdial. All failure modes collapse to one
 * safe generic message.
 */
export async function authenticateAgentSession(
  request: VicidialLoginRequest,
): Promise<VicidialLoginResult> {
  if (!isVicidialConfigured()) {
    return {
      ok: false,
      reason: "not_configured",
      message: "VICIdial sign-in is not available in this environment.",
    };
  }

  const stored = await readAgentSession();
  const phoneStage = stored?.phoneStage ?? null;
  if (!stored || !phoneStage) {
    return {
      ok: false,
      reason: "phone_stage_required",
      message: "Authenticate your phone connection first.",
      nextFields: [PHONE_LOGIN_FIELD, PHONE_PASSWORD_FIELD],
    };
  }

  const user = request.values.user?.trim() ?? "";
  const password = request.values.password ?? "";
  if (!user || !password) {
    return { ok: false, reason: "invalid_credentials", message: GENERIC_FAILURE };
  }

  let profile: Awaited<ReturnType<typeof authenticateAgent>>;
  try {
    profile = await authenticateAgent({ user, password });
  } catch {
    return { ok: false, reason: "unavailable", message: BACKEND_UNAVAILABLE };
  }

  if (!profile) {
    return { ok: false, reason: "invalid_credentials", message: GENERIC_FAILURE };
  }

  if (!profile.active) {
    return { ok: false, reason: "inactive_user", message: GENERIC_FAILURE };
  }

  const server = await findConfiguredServer().catch(() => null);
  const { campaigns, userGroup, discovery } = await discoverCampaigns(profile);

  // Persist the authenticated profile so campaign refresh and stage 4 can run.
  await writeAgentSession({
    artemisSessionId: stored.artemisSessionId,
    startedAt: stored.startedAt,
    phoneStage,
    user: profile,
    campaignId: null,
    liveSession: null,
  });

  // The requested campaign is honoured only if the live backend says the agent
  // is permitted on it. Never trusted from the browser.
  const requestedCampaignId = request.values.campaignId?.trim() || null;
  const campaign =
    (requestedCampaignId
      ? discovery.permittedCampaigns.find((c) => c.campaignId === requestedCampaignId)
      : null) ?? null;

  if (requestedCampaignId && !campaign) {
    return {
      ok: false,
      reason: "no_permitted_campaign",
      message:
        discovery.diagnostics.find((d) => d.campaignId === requestedCampaignId)?.detail ??
        "That campaign is not available to your agent profile.",
      campaigns: discovery.permittedCampaigns,
      campaignDiscovery: discovery,
    };
  }

  // A production agent session ALWAYS requires a selected permitted campaign.
  if (!campaign) {
    return {
      ok: false,
      reason:
        discovery.permittedCampaigns.length === 0
          ? "no_permitted_campaign"
          : "campaign_selection_required",
      message:
        discovery.permittedCampaigns.length === 0
          ? discovery.message
          : "Select a campaign, then start your session.",
      campaigns: discovery.permittedCampaigns,
      campaignDiscovery: discovery,
    };
  }

  // Stage 4 — the real VICIdial live-agent session. Nothing about the cockpit
  // is unlocked until this succeeds and the live-agent row is read back.
  const { establishVicidialLiveAgentSession } = await import("./live-session.server");
  const live = await establishVicidialLiveAgentSession({ campaignId: campaign.campaignId });

  if (!live.ok || !live.liveAgent) {
    // Keep the agent on step 2 with a safe operational error; the session cookie
    // retains phone + agent so they can retry or pick another campaign.
    await writeAgentSession({
      artemisSessionId: stored.artemisSessionId,
      startedAt: stored.startedAt,
      phoneStage,
      user: profile,
      campaignId: null,
      liveSession: null,
    });
    return {
      ok: false,
      reason: "live_session_failed",
      message: live.ok
        ? "The telephony server accepted the session but did not report an active agent. Please try again."
        : live.message,
      campaigns: discovery.permittedCampaigns,
      campaignDiscovery: discovery,
    };
  }

  const session: VicidialAgentSession = {
    artemisSessionId: stored.artemisSessionId,
    status: "active",
    startedAt: stored.startedAt,
    user: profile,
    server,
    phone: phoneStage.phone,
    campaign,
    availableCampaigns: campaigns,
    userGroup,
    liveAgent: live.liveAgent,
  };

  return { ok: true, session, campaignDiscovery: discovery, liveSession: live };
}

export async function endAgentSession(): Promise<{ ok: true }> {
  // VICIdial-side cleanup first, so no stale conference or live-agent row is
  // left behind even if the cookie is already gone.
  try {
    const { teardownVicidialLiveAgentSession } = await import("./live-session.server");
    await teardownVicidialLiveAgentSession();
  } catch {
    // Logout must always succeed for the agent.
  }
  await destroyAgentSession();
  return { ok: true };
}

/* ------------------------------ Cockpit bootstrap -------------------------- */

/** Cockpit bootstrap. Real data only — a phone-only session is NOT authenticated. */
export async function getCockpitBootstrap(): Promise<VicidialCockpitBootstrap> {
  const configured = isVicidialConfigured();
  const stored = configured ? await readAgentSession() : null;
  const profile = stored?.user ?? null;

  if (!configured || !stored || !profile) {
    return {
      mode: "prototype",
      session: null,
      operational: {
        authenticated: false,
        campaignSelectionRequired: false,
        dialingAvailable: false,
        phoneAssociated: Boolean(stored?.phoneStage),
        liveSessionActive: false,
        blockers: ["not_authenticated"],
      },
      reference: { campaigns: [], dispositions: [], pauseCodes: [] },
      runtime: {
        lead: null,
        callState: "offline",
        callerCode: null,
        conferenceId: null,
        hopperReady: 0,
        powerDialEnabled: false,
        lastChangedAt: null,
      },
      message: configured
        ? "VICIdial backend reachable. Complete phone and agent authentication to load live session data."
        : "Running in Artemis prototype mode.",
    };
  }

  const server = await findConfiguredServer().catch(() => null);
  const { campaigns, userGroup, discovery } = await discoverCampaigns(profile);

  const phone =
    stored.phoneStage?.phone ??
    (server
      ? (
          await listPhonesForUser({
            phoneLogin: profile.phoneLogin,
            serverIp: server.serverIp,
          }).catch(() => [])
        )[0]
      : null) ??
    null;

  const campaign = stored.campaignId
    ? (discovery.permittedCampaigns.find((c) => c.campaignId === stored.campaignId) ?? null)
    : null;

  // Native vicidial.php continuously refreshes this timestamp. Without the
  // equivalent heartbeat VDAD treats an otherwise connected Artemis agent as
  // unavailable and sends answered customers to the drop route.
  if (stored.liveSession && server) {
    await touchLiveAgentHeartbeat({
      liveAgentId: stored.liveSession.liveAgentId,
      user: profile.user,
      serverIp: server.serverIp,
    }).catch(() => false);
  }

  // Real VICIdial live-agent state, read only when a stage-4 session exists.
  let liveAgent =
    stored.liveSession && server
      ? await findLiveAgentState({ user: profile.user, serverIp: server.serverIp }).catch(
          () => null,
        )
      : null;

  // READY is an eligibility signal consumed by both manual and power dialing.
  // Reconcile it against Asterisk on every cockpit heartbeat so a browser
  // refresh, WebRTC loss, or agent-channel hangup cannot leave a phantom-ready
  // agent available to any campaign mode.
  if (
    liveAgent?.status?.toUpperCase() === "READY" &&
    stored.liveSession?.sipUser &&
    liveAgent.confExten &&
    server
  ) {
    const asteriskState = await readAgentChannelState(
      stored.liveSession.sipUser,
      liveAgent.confExten,
    ).catch(() => null);
    if (asteriskState && asteriskState !== "CONNECTED") {
      await vicidialExecute(
        "UPDATE vicidial_live_agents SET status='PAUSED',pause_code='PHONE',last_state_change=NOW(),last_update_time=NOW() WHERE user=? AND server_ip=? AND status='READY' LIMIT 1",
        [profile.user, server.serverIp],
      );
      liveAgent = { ...liveAgent, status: "PAUSED", pauseCode: "PHONE" };
    }
  }

  const operational = operationalFor({
    authenticated: true,
    campaigns,
    phoneAssociated: Boolean(phone),
    liveAgent,
  });

  const lead = liveAgent?.leadId ? await findLeadById(liveAgent.leadId).catch(() => null) : null;
  const hopperReady = campaign ? await countReadyHopper(campaign.campaignId).catch(() => 0) : 0;
  const rawStatus = (liveAgent?.status ?? "").toUpperCase();
  const callState = !liveAgent
    ? "connecting"
    : rawStatus === "INCALL"
      ? "incall"
      : rawStatus === "READY"
        ? "ready"
        : rawStatus === "PAUSED"
          ? "paused"
          : rawStatus === "QUEUE"
            ? "ringing"
            : rawStatus === "DISPO"
              ? "wrapup"
              : "connecting";
  const dispositions = campaign
    ? await listCampaignDispositions(campaign.campaignId).catch(() => [])
    : [];
  const pauseCodes = campaign
    ? await listCampaignPauseCodes(campaign.campaignId).catch(() => [])
    : [];

  const session: VicidialAgentSession = {
    artemisSessionId: stored.artemisSessionId,
    status: campaign ? "active" : "campaign_selection_required",
    startedAt: stored.startedAt,
    user: profile,
    server,
    phone,
    campaign,
    availableCampaigns: campaigns,
    userGroup,
    liveAgent,
  };

  return {
    mode: "vicidial",
    session,
    operational,
    reference: { campaigns, dispositions, pauseCodes },
    runtime: {
      lead,
      callState,
      callerCode: liveAgent?.callerId ?? null,
      conferenceId: liveAgent?.confExten ?? null,
      hopperReady,
      powerDialEnabled:
        campaign?.dialMethod !== "MANUAL" && Number(campaign?.autoDialLevel ?? 0) > 0,
      lastChangedAt: liveAgent?.lastUpdateAt ?? null,
    },
    message:
      discovery.permittedCampaigns.length === 0
        ? NO_CAMPAIGNS_MESSAGE
        : campaign
          ? `Agent authenticated on campaign ${campaign.campaignId}.`
          : "Agent authenticated. Select a campaign to continue.",
  };
}
