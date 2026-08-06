/**
 * VICIdial repository layer (server-only).
 *
 * Each repository is the single place where SQL for a VICIdial concept lives.
 * Queries use ONLY columns confirmed against the live installation
 * (revision 4009 / db schema 1744) — see `docs/vicidial-schema-inspection.md`.
 *
 * Methods that still need schema confirmation throw `VicidialSchemaPendingError`
 * so the failure is explicit rather than a silent, guessed query.
 *
 * SECURITY: `vicidial_users.pass` is read only inside `authenticateAgent` and is
 * never returned. `phone_pass` and `system_settings.pass_key` are never selected.
 */
import type { RowDataPacket } from "mysql2";

import type {
  VicidialServer,
  VicidialAgentUser,
  VicidialCampaign,
  VicidialPermissionFlags,
  VicidialPhone,
  VicidialUserGroup,
  VicidialLiveAgentState,
} from "@/lib/vicidial/types";
import { vicidialQuery, vicidialServerIp, yn } from "./db.server";
import { verifyVicidialPassword, verifyVicidialPhonePassword } from "./password.server";

export class VicidialSchemaPendingError extends Error {
  constructor(what: string) {
    super(
      `VICIdial schema confirmation pending for: ${what}. Run the schema inspection block before enabling this path.`,
    );
    this.name = "VicidialSchemaPendingError";
  }
}

/* ---------------------------------- Servers --------------------------------- */

type ServerRow = RowDataPacket & {
  server_id: string;
  server_ip: string;
  server_description: string | null;
  active: string | null;
  active_asterisk_server: string | null;
};

/**
 * Resolves the server Artemis binds sessions to. Confirmed columns only
 * (`servers.server_id/server_ip/active/active_asterisk_server` are verified by
 * the existing health check).
 */
export async function findConfiguredServer(): Promise<VicidialServer | null> {
  const ip = vicidialServerIp();
  if (!ip) return null;

  const rows = await vicidialQuery<ServerRow>(
    "SELECT server_id, server_ip, server_description, active, active_asterisk_server FROM servers WHERE server_ip = ? LIMIT 1",
    [ip],
  );
  const row = rows[0];
  if (!row) return null;

  return {
    serverId: String(row.server_id),
    serverIp: String(row.server_ip),
    serverDescription: row.server_description ?? null,
    active: yn(row.active) === true,
    activeAsteriskServer: yn(row.active_asterisk_server),
  };
}

/* ----------------------------------- Users ---------------------------------- */

type UserRow = RowDataPacket & {
  user_id: number | string | null;
  user: string;
  pass: string | null;
  full_name: string | null;
  user_level: number | string | null;
  user_group: string | null;
  phone_login: string | null;
  active: string | null;
  change_agent_campaign: string | null;
  agent_choose_ingroups: string | null;
  scheduled_callbacks: string | null;
  agentonly_callbacks: string | null;
  agentcall_manual: string | null;
  vicidial_recording: string | null;
  vicidial_transfers: string | null;
  vdc_agent_api_access: string | null;
};

/** Permission columns Artemis reads. Confirmed present on this installation. */
const PERMISSION_COLUMNS = [
  "change_agent_campaign",
  "agent_choose_ingroups",
  "scheduled_callbacks",
  "agentonly_callbacks",
  "agentcall_manual",
  "vicidial_recording",
  "vicidial_transfers",
  "vdc_agent_api_access",
] as const;

const PERMISSION_MAP: Record<(typeof PERMISSION_COLUMNS)[number], keyof VicidialPermissionFlags> = {
  change_agent_campaign: "changeAgentCampaign",
  agent_choose_ingroups: "agentChooseIngroups",
  scheduled_callbacks: "scheduledCallbacks",
  agentonly_callbacks: "agentOnlyCallbacks",
  agentcall_manual: "agentCallManual",
  vicidial_recording: "vicidialRecording",
  vicidial_transfers: "vicidialTransfers",
  vdc_agent_api_access: "vdcAgentApiAccess",
};

/**
 * Normalizes a VICIdial permission value.
 *
 * Some of these columns are multi-value enums (e.g. recording/transfer modes),
 * so the raw value is preserved by the caller and the normalized capability
 * simply means "not disabled".
 */
function normalizePermission(raw: string | null): boolean | undefined {
  if (raw == null) return undefined;
  const v = String(raw).trim().toUpperCase();
  if (v === "") return undefined;
  if (v === "Y" || v === "1") return true;
  if (v === "N" || v === "0" || v === "DISABLED" || v === "NEVER") return false;
  // Non-boolean enum value that is not an explicit "off" state.
  return true;
}

function toAgentUser(row: UserRow): VicidialAgentUser {
  const permissions: VicidialPermissionFlags = {};
  const rawPermissions: Record<string, string> = {};

  for (const column of PERMISSION_COLUMNS) {
    const raw = row[column];
    if (raw == null) continue;
    rawPermissions[column] = String(raw);
    const normalized = normalizePermission(raw);
    if (normalized !== undefined) permissions[PERMISSION_MAP[column]] = normalized;
  }

  const levelRaw = row.user_level;
  const level = levelRaw == null ? null : Number.parseInt(String(levelRaw), 10);
  const phoneLogin = row.phone_login ? String(row.phone_login) : null;

  return {
    user: String(row.user),
    userId: row.user_id == null ? null : String(row.user_id),
    fullName: row.full_name ?? null,
    active: yn(row.active) === true,
    userGroupId: row.user_group ? String(row.user_group) : null,
    userLevel: Number.isFinite(level) ? level : null,
    permissions,
    rawPermissions,
    hasPhoneLogin: !!phoneLogin,
    phoneLogin,
  };
}

/**
 * Authenticates an agent against `vicidial_users`.
 *
 * Requires `active = 'Y'`. Returns null for unknown user, wrong password, or an
 * inactive account — callers must not distinguish between these cases.
 */
export async function authenticateAgent(input: {
  user: string;
  password: string;
}): Promise<VicidialAgentUser | null> {
  const columns = [
    "user_id",
    "user",
    "pass",
    "full_name",
    "user_level",
    "user_group",
    "phone_login",
    "active",
    ...PERMISSION_COLUMNS,
  ].join(", ");

  const rows = await vicidialQuery<UserRow>(
    `SELECT ${columns} FROM vicidial_users WHERE user = ? AND active = 'Y' LIMIT 1`,
    [input.user],
  );
  const row = rows[0];
  if (!row) return null;

  const ok = await verifyVicidialPassword(input.password, row.pass ?? null);
  if (!ok) return null;

  const profile = toAgentUser(row);
  // Defensive: never let the credential escape this scope.
  row.pass = null;
  return profile;
}

type UserGroupRow = RowDataPacket & {
  user_group: string;
  group_name: string | null;
  allowed_campaigns: string | null;
};

export async function findUserGroup(userGroupId: string): Promise<VicidialUserGroup | null> {
  try {
    const rows = await vicidialQuery<UserGroupRow>(
      "SELECT user_group, group_name, allowed_campaigns FROM vicidial_user_groups WHERE user_group = ? LIMIT 1",
      [userGroupId],
    );
    const row = rows[0];
    if (!row) return null;

    const allowedRaw = (row.allowed_campaigns ?? "").trim();
    const allowedCampaignIds = allowedRaw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s !== "-");

    return {
      userGroupId: String(row.user_group),
      groupName: row.group_name ?? null,
      allowedCampaignIds,
    };
  } catch {
    return null;
  }
}

/* ----------------------------------- Phones -------------------------------- */

type PhoneRow = RowDataPacket & {
  extension: string;
  login: string;
  dialplan_number: string | null;
  voicemail_id: string | null;
  server_ip: string;
  active: string | null;
  protocol: string | null;
};

/**
 * Lists active phones associated with an agent's `phone_login`, scoped to the
 * configured server. `phone_pass` is never selected.
 */
export async function listPhonesForUser(input: {
  phoneLogin: string | null;
  serverIp: string;
}): Promise<VicidialPhone[]> {
  if (!input.phoneLogin) return [];

  const rows = await vicidialQuery<PhoneRow>(
    "SELECT extension, login, dialplan_number, voicemail_id, server_ip, active, protocol FROM phones WHERE login = ? AND server_ip = ? AND active = 'Y' ORDER BY extension LIMIT 25",
    [input.phoneLogin, input.serverIp],
  );

  return rows.map((row) => ({
    extension: String(row.extension),
    phoneLogin: String(row.login),
    dialplanNumber: row.dialplan_number ?? null,
    voicemailId: row.voicemail_id ?? null,
    serverIp: String(row.server_ip),
    active: yn(row.active) === true,
    protocol: row.protocol ?? null,
    autoAssigned: true,
  }));
}

/* --------------------- Phone authentication (native stage 1) --------------- */

type ColumnRow = RowDataPacket & { COLUMN_NAME: string };

let phonesColumnsCache: { columns: Set<string>; at: number } | null = null;
const PHONES_COLUMNS_TTL_MS = 5 * 60_000;

/**
 * Reads the real column list of `phones` from the live installation, so the
 * phone-login query is built from confirmed columns instead of guessed ones.
 */
async function phonesColumns(): Promise<Set<string>> {
  if (phonesColumnsCache && Date.now() - phonesColumnsCache.at < PHONES_COLUMNS_TTL_MS) {
    return phonesColumnsCache.columns;
  }
  const rows = await vicidialQuery<ColumnRow>(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'phones'",
  );
  const columns = new Set(rows.map((r) => String(r.COLUMN_NAME)));
  phonesColumnsCache = { columns, at: Date.now() };
  return columns;
}

/** Safe, non-secret phone columns Artemis reads when present. */
const PHONE_SAFE_COLUMNS = [
  "extension",
  "login",
  "dialplan_number",
  "voicemail_id",
  "server_ip",
  "active",
  "protocol",
  "phone_type",
  "phone_ip",
  "fullname",
] as const;

/** Candidate password column names; only the one that exists is used. */
const PHONE_SECRET_CANDIDATES = ["pass", "phone_pass", "password"] as const;

export class VicidialPhoneSchemaError extends Error {
  constructor() {
    super("No phone credential column is available on this installation.");
    this.name = "VicidialPhoneSchemaError";
  }
}

/**
 * Authenticates a VICIdial phone (native stage 1: Phone Login + Phone Password).
 *
 * Requires `active = 'Y'` and the configured server. Returns null for unknown
 * login, wrong password, or inactive phone — callers must not distinguish.
 * SECURITY: the credential column is read only inside this function, is never
 * returned, logged, or included in an error.
 */
export async function authenticatePhone(input: {
  phoneLogin: string;
  password: string;
  serverIp: string;
}): Promise<VicidialPhone | null> {
  const available = await phonesColumns();
  const secretColumn = PHONE_SECRET_CANDIDATES.find((c) => available.has(c));
  if (!secretColumn) throw new VicidialPhoneSchemaError();

  const selected = PHONE_SAFE_COLUMNS.filter((c) => available.has(c));
  // Column identifiers come from a fixed whitelist intersected with the live
  // schema — never from user input. Values stay parameterized.
  const sql =
    `SELECT ${selected.join(", ")}, \`${secretColumn}\` AS phone_secret ` +
    `FROM phones WHERE login = ? AND server_ip = ? AND active = 'Y' LIMIT 1`;

  const rows = await vicidialQuery<
    RowDataPacket & Record<string, string | null> & { phone_secret: string | null }
  >(sql, [input.phoneLogin, input.serverIp]);

  const row = rows[0];
  if (!row) return null;

  const ok = verifyVicidialPhonePassword(input.password, row.phone_secret ?? null);
  row.phone_secret = null;
  if (!ok) return null;

  const protocol = row["protocol"] ?? row["phone_type"] ?? null;

  return {
    extension: String(row["extension"] ?? ""),
    phoneLogin: String(row["login"] ?? input.phoneLogin),
    dialplanNumber: row["dialplan_number"] ?? null,
    voicemailId: row["voicemail_id"] ?? null,
    serverIp: String(row["server_ip"] ?? input.serverIp),
    active: true,
    protocol: protocol ? String(protocol) : null,
    autoAssigned: false,
  };
}


/* --------------------------------- Campaigns ------------------------------- */

type CampaignRow = RowDataPacket & {
  campaign_id: string;
  campaign_name: string | null;
  active: string | null;
  dial_method: string | null;
  auto_dial_level: string | null;
  campaign_allow_inbound: string | null;
};

/**
 * Lists ACTIVE campaigns the user is permitted on. An empty array is a valid,
 * non-error state (this installation currently has zero campaigns).
 */
export async function listPermittedCampaigns(input: {
  user: string;
  userGroupId: string | null;
  allowedCampaignIds?: string[];
}): Promise<VicidialCampaign[]> {
  const rows = await vicidialQuery<CampaignRow>(
    "SELECT campaign_id, campaign_name, active, dial_method, auto_dial_level, campaign_allow_inbound FROM vicidial_campaigns WHERE active = 'Y' ORDER BY campaign_id LIMIT 200",
  );

  const allowed = input.allowedCampaignIds ?? [];
  const allowAll = allowed.length === 0 || allowed.includes("ALL-CAMPAIGNS");

  return rows.map((row) => ({
    campaignId: String(row.campaign_id),
    campaignName: row.campaign_name ?? null,
    active: yn(row.active) === true,
    dialMethod: row.dial_method ?? null,
    allowsInbound: yn(row.campaign_allow_inbound) ?? undefined,
    autoDialLevel: row.auto_dial_level ?? null,
    permitted: allowAll || allowed.includes(String(row.campaign_id)),
  }));
}

/* ------------------------------- Live agents ------------------------------- */

export async function findLiveAgentState(_input: {
  user: string;
  serverIp: string;
}): Promise<VicidialLiveAgentState | null> {
  throw new VicidialSchemaPendingError("vicidial_live_agents session columns");
}

/* ----------------------------- System settings ----------------------------- */

type SystemSettingsRow = RowDataPacket & {
  svn_revision: string | number | null;
  db_schema_version: string | number | null;
  pass_hash_enabled: string | number | null;
  first_login_trigger: string | null;
  login_kickall: string | number | null;
};

/**
 * Login-relevant system settings. `pass_key` is intentionally NOT selected and
 * must never be read into Artemis.
 */
export async function readLoginRelevantSystemSettings(): Promise<Record<string, string>> {
  const rows = await vicidialQuery<SystemSettingsRow>(
    "SELECT svn_revision, db_schema_version, pass_hash_enabled, first_login_trigger, login_kickall FROM system_settings LIMIT 1",
  );
  const row = rows[0];
  if (!row) return {};

  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value != null && typeof value !== "object") out[key] = String(value);
  }
  return out;
}
