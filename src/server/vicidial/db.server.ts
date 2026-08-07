/**
 * Server-only MariaDB access layer for VICIdial.
 *
 * SECURITY:
 *  - Credentials are read from server env at call time only.
 *  - Every call site MUST use parameterized queries (`?` placeholders).
 *  - SQL text, driver errors, and credentials never leave this layer.
 */
import mysql from "mysql2/promise";

import { readVicidialConfig } from "./connector.server";

let pool: mysql.Pool | null = null;

function getPool(): mysql.Pool | null {
  const result = readVicidialConfig();
  if (!result.ok) return null;
  if (pool) return pool;

  const { config } = result;
  pool = mysql.createPool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 8000,
    multipleStatements: false,
    supportBigNumbers: true,
    namedPlaceholders: false,
  });
  return pool;
}

export class VicidialUnavailableError extends Error {
  constructor(message = "The VICIdial backend is unavailable.") {
    super(message);
    this.name = "VicidialUnavailableError";
  }
}

export class VicidialNotConfiguredError extends Error {
  constructor(message = "The VICIdial integration is not configured.") {
    super(message);
    this.name = "VicidialNotConfiguredError";
  }
}

export function isVicidialConfigured(): boolean {
  return readVicidialConfig().ok;
}

/** Runs a read-only parameterized query. Throws only sanitized errors. */
export async function vicidialQuery<T extends mysql.RowDataPacket>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<T[]> {
  const p = getPool();
  if (!p) throw new VicidialNotConfiguredError();

  try {
    const [rows] = await p.query<T[]>(sql, params as unknown[]);
    return rows;
  } catch (error) {
    // Log a code only — never SQL text, parameters, or credentials.
    console.error("[vicidial] query failed", {
      code:
        error && typeof error === "object" && "code" in error
          ? (error as { code: unknown }).code
          : "UNKNOWN",
    });
    throw new VicidialUnavailableError();
  }
}

/**
 * Runs a write (INSERT/UPDATE/DELETE) with parameterized values.
 * Returns only safe metadata — never SQL text or driver detail.
 */
export async function vicidialExecute(
  sql: string,
  params: readonly unknown[] = [],
): Promise<{ affectedRows: number; insertId: number }> {
  const p = getPool();
  if (!p) throw new VicidialNotConfiguredError();

  try {
    const [result] = await p.query<mysql.ResultSetHeader>(sql, params as unknown[]);
    return { affectedRows: result.affectedRows ?? 0, insertId: Number(result.insertId ?? 0) };
  } catch (error) {
    console.error("[vicidial] write failed", {
      code:
        error && typeof error === "object" && "code" in error
          ? (error as { code: unknown }).code
          : "UNKNOWN",
    });
    throw new VicidialUnavailableError();
  }
}

/**
 * Transactional unit of work. The callback receives a dedicated connection with
 * `query`/`execute` helpers; the transaction commits on success and rolls back
 * on any thrown error. Errors are always sanitized before leaving this layer.
 */
export type VicidialTx = {
  query<T extends mysql.RowDataPacket>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  execute(
    sql: string,
    params?: readonly unknown[],
  ): Promise<{ affectedRows: number; insertId: number }>;
};

export async function withVicidialTransaction<T>(fn: (tx: VicidialTx) => Promise<T>): Promise<T> {
  const p = getPool();
  if (!p) throw new VicidialNotConfiguredError();

  const connection = await p.getConnection().catch(() => null);
  if (!connection) throw new VicidialUnavailableError();

  const tx: VicidialTx = {
    async query(sql, params = []) {
      const [rows] = await connection.query(sql, params as unknown[]);
      return rows as never;
    },
    async execute(sql, params = []) {
      const [result] = await connection.query<mysql.ResultSetHeader>(sql, params as unknown[]);
      return { affectedRows: result.affectedRows ?? 0, insertId: Number(result.insertId ?? 0) };
    },
  };

  try {
    await connection.beginTransaction();
    const value = await fn(tx);
    await connection.commit();
    return value;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      /* rollback failures are not actionable for the caller */
    }
    if (error instanceof VicidialNotConfiguredError || error instanceof VicidialUnavailableError) {
      throw error;
    }
    console.error("[vicidial] transaction rolled back", {
      code:
        error && typeof error === "object" && "code" in error
          ? (error as { code: unknown }).code
          : "APPLICATION",
    });
    throw error;
  } finally {
    connection.release();
  }
}

/** Returns the configured VICIdial server IP (server-side use only). */

export function vicidialServerIp(): string | null {
  const result = readVicidialConfig();
  return result.ok ? result.config.serverIp : null;
}

/** Normalizes VICIdial 'Y'/'N' columns. Unknown values return null. */
export function yn(value: unknown): boolean | null {
  if (value == null) return null;
  const v = String(value).trim().toUpperCase();
  if (v === "Y") return true;
  if (v === "N") return false;
  return null;
}
