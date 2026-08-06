/**
 * VICIdial repository layer (server-only).
 *
 * Each repository is the single place where SQL for a VICIdial concept lives.
 * Queries are added ONLY after the live schema (revision 4009 / db schema 1744)
 * confirms the columns — see `docs/vicidial-schema-inspection.md`.
 *
 * Methods that still need schema confirmation throw `VicidialSchemaPendingError`
 * so the failure is explicit rather than a silent, guessed query.
 */
import type { RowDataPacket } from "mysql2";

import type {
  VicidialServer,
  VicidialAgentUser,
  VicidialCampaign,
  VicidialPhone,
  VicidialUserGroup,
  VicidialLiveAgentState,
} from "@/lib/vicidial/types";
import { vicidialQuery, vicidialServerIp, yn } from "./db.server";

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

/** Authenticates an agent. Requires confirmed vicidial_users columns. */
export async function authenticateAgent(_input: {
  user: string;
  password: string;
}): Promise<VicidialAgentUser | null> {
  throw new VicidialSchemaPendingError("vicidial_users authentication columns");
}

export async function findUserGroup(_userGroupId: string): Promise<VicidialUserGroup | null> {
  throw new VicidialSchemaPendingError("vicidial_user_groups permission columns");
}

/* ----------------------------------- Phones -------------------------------- */

export async function listPhonesForUser(_input: {
  user: string;
  serverIp: string;
}): Promise<VicidialPhone[]> {
  throw new VicidialSchemaPendingError("phones login/ownership columns");
}

/* --------------------------------- Campaigns ------------------------------- */

export async function listPermittedCampaigns(_input: {
  user: string;
  userGroupId: string | null;
}): Promise<VicidialCampaign[]> {
  throw new VicidialSchemaPendingError(
    "vicidial_campaigns + user-group campaign permission columns",
  );
}

/* ------------------------------- Live agents ------------------------------- */

export async function findLiveAgentState(_input: {
  user: string;
  serverIp: string;
}): Promise<VicidialLiveAgentState | null> {
  throw new VicidialSchemaPendingError("vicidial_live_agents session columns");
}

/* ----------------------------- System settings ----------------------------- */

export async function readLoginRelevantSystemSettings(): Promise<Record<string, string>> {
  throw new VicidialSchemaPendingError("system_settings login-related columns");
}
