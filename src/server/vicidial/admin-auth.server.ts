/**
 * Administrative authentication + native VICIdial admin gateway (server-only).
 *
 * Artemis does NOT reimplement VICIdial administration. It authenticates a real
 * VICIdial administrative user, verifies administrative privilege, and then hands
 * the authorized administrator to the NATIVE VICIdial administration interface,
 * whose own authentication boundary is left completely intact.
 *
 * SECURITY:
 *  - Passwords are compared server-side only and never logged, returned, or
 *    placed in a URL or query string.
 *  - Admin authorization lives in its own encrypted cookie.
 *  - No VICIdial core PHP is modified and no native authentication is bypassed.
 */
import type { RowDataPacket } from "mysql2";
import { randomUUID } from "node:crypto";

import type {
  AdminGatewayStatus,
  AdminLoginResult,
  AdminSessionSummary,
} from "@/lib/vicidial/admin-contracts";
import {
  VicidialNotConfiguredError,
  VicidialUnavailableError,
  isVicidialConfigured,
  vicidialQuery,
} from "./db.server";
import { verifyVicidialPassword } from "./password.server";
import { destroyAdminSession, readAdminSession, writeAdminSession } from "./admin-session.server";
import { discoverNativeAdminEntryPoint, resolveDialerTarget } from "./dialer-registry.server";

/**
 * Minimum `vicidial_users.user_level` treated as administrative.
 *
 * VICIdial reserves levels 8–9 for administration; agents are typically 1–4 and
 * level 7 is a limited supervisor/report role. Default therefore is 8, and it is
 * configurable for installations with a stricter or looser convention.
 */
export function minimumAdminUserLevel(): number {
  const raw = process.env["ARTEMIS_ADMIN_MIN_USER_LEVEL"];
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 9) return parsed;
  return 8;
}

/**
 * Normalizes a native VICIdial administrative permission flag.
 *
 * VICIdial installations store `modify_*` permissions inconsistently: some use
 * the Y/N enum convention, others store numeric/tinyint 1/0 (and some return
 * them as strings through the driver). The shared `yn()` helper only understands
 * Y/N and maps everything else to `null`, which silently denied privilege to
 * genuine administrators. This normalizer is intentionally scoped to the
 * administrative privilege check and does not change `yn()` for other callers.
 *
 * Rules: 1 / "1" / Y / "Y" / true -> true; 0 / "0" / N / "N" / false -> false;
 * anything else (including null/undefined/unknown text) -> null.
 */
export function normalizeAdminPermissionFlag(value: unknown): boolean | null {
  if (value == null) return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
    return null;
  }
  if (typeof value === "bigint") {
    if (value === 1n) return true;
    if (value === 0n) return false;
    return null;
  }
  if (Buffer.isBuffer(value)) return normalizeAdminPermissionFlag(value.toString("utf8"));
  const v = String(value).trim().toUpperCase();
  if (v === "1" || v === "Y" || v === "YES" || v === "TRUE") return true;
  if (v === "0" || v === "N" || v === "NO" || v === "FALSE") return false;
  return null;
}

/**
 * Native VICIdial administrative permission columns. Presence is detected at
 * runtime (never assumed) so Artemis cannot emit a bad-field query.
 */
const ADMIN_PERMISSION_CANDIDATES = [
  "modify_users",
  "modify_campaigns",
  "modify_lists",
  "modify_scripts",
  "modify_servers",
  "modify_ingroups",
  "modify_shifts",
  "modify_phones",
  "modify_carriers",
  "modify_call_times",
  "modify_statuses",
  "user_group",
] as const;

type AdminUserRow = RowDataPacket & {
  user: string;
  pass: string | null;
  full_name: string | null;
  user_level: number | string | null;
  user_group: string | null;
  active: string | null;
};

let cachedAdminColumns: { columns: string[]; at: number } | null = null;
const COLUMN_TTL_MS = 5 * 60_000;

/** Detects which administrative permission columns exist on this installation. */
async function detectAdminPermissionColumns(): Promise<string[]> {
  if (cachedAdminColumns && Date.now() - cachedAdminColumns.at < COLUMN_TTL_MS) {
    return cachedAdminColumns.columns;
  }
  let columns: string[] = [];
  try {
    const rows = await vicidialQuery<RowDataPacket & { column_name: string }>(
      "SELECT COLUMN_NAME AS column_name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vicidial_users' AND COLUMN_NAME IN (?)",
      [[...ADMIN_PERMISSION_CANDIDATES]],
    );
    const found = new Set(rows.map((r) => String(r.column_name)));
    columns = ADMIN_PERMISSION_CANDIDATES.filter(
      (c) => c !== "user_group" && found.has(c),
    ) as string[];
  } catch {
    columns = [];
  }
  cachedAdminColumns = { columns, at: Date.now() };
  return columns;
}

/** Public gateway status for the Administrative Login screen. No secrets. */
export async function getAdminGatewayStatus(dialerId?: string): Promise<AdminGatewayStatus> {
  const configured = isVicidialConfigured();
  const target = resolveDialerTarget(dialerId);
  const session = await readAdminSession();

  if (!configured || !target) {
    return {
      configured: false,
      dialers: [],
      selectedDialerId: null,
      nativeAdmin: null,
      minimumUserLevel: minimumAdminUserLevel(),
      session: toSummary(session),
      message:
        "Administrative access is unavailable because this Artemis instance is not connected to a dialer.",
    };
  }

  const entryPoint = await discoverNativeAdminEntryPoint(target.dialerId);

  return {
    configured: true,
    dialers: [{ dialerId: target.dialerId, label: target.label, isDefault: target.isDefault }],
    selectedDialerId: target.dialerId,
    nativeAdmin: {
      available: Boolean(entryPoint.path),
      // The internal base URL is never exposed; only the browser URL, if any.
      publicUrl: entryPoint.publicUrl,
      needsProxyConfiguration: entryPoint.needsProxyConfiguration,
      requiresNativeSignIn: true,
      message: entryPoint.message,
    },
    minimumUserLevel: minimumAdminUserLevel(),
    session: toSummary(session),
    message: entryPoint.message,
  };
}

function toSummary(
  session: Awaited<ReturnType<typeof readAdminSession>>,
): AdminSessionSummary | null {
  if (!session) return null;
  return {
    user: session.user,
    fullName: session.fullName,
    userLevel: session.userLevel,
    dialerId: session.dialerId,
    startedAt: session.startedAt,
  };
}

/**
 * Diagnostic stages of the administrative login flow. Stage names are safe to
 * log: they describe *where* the flow was, never *what* was supplied.
 */
export type AdminLoginStage =
  | "resolve_dialer"
  | "detect_permissions"
  | "load_admin_user"
  | "verify_password"
  | "privilege_check"
  | "write_admin_session"
  | "discover_native_admin"
  | "completed";

/**
 * Emits a credential-free diagnostic line for journalctl.
 *
 * Only the stage and non-sensitive error identity (name/code/message) are
 * logged. Never passwords (supplied or stored), DB credentials, session
 * secrets, cookies, or SQL parameter values.
 */
function logAdminLoginFailure(stage: AdminLoginStage, error: unknown): void {
  const err = error as { name?: unknown; code?: unknown; message?: unknown } | null;
  const safe = {
    stage,
    code: typeof err?.code === "string" ? err.code : null,
    name: typeof err?.name === "string" ? err.name : typeof error,
    message: typeof err?.message === "string" ? err.message.slice(0, 300) : "unknown error",
  };
  console.error("[vicidial-admin] login failed", safe);
}

/**
 * Authenticates a real VICIdial administrator.
 *
 * Requirements (all enforced server-side):
 *  - the account exists and is `active = 'Y'`
 *  - the password verifies against `vicidial_users.pass`
 *  - `user_level >= minimumAdminUserLevel()`
 *  - when native administrative permission columns exist, at least one is enabled
 *
 * A valid *agent* credential is therefore never sufficient.
 *
 * Unexpected exceptions never escape to the client RPC: they are logged with a
 * safe stage marker and reported as `unavailable`.
 */
export async function authenticateAdministrator(input: {
  user: string;
  password: string;
  dialerId?: string;
}): Promise<AdminLoginResult> {
  let stage: AdminLoginStage = "resolve_dialer";
  try {
    const user = input.user.trim();
    const target = resolveDialerTarget(input.dialerId);

    if (!isVicidialConfigured() || !target) {
      return {
        ok: false,
        reason: "not_configured",
        message: "Administrative access is unavailable because no dialer is connected.",
      };
    }

    if (!user || !input.password) {
      return {
        ok: false,
        reason: "invalid_credentials",
        message: "Enter your VICIdial administrator username and password.",
      };
    }

    stage = "detect_permissions";
    const permissionColumns = await detectAdminPermissionColumns();
    const columns = [
      "user",
      "pass",
      "full_name",
      "user_level",
      "user_group",
      "active",
      ...permissionColumns,
    ].join(", ");

    stage = "load_admin_user";
    let row: AdminUserRow | undefined;
    try {
      const rows = await vicidialQuery<AdminUserRow>(
        `SELECT ${columns} FROM vicidial_users WHERE user = ? AND active = 'Y' LIMIT 1`,
        [user],
      );
      row = rows[0];
    } catch (error) {
      if (error instanceof VicidialNotConfiguredError) {
        return {
          ok: false,
          reason: "not_configured",
          message: "Administrative access is unavailable because no dialer is connected.",
        };
      }
      if (error instanceof VicidialUnavailableError) {
        logAdminLoginFailure(stage, error);
        return {
          ok: false,
          reason: "unavailable",
          message: "The dialer is temporarily unreachable. Please try again.",
        };
      }
      throw error;
    }

    // Unknown user, wrong password and inactive account are indistinguishable.
    stage = "verify_password";
    const passwordOk = row ? await verifyVicidialPassword(input.password, row.pass ?? null) : false;
    if (row) row.pass = null;
    if (!row || !passwordOk) {
      return {
        ok: false,
        reason: "invalid_credentials",
        message: "Those administrator credentials were not accepted.",
      };
    }

    stage = "privilege_check";
    const levelRaw = row.user_level;
    const parsedLevel = levelRaw == null ? Number.NaN : Number.parseInt(String(levelRaw), 10);
    const userLevel = Number.isFinite(parsedLevel) ? parsedLevel : 0;
    const minimum = minimumAdminUserLevel();

    const hasAdminPermission =
      permissionColumns.length === 0 ||
      permissionColumns.some(
        (column) => normalizeAdminPermissionFlag(row?.[column] as unknown) === true,
      );

    if (userLevel < minimum || !hasAdminPermission) {
      return {
        ok: false,
        reason: "insufficient_privilege",
        message:
          "This account is not authorized for dialer administration. Administrative access requires an administrator-level VICIdial user.",
      };
    }

    stage = "write_admin_session";
    await writeAdminSession({
      artemisAdminSessionId: randomUUID(),
      startedAt: new Date().toISOString(),
      user: String(row.user),
      fullName: row.full_name ?? null,
      userLevel,
      userGroupId: row.user_group ? String(row.user_group) : null,
      dialerId: target.dialerId,
    });
    try {
      const { writeArtemisUserSession } = await import("@/server/auth/session.server");
      await writeArtemisUserSession({
        sessionId: randomUUID(),
        userId: `vicidial:${String(row.user)}`,
        email: `${String(row.user)}@vicidial.artemis.local`,
        displayName: row.full_name ?? String(row.user),
        role: "super_admin",
        permissions: ["cockpit.access", "command_center.access"],
        emailVerified: true,
        startedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("[artemis-auth] person-session bridge unavailable", { name: error instanceof Error ? error.name : typeof error });
    }

    stage = "discover_native_admin";
    const entryPoint = await discoverNativeAdminEntryPoint(target.dialerId);

    stage = "completed";
    return {
      ok: true,
      session: {
        user: String(row.user),
        fullName: row.full_name ?? null,
        userLevel,
        dialerId: target.dialerId,
        startedAt: new Date().toISOString(),
      },
      nativeAdmin: {
        available: Boolean(entryPoint.path),
        publicUrl: entryPoint.publicUrl,
        needsProxyConfiguration: entryPoint.needsProxyConfiguration,
        // Native VICIdial keeps its own PHP/HTTP authentication. Artemis authorizes
        // the hand-off; it never fakes or injects a native session.
        requiresNativeSignIn: true,
        message: entryPoint.message,
      },
      message: entryPoint.publicUrl
        ? "Administrator verified. Continue to the native dialer administration interface and sign in there."
        : entryPoint.message,
    };
  } catch (error) {
    logAdminLoginFailure(stage, error);
    return {
      ok: false,
      reason: "unavailable",
      message: "Administrative sign-in is temporarily unavailable. Please try again.",
    };
  }
}

export async function endAdminSession(): Promise<{ ok: true }> {
  await destroyAdminSession();
  return { ok: true };
}

/** Test seam — clears the detected-column cache. */
export function __resetAdminColumnCache(): void {
  cachedAdminColumns = null;
}
