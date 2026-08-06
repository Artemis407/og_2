/**
 * Artemis agent session cookie (server-only).
 *
 * Stores ONLY a safe authenticated profile (no passwords, no DB credentials).
 * The cookie is encrypted/signed by TanStack Start's session helper.
 */
import { clearSession, getSession, updateSession } from "@tanstack/react-start/server";
import { createHash } from "node:crypto";

import type { VicidialAgentUser } from "@/lib/vicidial/types";
import { readVicidialConfig } from "./connector.server";

export type ArtemisAgentSessionData = {
  artemisSessionId: string;
  startedAt: string;
  user: VicidialAgentUser;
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
    if (!data?.artemisSessionId || !data.startedAt || !data.user?.user) return null;
    return {
      artemisSessionId: data.artemisSessionId,
      startedAt: data.startedAt,
      user: data.user,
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
