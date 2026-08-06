/**
 * Server-only VICIdial/Asterisk (MariaDB) connector.
 *
 * SECURITY: This module must never be imported from client-reachable code.
 * Credentials are read from server environment variables at call time and are
 * never returned, logged, or surfaced to the browser.
 */
import mysql from "mysql2/promise";

export type VicidialEnvConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  serverIp: string;
};

export type VicidialConfigResult =
  | { ok: true; config: VicidialEnvConfig }
  | { ok: false; missing: string[] };

const REQUIRED_VARS = [
  "VICIDIAL_DB_HOST",
  "VICIDIAL_DB_NAME",
  "VICIDIAL_DB_USER",
  "VICIDIAL_DB_PASSWORD",
  "VICIDIAL_SERVER_IP",
] as const;

/** Reads VICIdial connection info from server env vars. Never call on the client. */
export function readVicidialConfig(): VicidialConfigResult {
  const env = process.env;
  const missing = REQUIRED_VARS.filter((name) => !env[name]);
  if (missing.length > 0) return { ok: false, missing: [...missing] };

  const portRaw = env["VICIDIAL_DB_PORT"];
  const port = portRaw ? Number.parseInt(portRaw, 10) : 3306;

  return {
    ok: true,
    config: {
      host: env["VICIDIAL_DB_HOST"]!,
      port: Number.isFinite(port) && port > 0 ? port : 3306,
      database: env["VICIDIAL_DB_NAME"]!,
      user: env["VICIDIAL_DB_USER"]!,
      password: env["VICIDIAL_DB_PASSWORD"]!,
      serverIp: env["VICIDIAL_SERVER_IP"]!,
    },
  };
}

export type VicidialHealth = {
  status: "healthy" | "degraded" | "unhealthy" | "not_configured";
  checkedAt: string;
  latencyMs: number | null;
  database: {
    connected: boolean;
    /** Host/port only — never credentials. */
    host: string | null;
    port: number | null;
    name: string | null;
    version: string | null;
  };
  schema: {
    available: boolean;
    /** Which of the expected VICIdial core tables were found. */
    tablesFound: string[];
    tablesMissing: string[];
    svnVersion: string | null;
    dbSchemaVersion: string | null;
  };
  server: {
    configuredIp: string | null;
    exists: boolean;
    active: boolean | null;
    serverId: string | null;
    activeAsteriskServer: boolean | null;
  };
  /** Safe, sanitized message. Never contains SQL text or credentials. */
  message: string;
};

const CORE_TABLES = [
  "servers",
  "vicidial_campaigns",
  "vicidial_users",
  "vicidial_live_agents",
  "vicidial_list",
] as const;

/** Maps driver errors to a safe, credential-free message. */
function safeErrorMessage(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code: unknown }).code)
      : null;

  switch (code) {
    case "ETIMEDOUT":
    case "ESOCKETTIMEDOUT":
      return "Connection to the VICIdial database timed out. Check firewall rules and that the VPS allows this host.";
    case "ECONNREFUSED":
      return "The VICIdial database refused the connection. Check host, port, and that MariaDB is listening.";
    case "ENOTFOUND":
    case "EAI_AGAIN":
      return "The VICIdial database host could not be resolved.";
    case "ER_ACCESS_DENIED_ERROR":
      return "Authentication with the VICIdial database was rejected.";
    case "ER_BAD_DB_ERROR":
      return "The configured VICIdial database name does not exist.";
    default:
      return code
        ? `The VICIdial database check failed (${code}).`
        : "The VICIdial database check failed.";
  }
}

function emptyHealth(status: VicidialHealth["status"], message: string): VicidialHealth {
  return {
    status,
    checkedAt: new Date().toISOString(),
    latencyMs: null,
    database: { connected: false, host: null, port: null, name: null, version: null },
    schema: {
      available: false,
      tablesFound: [],
      tablesMissing: [...CORE_TABLES],
      svnVersion: null,
      dbSchemaVersion: null,
    },
    server: {
      configuredIp: null,
      exists: false,
      active: null,
      serverId: null,
      activeAsteriskServer: null,
    },
    message,
  };
}

export async function checkVicidialHealth(): Promise<VicidialHealth> {
  const configResult = readVicidialConfig();
  if (!configResult.ok) {
    return emptyHealth(
      "not_configured",
      `VICIdial integration is not configured. Missing environment variable(s): ${configResult.missing.join(", ")}.`,
    );
  }

  const { config } = configResult;
  const health = emptyHealth("unhealthy", "VICIdial database check did not complete.");
  health.database.host = config.host;
  health.database.port = config.port;
  health.database.name = config.database;
  health.server.configuredIp = config.serverIp;

  const started = Date.now();
  let connection: mysql.Connection | null = null;

  try {
    connection = await mysql.createConnection({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      connectTimeout: 8000,
      multipleStatements: false,
      supportBigNumbers: true,
    });

    const [versionRows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT VERSION() AS version",
    );
    health.database.connected = true;
    health.database.version = (versionRows[0]?.["version"] as string | undefined) ?? null;

    // Schema availability: which VICIdial core tables exist.
    const [tableRows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT TABLE_NAME AS table_name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (?)",
      [config.database, [...CORE_TABLES]],
    );
    const found = new Set(
      tableRows.map((row) => String(row["table_name"] ?? "").toLowerCase()),
    );
    health.schema.tablesFound = CORE_TABLES.filter((t) => found.has(t));
    health.schema.tablesMissing = CORE_TABLES.filter((t) => !found.has(t));
    health.schema.available = health.schema.tablesFound.length > 0;

    // VICIdial SVN / schema version, when the system_settings table is present.
    if (found.has("servers")) {
      try {
        const [settingsRows] = await connection.query<mysql.RowDataPacket[]>(
          "SELECT svn_revision, db_schema_version FROM system_settings LIMIT 1",
        );
        const row = settingsRows[0];
        if (row) {
          health.schema.svnVersion =
            row["svn_revision"] != null ? String(row["svn_revision"]) : null;
          health.schema.dbSchemaVersion =
            row["db_schema_version"] != null ? String(row["db_schema_version"]) : null;
        }
      } catch {
        // system_settings may not exist on older builds — non-fatal.
      }

      // Configured server presence + active status.
      const [serverRows] = await connection.query<mysql.RowDataPacket[]>(
        "SELECT server_id, active, active_asterisk_server FROM servers WHERE server_ip = ? LIMIT 1",
        [config.serverIp],
      );
      const server = serverRows[0];
      if (server) {
        health.server.exists = true;
        health.server.serverId =
          server["server_id"] != null ? String(server["server_id"]) : null;
        health.server.active = String(server["active"] ?? "").toUpperCase() === "Y";
        health.server.activeAsteriskServer =
          String(server["active_asterisk_server"] ?? "").toUpperCase() === "Y";
      }
    }

    health.latencyMs = Date.now() - started;

    if (health.schema.available && health.server.exists && health.server.active) {
      health.status = "healthy";
      health.message = "VICIdial database, schema, and configured server are reachable and active.";
    } else if (!health.schema.available) {
      health.status = "degraded";
      health.message =
        "Connected to the database, but the expected VICIdial schema was not found.";
    } else if (!health.server.exists) {
      health.status = "degraded";
      health.message =
        "Connected to VICIdial, but no server record matches the configured server IP.";
    } else {
      health.status = "degraded";
      health.message = "Connected to VICIdial, but the configured server is not marked active.";
    }
  } catch (error) {
    health.latencyMs = Date.now() - started;
    health.status = "unhealthy";
    health.message = safeErrorMessage(error);
    console.error("[vicidial] health check failed", {
      code:
        error && typeof error === "object" && "code" in error
          ? (error as { code: unknown }).code
          : "UNKNOWN",
    });
  } finally {
    if (connection) {
      try {
        await connection.end();
      } catch {
        /* ignore close errors */
      }
    }
  }

  return health;
}
