/**
 * Artemis administrative session cookie (server-only).
 *
 * Deliberately SEPARATE from the agent session cookie so administrative
 * authorization can never be inferred from an agent cockpit session (and vice
 * versa). Stores only a safe administrator profile — never a password.
 */
import { clearSession, getSession, updateSession } from "@tanstack/react-start/server";
import { createHash } from "node:crypto";

import { readVicidialConfig } from "./connector.server";

export type ArtemisAdminSessionData = {
  artemisAdminSessionId: string;
  startedAt: string;
  /** vicidial_users.user of the verified administrator. */
  user: string;
  fullName: string | null;
  userLevel: number;
  userGroupId: string | null;
  /** Dialer target this administrator was authorized against. */
  dialerId: string;
};

function sessionPassword(): string {
  const explicit = process.env["ARTEMIS_SESSION_SECRET"];
  if (explicit && explicit.length >= 32) return explicit;

  const cfg = readVicidialConfig();
  const material = cfg.ok
    ? `admin:${cfg.config.password}:${cfg.config.serverIp}:${cfg.config.database}`
    : "artemis-local-development-admin-session-material";
  return createHash("sha256").update(material).digest("hex");
}

function config() {
  return {
    password: sessionPassword(),
    name: "artemis-admin-session",
    // Administrative sessions are intentionally short-lived.
    maxAge: 60 * 60 * 2,
    cookie: { httpOnly: true, sameSite: "lax" as const, path: "/", secure: true },
  };
}

export async function readAdminSession(): Promise<ArtemisAdminSessionData | null> {
  try {
    const session = await getSession<ArtemisAdminSessionData>(config());
    const data = session.data;
    if (!data?.artemisAdminSessionId || !data.user) return null;
    return {
      artemisAdminSessionId: data.artemisAdminSessionId,
      startedAt: data.startedAt ?? new Date().toISOString(),
      user: data.user,
      fullName: data.fullName ?? null,
      userLevel: typeof data.userLevel === "number" ? data.userLevel : 0,
      userGroupId: data.userGroupId ?? null,
      dialerId: data.dialerId ?? "primary",
    };
  } catch {
    return null;
  }
}


export async function writeAdminSession(data: ArtemisAdminSessionData): Promise<void> {
  await updateSession(config(), data);
}

export async function destroyAdminSession(): Promise<void> {
  try {
    await clearSession(config());
  } catch {
    // Clearing an absent session is not an error.
  }
}
