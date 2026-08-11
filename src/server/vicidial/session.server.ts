/**
 * Artemis agent session cookie (server-only).
 *
 * Stores ONLY a safe authenticated profile (no passwords, no DB credentials).
 * The cookie is encrypted/signed by TanStack Start's session helper.
 */
import { clearSession, getSession, updateSession } from "@tanstack/react-start/server";
import { createHash } from "node:crypto";

import type { VicidialAgentUser, VicidialPhone } from "@/lib/vicidial/types";
import { readVicidialConfig } from "./connector.server";

/**
 * Stage 1 result. Holds only safe phone facts — the phone password is verified
 * once and never stored anywhere, in any form.
 */
export type ArtemisPhoneStageData = {
  phone: VicidialPhone;
  verifiedAt: string;
};

/**
 * Stage 4 result. Identifiers only — the MEETME conference extension VICIdial
 * uses as session_id, plus the row ids needed for a clean logout.
 */
export type ArtemisLiveSessionData = {
  confExten: string;
  sipUser: string;
  liveAgentId: string;
  agentLogId: string;
  startedAt: string;
};

export type ArtemisAgentSessionData = {
  artemisSessionId: string;
  startedAt: string;
  personId?: string | null;
  dialerIdentityId?: string | null;
  phoneAssignmentId?: string | null;
  /** Present once stage 1 (phone authentication) succeeded. */
  phoneStage: ArtemisPhoneStageData | null;
  /** Present once stage 2 (agent authentication) succeeded. */
  user: VicidialAgentUser | null;
  /** Campaign the agent selected in stage 2, when one exists. */
  campaignId: string | null;
  /** Present once stage 4 (VICIdial live-agent session) succeeded. */
  liveSession?: ArtemisLiveSessionData | null;
};

/**
 * Session encryption key. Prefers an explicit server secret; otherwise derives a
 * stable key from server-only VICIdial config so deployments work without extra
 * configuration. Never leaves the server.
 */
function sessionPassword(): string {
  const explicit = process.env["ARTEMIS_SESSION_SECRET"];
  if (explicit && explicit.length >= 32) return explicit;

  const cfg = readVicidialConfig();
  const material = cfg.ok
    ? `${cfg.config.password}:${cfg.config.serverIp}:${cfg.config.database}`
    : "artemis-local-development-session-material";
  return createHash("sha256").update(material).digest("hex");
}

function config() {
  return {
    password: sessionPassword(),
    name: "artemis-agent-session",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, sameSite: "lax" as const, path: "/", secure: true },
  };
}

export async function readAgentSession(): Promise<ArtemisAgentSessionData | null> {
  try {
    const session = await getSession<ArtemisAgentSessionData>(config());
    const data = session.data;
    if (!data?.artemisSessionId || !data.startedAt) return null;
    return {
      artemisSessionId: data.artemisSessionId,
      startedAt: data.startedAt,
      personId: data.personId ?? null,
      dialerIdentityId: data.dialerIdentityId ?? null,
      phoneAssignmentId: data.phoneAssignmentId ?? null,
      phoneStage: data.phoneStage ?? null,
      user: data.user?.user ? data.user : null,
      campaignId: data.campaignId ?? null,
      liveSession: data.liveSession ?? null,
    };
  } catch {
    return null;
  }
}

export async function writeAgentSession(data: ArtemisAgentSessionData): Promise<void> {
  await updateSession(config(), data);
}

export async function destroyAgentSession(): Promise<void> {
  try {
    await clearSession(config());
  } catch {
    // Clearing an absent session is not an error.
  }
}
