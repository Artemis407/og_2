import { clearSession, getSession, updateSession } from "@tanstack/react-start/server";
import { createHash } from "node:crypto";

import { readVicidialConfig } from "@/server/vicidial/connector.server";

export type ArtemisPermission =
  | "cockpit.access"
  | "command_center.access"
  | "admin.settings.manage"
  | "users.manage"
  | "agents.manage"
  | "calendar.manage"
  | "tasks.manage"
  | "shared_services.manage";
export type ArtemisRole = "standard_user" | "super_admin";
export type ArtemisUserSession = {
  sessionId: string;
  userId: string;
  email: string;
  displayName: string;
  role: ArtemisRole;
  permissions: ArtemisPermission[];
  emailVerified: boolean;
  startedAt: string;
};

export function artemisSessionPassword() {
  const explicit = process.env.ARTEMIS_SESSION_SECRET;
  if (explicit && explicit.length >= 32) return explicit;
  const config = readVicidialConfig();
  const material = config.ok
    ? `person:${config.config.password}:${config.config.serverIp}:${config.config.database}`
    : "artemis-local-development-person-session-material";
  return createHash("sha256").update(material).digest("hex");
}

function config() {
  return {
    password: artemisSessionPassword(),
    name: "artemis-person-session",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, sameSite: "lax" as const, path: "/", secure: true },
  };
}

export async function readArtemisUserSession(): Promise<ArtemisUserSession | null> {
  try {
    const data = (await getSession<ArtemisUserSession>(config())).data;
    if (!data?.sessionId || !data.userId || !data.email) return null;
    return {
      sessionId: data.sessionId,
      userId: data.userId,
      email: data.email,
      displayName: data.displayName ?? data.email,
      role: data.role === "super_admin" ? "super_admin" : "standard_user",
      permissions: Array.isArray(data.permissions) ? data.permissions : [],
      emailVerified: Boolean(data.emailVerified),
      startedAt: data.startedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function writeArtemisUserSession(data: ArtemisUserSession) {
  await updateSession(config(), data);
}

export async function destroyArtemisUserSession() {
  try { await clearSession(config()); } catch { /* An absent cookie is already signed out. */ }
}

export function hasArtemisPermission(
  session: ArtemisUserSession | null,
  permission: ArtemisPermission,
) {
  return Boolean(session?.permissions.includes(permission));
}
