import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";

import { vicidialQuery, withVicidialTransaction } from "@/server/vicidial/db.server";
import { hashArtemisPassword, verifyArtemisPassword } from "./password.server";
import {
  destroyArtemisUserSession,
  readArtemisUserSession,
  writeArtemisUserSession,
  type ArtemisPermission,
  type ArtemisRole,
} from "./session.server";

type UserRow = RowDataPacket & {
  user_id: string; email: string; display_name: string; password_hash: string;
  role_name: ArtemisRole; email_verified_at: Date | string | null; active: number;
};
type PermissionRow = RowDataPacket & { permission_name: ArtemisPermission };

export function selectSingleArtemisIdentity<T>(rows: T[]) {
  return rows.length === 1 ? rows[0]! : null;
}

export function normalizeArtemisEmail(email: string) {
  return email.trim().toLowerCase();
}

export const BASELINE_ARTEMIS_USER_PERMISSIONS: ArtemisPermission[] = [
  "cockpit.access",
  "command_center.access",
  "calendar.manage",
  "tasks.manage",
];

export function requireEmailVerification() {
  return process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION !== "false";
}

async function permissions(userId: string): Promise<ArtemisPermission[]> {
  const rows = await vicidialQuery<PermissionRow>(
    "SELECT permission_name FROM artemis_user_permissions WHERE user_id=? AND allowed=1",
    [userId],
  );
  return rows.map((row) => row.permission_name);
}

async function establish(row: UserRow) {
  const granted = await permissions(row.user_id);
  const session = {
    sessionId: randomUUID(), userId: row.user_id, email: row.email,
    displayName: row.display_name, role: row.role_name, permissions: granted,
    emailVerified: Boolean(row.email_verified_at), startedAt: new Date().toISOString(),
  };
  await writeArtemisUserSession(session);
  return session;
}

/** Link a provider-verified email to exactly one existing, enabled Artemis person. */
export async function establishExistingArtemisUserByVerifiedEmail(rawEmail: string) {
  const email = normalizeArtemisEmail(rawEmail);
  const rows = await vicidialQuery<UserRow>(
    "SELECT * FROM artemis_users WHERE LOWER(email)=? AND active=1 ORDER BY created_at ASC LIMIT 2",
    [email],
  );
  const row = selectSingleArtemisIdentity(rows);
  if (!row)
    return { ok: false as const, reason: rows.length ? "duplicate_identity" as const : "identity_not_found" as const };
  const session = await establish(row);
  return { ok: true as const, session };
}

export async function signUp(input: { email: string; password: string; displayName: string }) {
  const email = normalizeArtemisEmail(input.email);
  const displayName = input.displayName.trim() || email.split("@")[0]!;
  if (!/^\S+@\S+\.\S+$/.test(email) || input.password.length < 10)
    return { ok: false as const, message: "Enter a valid email and a password of at least 10 characters." };
  const userId = randomUUID();
  const passwordHash = await hashArtemisPassword(input.password);
  const verificationRequired = requireEmailVerification();
  try {
    const existing = await vicidialQuery<RowDataPacket & { present: number }>(
      "SELECT 1 AS present FROM artemis_users WHERE email=? LIMIT 1", [email],
    );
    if (existing.length) return { ok: false as const, message: "An account with that email already exists." };
    await withVicidialTransaction(async (tx) => {
      await tx.execute(
        "INSERT INTO artemis_users (user_id,email,display_name,password_hash,role_name,email_verified_at,active) VALUES (?,?,?,?,?,IF(?,NULL,NOW()),1)",
        [userId, email, displayName.slice(0, 160), passwordHash, "standard_user", verificationRequired ? 1 : 0],
      );
      await tx.execute(
        "INSERT INTO artemis_user_profiles (user_id,timezone,locale) VALUES (?,'UTC','en-US')",
        [userId],
      );
      for (const permission of BASELINE_ARTEMIS_USER_PERMISSIONS)
        await tx.execute(
          "INSERT INTO artemis_user_permissions (user_id,permission_name,allowed) VALUES (?,?,1)",
          [userId, permission],
        );
    });
    if (verificationRequired)
      return { ok: true as const, authenticated: false as const, message: "Account created. Email verification is required before sign-in." };
    const rows = await vicidialQuery<UserRow>("SELECT * FROM artemis_users WHERE user_id=? LIMIT 1", [userId]);
    await establish(rows[0]!);
    return { ok: true as const, authenticated: true as const, message: "Account created." };
  } catch (error) {
    console.error("[artemis-auth] signup unavailable", { code: (error as { code?: string }).code });
    return { ok: false as const, message: "Account creation is temporarily unavailable." };
  }
}

export async function signIn(input: { email: string; password: string }) {
  const email = normalizeArtemisEmail(input.email);
  try {
    const rows = await vicidialQuery<UserRow>("SELECT * FROM artemis_users WHERE email=? AND active=1 LIMIT 1", [email]);
    const row = rows[0];
    if (!row || !(await verifyArtemisPassword(input.password, row.password_hash)))
      return { ok: false as const, message: "Invalid email or password." };
    if (requireEmailVerification() && !row.email_verified_at)
      return { ok: false as const, message: "Verify your email before signing in." };
    const session = await establish(row);
    return { ok: true as const, session };
  } catch (error) {
    console.error("[artemis-auth] signin unavailable", { code: (error as { code?: string }).code });
    return { ok: false as const, message: "Sign-in is temporarily unavailable." };
  }
}

export function isCanonicalAdministrator(session: Awaited<ReturnType<typeof establish>>) {
  return session.role === "super_admin" && session.permissions.includes("command_center.access");
}

export async function signInAdministrator(input: { email: string; password: string }) {
  const result = await signIn(input);
  if (!result.ok) return result;
  if (!isCanonicalAdministrator(result.session)) {
    await destroyArtemisUserSession();
    return {
      ok: false as const,
      message: "This Artemis account is not authorized for administrative access.",
    };
  }
  return result;
}

export async function signOut() {
  await destroyArtemisUserSession();
  return { ok: true as const };
}

export async function currentUser() {
  const session = await readArtemisUserSession();
  return {
    authenticated: Boolean(session), user: session,
    developmentAuthMode: !requireEmailVerification() && session?.role === "super_admin",
  };
}
