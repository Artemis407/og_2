/**
 * VICIdial agent authentication + session service (server-only).
 *
 * Milestone scope: READ-ONLY against VICIdial. Authenticates the agent, loads
 * safe permissions, resolves phone association, loads active campaigns, and
 * returns a typed cockpit bootstrap. No live-agent session is created.
 */
import { randomUUID } from "node:crypto";

import type {
  VicidialCockpitBootstrap,
  VicidialLoginCapabilities,
  VicidialLoginField,
  VicidialLoginRequest,
  VicidialLoginResult,
  VicidialOperationalState,
  VicidialResolvedValue,
} from "@/lib/vicidial/contracts";
import type { VicidialAgentSession, VicidialCampaign } from "@/lib/vicidial/types";
import { isVicidialConfigured } from "./db.server";
import {
  authenticateAgent,
  findConfiguredServer,
  findUserGroup,
  listPermittedCampaigns,
  listPhonesForUser,
} from "./repositories.server";
import { destroyAgentSession, readAgentSession, writeAgentSession } from "./session.server";

const GENERIC_FAILURE = "Invalid credentials or inactive account.";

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
 * phone, campaign) are reported as `resolved` so the UI can say Artemis handled
 * them without asking the agent.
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
    key: "phoneLogin",
    source: "derived",
    label: "Phone / extension resolved from your VICIdial profile",
  });

  return {
    readiness: "ready",
    fields: [USER_FIELD, PASSWORD_FIELD],
    resolved,
    server,
    message: "VICIdial is connected. Sign in with your VICIdial agent credentials.",
  };
}

function operationalFor(input: {
  authenticated: boolean;
  campaigns: VicidialCampaign[];
  phoneAssociated: boolean;
}): VicidialOperationalState {
  const permitted = input.campaigns.filter((c) => c.permitted && c.active);
  const blockers: VicidialOperationalState["blockers"] = [];

  if (!input.authenticated) blockers.push("not_authenticated");
  if (permitted.length === 0) blockers.push("no_active_campaign");
  if (!input.phoneAssociated) blockers.push("no_phone_association");
  if (input.authenticated) blockers.push("live_agent_session_not_started");

  return {
    authenticated: input.authenticated,
    campaignSelectionRequired: permitted.length > 1,
    dialingAvailable: false,
    phoneAssociated: input.phoneAssociated,
    blockers,
  };
}

/**
 * Real agent authentication. Read-only: nothing is written to VICIdial.
 * All failure modes collapse to one safe generic message.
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

  const user = request.values.user?.trim() ?? "";
  const password = request.values.password ?? "";
  if (!user || !password) {
    return { ok: false, reason: "invalid_credentials", message: GENERIC_FAILURE };
  }

  let profile: Awaited<ReturnType<typeof authenticateAgent>>;
  try {
    profile = await authenticateAgent({ user, password });
  } catch {
    return {
      ok: false,
      reason: "unavailable",
      message: "The telephony backend is temporarily unavailable. Please try again.",
    };
  }

  if (!profile) {
    return { ok: false, reason: "invalid_credentials", message: GENERIC_FAILURE };
  }

  const server = await findConfiguredServer().catch(() => null);

  const userGroup = profile.userGroupId ? await findUserGroup(profile.userGroupId) : null;

  const campaigns = await listPermittedCampaigns({
    user: profile.user,
    userGroupId: profile.userGroupId,
    ...(userGroup?.allowedCampaignIds ? { allowedCampaignIds: userGroup.allowedCampaignIds } : {}),
  }).catch(() => [] as VicidialCampaign[]);

  const phones = server
    ? await listPhonesForUser({
        phoneLogin: profile.phoneLogin,
        serverIp: server.serverIp,
      }).catch(() => [])
    : [];

  const session: VicidialAgentSession = {
    artemisSessionId: randomUUID(),
    status: "active",
    startedAt: new Date().toISOString(),
    user: profile,
    server,
    phone: phones[0] ?? null,
    campaign: null,
    availableCampaigns: campaigns,
    userGroup,
    liveAgent: null,
  };

  await writeAgentSession({
    artemisSessionId: session.artemisSessionId,
    startedAt: session.startedAt,
    user: profile,
  });

  return { ok: true, session };
}

export async function endAgentSession(): Promise<{ ok: true }> {
  await destroyAgentSession();
  return { ok: true };
}

/** Cockpit bootstrap. Real data when an agent session exists, prototype otherwise. */
export async function getCockpitBootstrap(): Promise<VicidialCockpitBootstrap> {
  const configured = isVicidialConfigured();
  const stored = configured ? await readAgentSession() : null;

  if (!configured || !stored) {
    return {
      mode: "prototype",
      session: null,
      operational: {
        authenticated: false,
        campaignSelectionRequired: false,
        dialingAvailable: false,
        phoneAssociated: false,
        blockers: ["not_authenticated"],
      },
      reference: { campaigns: [], dispositions: [], pauseCodes: [] },
      message: configured
        ? "VICIdial backend reachable. Sign in as a VICIdial agent to load live session data."
        : "Running in Artemis prototype mode.",
    };
  }

  const profile = stored.user;
  const server = await findConfiguredServer().catch(() => null);
  const userGroup = profile.userGroupId ? await findUserGroup(profile.userGroupId) : null;

  const campaigns = await listPermittedCampaigns({
    user: profile.user,
    userGroupId: profile.userGroupId,
    ...(userGroup?.allowedCampaignIds ? { allowedCampaignIds: userGroup.allowedCampaignIds } : {}),
  }).catch(() => [] as VicidialCampaign[]);

  const phones = server
    ? await listPhonesForUser({ phoneLogin: profile.phoneLogin, serverIp: server.serverIp }).catch(
        () => [],
      )
    : [];

  const operational = operationalFor({
    authenticated: true,
    campaigns,
    phoneAssociated: phones.length > 0,
  });

  const session: VicidialAgentSession = {
    artemisSessionId: stored.artemisSessionId,
    status: "active",
    startedAt: stored.startedAt,
    user: profile,
    server,
    phone: phones[0] ?? null,
    campaign: null,
    availableCampaigns: campaigns,
    userGroup,
    liveAgent: null,
  };

  const permitted = campaigns.filter((c) => c.permitted && c.active);

  return {
    mode: "vicidial",
    session,
    operational,
    reference: { campaigns, dispositions: [], pauseCodes: [] },
    message:
      permitted.length === 0
        ? "Agent authenticated. No active campaigns are currently configured."
        : "Agent authenticated. Select a campaign to continue.",
  };
}
