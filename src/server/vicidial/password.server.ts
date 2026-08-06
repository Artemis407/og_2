/**
 * VICIdial password verification (server-only).
 *
 * Isolated behind a single function so hashed-password support can be added
 * later without touching the login flow.
 *
 * Live installation facts (revision 4009 / schema 1744):
 *   pass_hash_enabled = 0  → plaintext comparison against vicidial_users.pass
 *   pass_cost = 2          → only relevant once hashing is enabled
 *   pass_key               → MUST NEVER be read into Artemis or the browser
 *
 * SECURITY: never logs, returns, or echoes any password material.
 */
import type { RowDataPacket } from "mysql2";

import { vicidialQuery } from "./db.server";

export type VicidialPasswordMode = "plaintext" | "hashed";

type SettingsRow = RowDataPacket & {
  pass_hash_enabled: number | string | null;
};

let cachedMode: { mode: VicidialPasswordMode; at: number } | null = null;
const MODE_TTL_MS = 60_000;

/**
 * Reads `system_settings.pass_hash_enabled` to decide how passwords are stored.
 * `pass_key` is deliberately NOT selected. Falls back to plaintext (the verified
 * current configuration) if the setting cannot be read.
 */
export async function getVicidialPasswordMode(): Promise<VicidialPasswordMode> {
  if (cachedMode && Date.now() - cachedMode.at < MODE_TTL_MS) return cachedMode.mode;

  let mode: VicidialPasswordMode = "plaintext";
  try {
    const rows = await vicidialQuery<SettingsRow>(
      "SELECT pass_hash_enabled FROM system_settings LIMIT 1",
    );
    const raw = rows[0]?.pass_hash_enabled;
    if (raw != null && String(raw).trim() !== "0" && String(raw).trim() !== "") {
      mode = "hashed";
    }
  } catch {
    // Unreadable setting must not change verified behaviour.
  }

  cachedMode = { mode, at: Date.now() };
  return mode;
}

/** Constant-time string comparison over UTF-8 bytes. */
function timingSafeEqualString(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  // Compare lengths without early-returning on content.
  let diff = ea.length === eb.length ? 0 : 1;
  const len = Math.max(ea.length, eb.length);
  for (let i = 0; i < len; i += 1) {
    diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Verifies a supplied password against the stored VICIdial value.
 *
 * @param supplied  plaintext password from the agent (never logged)
 * @param stored    value of vicidial_users.pass (never returned anywhere)
 */
export async function verifyVicidialPassword(
  supplied: string,
  stored: string | null,
): Promise<boolean> {
  if (!stored || supplied.length === 0) return false;

  const mode = await getVicidialPasswordMode();
  if (mode === "plaintext") {
    return timingSafeEqualString(supplied, stored);
  }

  // Hashed mode is not enabled on this installation. Fail closed rather than
  // guessing VICIdial's hash construction (which requires pass_key).
  console.warn("[vicidial] password hashing is enabled but unsupported by Artemis");
  return false;
}

/**
 * Verifies a supplied phone password against the stored `phones` credential.
 *
 * VICIdial's `pass_hash_enabled` setting governs *user* passwords; phone
 * credentials on this installation are stored verbatim. Kept separate so the
 * agent-password policy can evolve independently.
 *
 * SECURITY: never logs, returns, or echoes any credential material.
 */
export function verifyVicidialPhonePassword(supplied: string, stored: string | null): boolean {
  if (!stored || supplied.length === 0) return false;
  return timingSafeEqualString(supplied, stored);
}
