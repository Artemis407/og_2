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

import {
  isCampaignAllowedByUserGroup,
  parseAllowedCampaigns,
} from "@/lib/vicidial/campaign-permissions";

import type {
  VicidialServer,
  VicidialAgentUser,
  VicidialCampaign,
  VicidialConference,
  VicidialPermissionFlags,
  VicidialPhone,
  VicidialUserGroup,
  VicidialLiveAgentState,
  VicidialLead,
} from "@/lib/vicidial/types";
import type { VicidialTx } from "./db.server";
import { vicidialExecute, vicidialQuery, vicidialServerIp, yn } from "./db.server";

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

export async function findActiveAgentProfile(user: string): Promise<VicidialAgentUser | null> {
  const columns = ["user_id", "user", "full_name", "user_level", "user_group", "phone_login", "active", ...PERMISSION_COLUMNS].join(", ");
  const rows = await vicidialQuery<UserRow>(
    `SELECT ${columns} FROM vicidial_users WHERE user = ? AND active = 'Y' LIMIT 1`,
    [user],
  );
  return rows[0] ? toAgentUser(rows[0]) : null;
}

/** Safe identity-only lookup for server observers; never reads a credential column. */
export async function findAgentIdentity(user: string): Promise<{ user: string; fullName: string | null } | null> {
  const rows = await vicidialQuery<UserRow>(
    "SELECT user, full_name FROM vicidial_users WHERE user = ? AND active = 'Y' LIMIT 1",
    [user],
  );
  const row = rows[0];
  return row ? { user: String(row.user), fullName: row.full_name ?? null } : null;
}

/** Active non-administrator identities available for scoped calendar assignment. */
export async function listCalendarAgentIdentities(userGroupId?: string | null): Promise<{ user: string; fullName: string | null }[]> {
  const params: unknown[] = [];
  const groupClause = userGroupId ? " AND user_group = ?" : "";
  if (userGroupId) params.push(userGroupId);
  const rows = await vicidialQuery<UserRow>(
    `SELECT user, full_name FROM vicidial_users WHERE active = 'Y' AND user_level < 8${groupClause} ORDER BY full_name, user LIMIT 500`,
    params,
  );
  return rows.map((row) => ({ user: String(row.user), fullName: row.full_name ?? null }));
}

/** Active identities available for task assignment, with authorization metadata. */
export async function listTaskUserIdentities(userGroupId?: string | null): Promise<Array<{ user: string; fullName: string | null; userLevel: number; userGroupId: string | null }>> {
  const params: unknown[] = [];
  const groupClause = userGroupId ? " AND user_group = ?" : "";
  if (userGroupId) params.push(userGroupId);
  const rows = await vicidialQuery<UserRow>(
    `SELECT user, full_name, user_level, user_group FROM vicidial_users WHERE active = 'Y'${groupClause} ORDER BY full_name, user LIMIT 500`,
    params,
  );
  return rows.map((row) => ({
    user: String(row.user),
    fullName: row.full_name ?? null,
    userLevel: Number(row.user_level ?? 1),
    userGroupId: row.user_group ? String(row.user_group) : null,
  }));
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

    const allowedCampaignIds = parseAllowedCampaigns(row.allowed_campaigns);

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

export async function findAssignedPhone(input: { phoneLogin: string; extension: string; serverIp: string }): Promise<VicidialPhone | null> {
  const rows = await vicidialQuery<PhoneRow>(
    "SELECT extension, login, dialplan_number, voicemail_id, server_ip, active, protocol FROM phones WHERE login = ? AND extension = ? AND server_ip = ? AND active = 'Y' LIMIT 1",
    [input.phoneLogin, input.extension, input.serverIp],
  );
  const row = rows[0];
  return row ? { extension: String(row.extension), phoneLogin: String(row.login), dialplanNumber: row.dialplan_number ?? null, voicemailId: row.voicemail_id ?? null, serverIp: String(row.server_ip), active: true, protocol: row.protocol ?? null, autoAssigned: true } : null;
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

  return rows.map((row) => ({
    campaignId: String(row.campaign_id),
    campaignName: row.campaign_name ?? null,
    active: yn(row.active) === true,
    dialMethod: row.dial_method ?? null,
    allowsInbound: yn(row.campaign_allow_inbound) ?? undefined,
    autoDialLevel: row.auto_dial_level ?? null,
    permitted: isCampaignAllowedByUserGroup(allowed, String(row.campaign_id)),
  }));
}

/**
 * Explains why campaigns that EXIST on this installation are not selectable for
 * this agent. Read-only, and safe: it returns campaign ids/names and a verified
 * category only — never SQL, schema, or credential detail.
 */
export async function findCampaignAccessDiagnostics(input: {
  user: string;
  allowedCampaignIds?: string[];
}): Promise<
  {
    campaignId: string;
    campaignName: string | null;
    reason:
      | "campaign_inactive"
      | "user_group_permission"
      | "allowed_campaigns"
      | "campaign_agent_mapping"
      | "other_restriction";
    detail: string;
  }[]
> {
  const rows = await vicidialQuery<CampaignRow>(
    "SELECT campaign_id, campaign_name, active, dial_method, auto_dial_level, campaign_allow_inbound FROM vicidial_campaigns ORDER BY campaign_id LIMIT 200",
  );

  const allowed = input.allowedCampaignIds ?? [];

  // Optional agent↔campaign mapping table; absent on some installations.
  let mapped: Set<string> | null = null;
  try {
    const mapRows = await vicidialQuery<RowDataPacket & { campaign_id: string }>(
      "SELECT campaign_id FROM vicidial_campaign_agents WHERE user = ? LIMIT 200",
      [input.user],
    );
    mapped = new Set(mapRows.map((r) => String(r.campaign_id)));
  } catch {
    mapped = null;
  }

  const blockers: Awaited<ReturnType<typeof findCampaignAccessDiagnostics>> = [];

  for (const row of rows) {
    const campaignId = String(row.campaign_id);
    const campaignName = row.campaign_name ?? null;
    const active = yn(row.active) === true;
    const permitted = isCampaignAllowedByUserGroup(allowed, campaignId);

    if (!active) {
      blockers.push({
        campaignId,
        campaignName,
        reason: "campaign_inactive",
        detail: "The campaign is not active in VICIdial.",
      });
      continue;
    }

    if (!permitted) {
      blockers.push({
        campaignId,
        campaignName,
        reason: allowed.length > 0 ? "allowed_campaigns" : "user_group_permission",
        detail:
          "Your user group's allowed campaigns do not include this campaign. Ask an administrator to grant access.",
      });
      continue;
    }

    if (mapped && mapped.size > 0 && !mapped.has(campaignId)) {
      blockers.push({
        campaignId,
        campaignName,
        reason: "campaign_agent_mapping",
        detail: "This agent is not mapped to the campaign in VICIdial's agent-campaign list.",
      });
    }
  }

  return blockers;
}

/* ------------------------------- Live agents ------------------------------- */

/* --------------------- Campaign detail (stage 4 inputs) -------------------- */

type CampaignDetailRow = RowDataPacket & {
  campaign_id: string;
  campaign_name: string | null;
  active: string | null;
  dial_method: string | null;
  auto_dial_level: string | null;
  campaign_allow_inbound: string | null;
  campaign_cid: string | null;
  closer_campaigns: string | null;
  campaign_vdad_exten: string | null;
};

export type VicidialCampaignSessionDetail = {
  campaign: VicidialCampaign;
  /** Numeric auto_dial_level; 0 (or unparseable) means manual dialing. */
  autoDialLevelNumeric: number;
  campaignCid: string | null;
  closerCampaigns: string | null;
};

/**
 * Reads the campaign fields the live-agent session insert needs. Only columns
 * verified on this installation are selected.
 */
export async function findCampaignSessionDetail(
  campaignId: string,
): Promise<VicidialCampaignSessionDetail | null> {
  const rows = await vicidialQuery<CampaignDetailRow>(
    "SELECT campaign_id, campaign_name, active, dial_method, auto_dial_level, campaign_allow_inbound, campaign_cid, closer_campaigns, campaign_vdad_exten FROM vicidial_campaigns WHERE campaign_id = ? LIMIT 1",
    [campaignId],
  );
  const row = rows[0];
  if (!row) return null;

  const level = Number.parseFloat(String(row.auto_dial_level ?? "0"));

  return {
    campaign: {
      campaignId: String(row.campaign_id),
      campaignName: row.campaign_name ?? null,
      active: yn(row.active) === true,
      dialMethod: row.dial_method ?? null,
      allowsInbound: yn(row.campaign_allow_inbound) ?? undefined,
      autoDialLevel: row.auto_dial_level ?? null,
      permitted: true,
    },
    autoDialLevelNumeric: Number.isFinite(level) ? level : 0,
    campaignCid: row.campaign_cid ?? null,
    closerCampaigns: row.closer_campaigns ?? null,
  };
}

/* ------------------------------ Conferences -------------------------------- */

type ConferenceRow = RowDataPacket & {
  conf_exten: number | string;
  server_ip: string;
  extension: string | null;
};

/**
 * MEETME conference allocation (verified: this server runs conf_engine MEETME,
 * so `vicidial_conferences` is the allocation table — never `conferences`).
 *
 * Race safety: reservation is a single atomic `UPDATE ... LIMIT 1` guarded by
 * `extension IS NULL OR extension = ''`. Two concurrent logins cannot claim the
 * same row because MariaDB serializes the row locks inside the statement, and
 * the second statement no longer matches the now-populated row.
 */
export async function findAssignedConference(input: {
  sipUser: string;
  serverIp: string;
  tx?: VicidialTx;
}): Promise<VicidialConference | null> {
  const run = input.tx
    ? input.tx.query.bind(input.tx)
    : (sql: string, params: readonly unknown[]) => vicidialQuery<ConferenceRow>(sql, params);

  const rows = (await run(
    "SELECT conf_exten, server_ip, extension FROM vicidial_conferences WHERE extension = ? AND server_ip = ? ORDER BY conf_exten LIMIT 1",
    [input.sipUser, input.serverIp],
  )) as ConferenceRow[];

  const row = rows[0];
  if (!row) return null;
  return {
    conferenceId: String(row.conf_exten),
    serverIp: String(row.server_ip),
    extension: row.extension ?? null,
    inUse: true,
  };
}

/**
 * Resolves the conference already bound to this SIP user, otherwise reserves a
 * free room. Returns null when the server has no free conference rooms.
 */
export async function resolveOrReserveConference(input: {
  sipUser: string;
  serverIp: string;
  preferredAgentConference?: string | null;
  tx: VicidialTx;
}): Promise<VicidialConference | null> {
  if (input.preferredAgentConference && /^960\d{4}$/.test(input.preferredAgentConference)) {
    const collisions = await input.tx.query<RowDataPacket & { total: number | string }>(
      "SELECT COUNT(*) total FROM vicidial_live_agents WHERE conf_exten = ? AND server_ip = ?",
      [input.preferredAgentConference, input.serverIp],
    );
    if (Number(collisions[0]?.total ?? 0) === 0) {
      return {
        conferenceId: input.preferredAgentConference,
        serverIp: input.serverIp,
        extension: input.sipUser,
        inUse: true,
      };
    }
  }

  const existing = await findAssignedConference(input);
  if (existing) return existing;

  const reserved = await input.tx.execute(
    "UPDATE vicidial_conferences SET extension = ?, leave_3way = '0' WHERE server_ip = ? AND (extension IS NULL OR extension = '') LIMIT 1",
    [input.sipUser, input.serverIp],
  );
  if (reserved.affectedRows !== 1) return null;

  return findAssignedConference(input);
}

/**
 * Native VICIdial stores the browser agent conference in session data. This
 * installation routes those 960xxxx rooms through 2${confExten}@default into
 * ConfBridge; they are distinct from the 860xxxx customer allocation table.
 */
export async function findRecentAgentConference(user: string): Promise<string | null> {
  const rows = await vicidialQuery<RowDataPacket & { conf_exten: string | number | null }>(
    "SELECT conf_exten FROM vicidial_session_data WHERE user = ? AND conf_exten REGEXP '^960[0-9]{4}$' ORDER BY login_time DESC LIMIT 1",
    [user],
  );
  const value = rows[0]?.conf_exten == null ? "" : String(rows[0].conf_exten);
  return /^960\d{4}$/.test(value) ? value : null;
}

/** Releases the conference room bound to a SIP user (logout / rollback). */
export async function releaseConference(input: {
  sipUser: string;
  serverIp: string;
  tx?: VicidialTx;
}): Promise<void> {
  const sql =
    "UPDATE vicidial_conferences SET extension = '', leave_3way = '0' WHERE extension = ? AND server_ip = ?";
  const params = [input.sipUser, input.serverIp];
  if (input.tx) await input.tx.execute(sql, params);
  else await vicidialExecute(sql, params);
}

/* --------------------------- Manager (originate) --------------------------- */

/**
 * Queues the agent-phone Originate for Asterisk, exactly as native
 * vicidial.php does for MEETME:
 *   status NEW / response N / action Originate,
 *   channel  = TEMP<protocol>/<sip_user>-DiaL... (cmd_line_b)
 *   context  = login context, extension = conf_exten (no CONFBRIDGE "2" prefix)
 *
 * Asterisk consumes this row asynchronously; nothing here waits on it.
 */
export async function queueAgentLoginOriginate(input: {
  serverIp: string;
  sipUser: string;
  protocol: string | null;
  confExten: string;
  callerId: string;
  loginContext: string;
  tx: VicidialTx;
}): Promise<{ manId: number; uniqueId: string }> {
  const configuredProtocol = (input.protocol ?? "SIP").toUpperCase();
  const protocol =
    configuredProtocol === "IAX2" ? "IAX2" : configuredProtocol === "PJSIP" ? "PJSIP" : "SIP";
  const channel = `TEMP${protocol}/${input.sipUser}-DiaL`;
  const agentDialExten = /^960\d{4}$/.test(input.confExten)
    ? `2${input.confExten}`
    : input.confExten;
  const uniqueId = `${Math.floor(Date.now() / 1000)}.${Math.floor(Math.random() * 1_000_000)}`;

  const result = await input.tx.execute(
    `INSERT INTO vicidial_manager
       (man_id, uniqueid, entry_date, status, response, server_ip, channel, action, callerid,
        cmd_line_b, cmd_line_c, cmd_line_d, cmd_line_e, cmd_line_f, cmd_line_g)
     VALUES (NULL, ?, NOW(), 'NEW', 'N', ?, ?, 'Originate', ?, ?, ?, ?, ?, ?, ?)`,
    [
      uniqueId,
      input.serverIp,
      channel,
      input.callerId,
      `Channel: ${protocol}/${input.sipUser}`,
      `Context: ${input.loginContext}`,
      `Exten: ${agentDialExten}`,
      "Priority: 1",
      `Callerid: "${input.callerId}" <${input.confExten}>`,
      "Timeout: 60000",
    ],
  );

  return { manId: result.insertId, uniqueId };
}

/**
 * Native VICIdial writes a user dial log row before queuing the originate.
 * The live schema only has: caller_code, user, call_date, call_type, notes.
 */
export const USER_DIAL_LOG_COLUMNS = [
  "caller_code",
  "user",
  "call_date",
  "call_type",
  "notes",
] as const;

export const INSERT_USER_DIAL_LOG_SQL = `INSERT INTO vicidial_user_dial_log
       (caller_code, user, call_date, call_type, notes)
     VALUES (?, ?, NOW(), 'APL', ?)`;

export async function insertUserDialLog(input: {
  user: string;
  callerCode: string;
  confExten: string;
  loginContext: string;
  sipDial: string;
  tx: VicidialTx;
}): Promise<void> {
  const notes = `${input.confExten} ${input.loginContext} ${input.sipDial}`.slice(0, 100);
  await input.tx.execute(INSERT_USER_DIAL_LOG_SQL, [input.callerCode, input.user, notes]);
}

/* ------------------------------- Live agents ------------------------------- */

type LiveAgentRow = RowDataPacket & {
  live_agent_id: number | string | null;
  user: string;
  server_ip: string;
  campaign_id: string | null;
  extension: string | null;
  conf_exten: number | string | null;
  status: string | null;
  last_update_time: string | Date | null;
  calls_today: number | string | null;
  pause_code: string | null;
  lead_id: number | string | null;
  callerid: string | null;
};

function toLiveAgentState(row: LiveAgentRow): VicidialLiveAgentState {
  const calls = row.calls_today == null ? null : Number.parseInt(String(row.calls_today), 10);
  return {
    liveAgentId: row.live_agent_id == null ? null : String(row.live_agent_id),
    user: String(row.user),
    serverIp: String(row.server_ip),
    campaignId: row.campaign_id ? String(row.campaign_id) : null,
    extension: row.extension ?? null,
    status: row.status ?? null,
    lastUpdateAt: row.last_update_time ? new Date(row.last_update_time).toISOString() : null,
    callsToday: Number.isFinite(calls) ? calls : null,
    pauseCode: row.pause_code ?? null,
    confExten: row.conf_exten == null ? null : String(row.conf_exten),
    leadId: row.lead_id == null || String(row.lead_id) === "0" ? null : String(row.lead_id),
    callerId: row.callerid || null,
  };
}

const LIVE_AGENT_COLUMNS =
  "live_agent_id, user, server_ip, campaign_id, extension, conf_exten, status, last_update_time, calls_today, pause_code, lead_id, callerid";

type LeadRow = RowDataPacket & {
  lead_id: number | string;
  list_id: number | string | null;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  address1: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  status: string | null;
  comments: string | null;
  email: string | null;
  source_id: string | null;
  vendor_lead_code: string | null;
};

export async function findLeadById(leadId: string): Promise<VicidialLead | null> {
  const rows = await vicidialQuery<LeadRow>(
    `SELECT lead_id,list_id,first_name,last_name,phone_number,address1,city,state,postal_code,status,comments,email,source_id,vendor_lead_code
       FROM vicidial_list WHERE lead_id = ? LIMIT 1`,
    [leadId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    leadId: String(row.lead_id),
    listId: row.list_id == null ? null : String(row.list_id),
    firstName: row.first_name,
    lastName: row.last_name,
    phoneNumber: row.phone_number,
    address1: row.address1,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    status: row.status,
    comments: row.comments,
    email: row.email,
    sourceId: row.source_id,
    vendorLeadCode: row.vendor_lead_code,
  };
}

/** Resolve the campaign owning a lead through its authoritative VICIdial list. */
export async function findCampaignIdForLeadId(leadId: string): Promise<string | null> {
  const rows = await vicidialQuery<RowDataPacket & { campaign_id: string | null }>(
    `SELECT vls.campaign_id FROM vicidial_list vl
       JOIN vicidial_lists vls ON vls.list_id = vl.list_id
      WHERE vl.lead_id = ? LIMIT 1`,
    [leadId],
  );
  return rows[0]?.campaign_id ? String(rows[0].campaign_id) : null;
}

export async function countReadyHopper(campaignId: string): Promise<number> {
  const rows = await vicidialQuery<RowDataPacket & { total: number | string }>(
    "SELECT COUNT(*) total FROM vicidial_hopper WHERE campaign_id = ? AND status = 'READY'",
    [campaignId],
  );
  return Number(rows[0]?.total ?? 0);
}

export async function listCampaignDispositions(
  campaignId: string,
): Promise<{ status: string; label: string }[]> {
  const rows = await vicidialQuery<RowDataPacket & { status: string; status_name: string | null }>(
    `SELECT status,status_name FROM vicidial_campaign_statuses
       WHERE campaign_id = ? AND selectable = 'Y'
     UNION SELECT status,status_name FROM vicidial_statuses WHERE selectable = 'Y'
     ORDER BY status`,
    [campaignId],
  );
  return rows.map((row) => ({
    status: String(row.status),
    label: row.status_name || String(row.status),
  }));
}

export async function listCampaignPauseCodes(
  campaignId: string,
): Promise<{ pauseCode: string; label: string }[]> {
  const rows = await vicidialQuery<
    RowDataPacket & { pause_code: string; pause_code_name: string | null }
  >(
    "SELECT pause_code,pause_code_name FROM vicidial_pause_codes WHERE campaign_id = ? ORDER BY pause_code",
    [campaignId],
  ).catch(() => []);
  return rows.map((row) => ({
    pauseCode: String(row.pause_code),
    label: row.pause_code_name || String(row.pause_code),
  }));
}

export async function findLiveAgentState(input: {
  user: string;
  serverIp: string;
  tx?: VicidialTx;
}): Promise<VicidialLiveAgentState | null> {
  const sql = `SELECT ${LIVE_AGENT_COLUMNS} FROM vicidial_live_agents WHERE user = ? AND server_ip = ? ORDER BY live_agent_id DESC LIMIT 1`;
  const params = [input.user, input.serverIp];
  const rows = input.tx
    ? ((await input.tx.query(sql, params)) as LiveAgentRow[])
    : await vicidialQuery<LiveAgentRow>(sql, params);
  const row = rows[0];
  return row ? toLiveAgentState(row) : null;
}

/**
 * VICIdial's dialer and VDAD delivery scripts only consider agents whose
 * last_update_time is current. Native vicidial.php refreshes this continuously;
 * Artemis does the same while an authenticated cockpit session is polling.
 */
export async function touchLiveAgentHeartbeat(input: {
  liveAgentId: string;
  user: string;
  serverIp: string;
}): Promise<boolean> {
  const result = await vicidialExecute(
    "UPDATE vicidial_live_agents SET last_update_time=NOW() WHERE live_agent_id=? AND user=? AND server_ip=? LIMIT 1",
    [input.liveAgentId, input.user, input.serverIp],
  );
  return result.affectedRows === 1;
}

/**
 * Minimum verified login-safe cleanup: removes this agent's own stale
 * live-agent and live-inbound-agent rows for this server. Native VICIdial also
 * performs broader hopper/queue cleanup on kick-all style logins; Artemis does
 * NOT reproduce that, because it can affect other agents and calls.
 */
export async function clearStaleAgentSession(input: {
  user: string;
  serverIp: string;
  tx?: VicidialTx;
}): Promise<{ liveAgentsRemoved: number; inboundRemoved: number }> {
  const params = [input.user, input.serverIp];
  const exec = input.tx
    ? input.tx.execute.bind(input.tx)
    : (sql: string, p: readonly unknown[]) => vicidialExecute(sql, p);

  const live = await exec(
    "DELETE FROM vicidial_live_agents WHERE user = ? AND server_ip = ?",
    params,
  );

  let inboundRemoved = 0;
  try {
    const inbound = await exec(
      "DELETE FROM vicidial_live_inbound_agents WHERE user = ? AND server_ip = ?",
      params,
    );
    inboundRemoved = inbound.affectedRows;
  } catch {
    // Installations without the inbound table must not fail login.
  }

  return { liveAgentsRemoved: live.affectedRows, inboundRemoved };
}

/**
 * Inserts the live-agent row. Native VICIdial branches on auto_dial_level:
 *  - auto_dial_level > 0 → outbound_autodial 'Y', pause_code 'LOGIN',
 *    closer_campaigns carried from the campaign.
 *  - otherwise           → outbound_autodial 'N', no pause_code, no closers.
 * Both branches are preserved distinctly below.
 */
export const INSERT_LIVE_AGENT_AUTODIAL_SQL = `INSERT INTO vicidial_live_agents
   (user, server_ip, conf_exten, extension, status, lead_id, campaign_id, uniqueid,
    callerid, channel, random_id, last_call_time, last_update_time, last_call_finish,
    closer_campaigns, call_server_ip, user_level, comments, campaign_weight, calls_today,
    external_hangup, external_status, external_pause, external_dial, external_ingroups,
    external_blended, last_state_change, agent_log_id, last_inbound_call_time,
    last_inbound_call_finish, campaign_grade, outbound_autodial,
    manager_ingroup_set, on_hook_ring_time, on_hook_agent, pause_code)
 VALUES (?, ?, ?, ?, 'PAUSED', 0, ?, '', '', '', ?, NOW(), NOW(), NOW(),
         ?, ?, ?, '', 0, 0,
         '0', '', '', '', '',
         '0', NOW(), 0, NOW(),
         NOW(), 1, 'Y',
         'N', 15, 'N', 'LOGIN')`;

export const INSERT_LIVE_AGENT_MANUAL_SQL = `INSERT INTO vicidial_live_agents
   (user, server_ip, conf_exten, extension, status, lead_id, campaign_id, uniqueid,
    callerid, channel, random_id, last_call_time, last_update_time, last_call_finish,
    call_server_ip, user_level, comments, campaign_weight, calls_today,
    external_hangup, external_status, external_pause, external_dial, external_ingroups,
    external_blended, last_state_change, agent_log_id, last_inbound_call_time,
    last_inbound_call_finish, campaign_grade, outbound_autodial,
    manager_ingroup_set, on_hook_ring_time, on_hook_agent)
 VALUES (?, ?, ?, ?, 'PAUSED', 0, ?, '', '', '', ?, NOW(), NOW(), NOW(),
         ?, ?, '', 0, 0,
         '0', '', '', '', '',
         '0', NOW(), 0, NOW(),
         NOW(), 1, 'N',
         'N', 15, 'N')`;

export async function insertLiveAgent(input: {
  user: string;
  serverIp: string;
  confExten: string;
  extension: string;
  campaignId: string;
  userLevel: number | null;
  autoDialLevelNumeric: number;
  closerCampaigns: string | null;
  tx: VicidialTx;
}): Promise<number> {
  const randomId = Math.floor(Math.random() * 10_000_000);
  const autodial = input.autoDialLevelNumeric > 0;

  if (autodial) {
    const result = await input.tx.execute(INSERT_LIVE_AGENT_AUTODIAL_SQL, [
      input.user,
      input.serverIp,
      input.confExten,
      input.extension,
      input.campaignId,
      randomId,
      input.closerCampaigns ?? "",
      input.serverIp,
      input.userLevel ?? 1,
    ]);
    return result.insertId;
  }

  const result = await input.tx.execute(INSERT_LIVE_AGENT_MANUAL_SQL, [
    input.user,
    input.serverIp,
    input.confExten,
    input.extension,
    input.campaignId,
    randomId,
    input.serverIp,
    input.userLevel ?? 1,
  ]);
  return result.insertId;
}

/** Binds the freshly created agent-log id onto the live-agent row. */
export async function attachAgentLogId(input: {
  liveAgentId: number;
  agentLogId: number;
  tx: VicidialTx;
}): Promise<void> {
  await input.tx.execute(
    "UPDATE vicidial_live_agents SET agent_log_id = ? WHERE live_agent_id = ? LIMIT 1",
    [input.agentLogId, input.liveAgentId],
  );
}

/* ------------------------------- Agent log -------------------------------- */

/** Native LOGIN agent-log record (sub_status LOGIN, pause_type AGENT). */
export async function insertAgentLoginLog(input: {
  user: string;
  serverIp: string;
  campaignId: string;
  userGroup: string | null;
  tx: VicidialTx;
}): Promise<number> {
  const epoch = Math.floor(Date.now() / 1000);
  const result = await input.tx.execute(
    `INSERT INTO vicidial_agent_log
       (user, server_ip, event_time, campaign_id, pause_epoch, pause_sec, wait_epoch,
        user_group, sub_status, pause_type)
     VALUES (?, ?, NOW(), ?, ?, 0, ?, ?, 'LOGIN', 'AGENT')`,
    [input.user, input.serverIp, input.campaignId, epoch, epoch, input.userGroup ?? ""],
  );
  return result.insertId;
}

/** Closes the open LOGIN agent-log record on logout. */
export async function closeAgentLoginLog(input: {
  agentLogId: number;
  tx?: VicidialTx;
}): Promise<void> {
  const epoch = Math.floor(Date.now() / 1000);
  const sql =
    "UPDATE vicidial_agent_log SET pause_sec = (? - pause_epoch) WHERE agent_log_id = ? LIMIT 1";
  const params = [epoch, input.agentLogId];
  if (input.tx) await input.tx.execute(sql, params);
  else await vicidialExecute(sql, params);
}

/** Native VICIdial stamps campaign_logindate on agent login. */
export async function touchCampaignLoginDate(input: {
  campaignId: string;
  tx: VicidialTx;
}): Promise<void> {
  await input.tx.execute(
    "UPDATE vicidial_campaigns SET campaign_logindate = NOW() WHERE campaign_id = ? LIMIT 1",
    [input.campaignId],
  );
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
