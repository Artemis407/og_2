/* eslint-disable @typescript-eslint/no-explicit-any -- mysql2 execute values are narrower than repository inputs. */
import mysql from "mysql2/promise";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

export type EmailDbConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
};

const REQUIRED = [
  "ARTEMIS_DB_HOST",
  "ARTEMIS_DB_NAME",
  "ARTEMIS_DB_USER",
  "ARTEMIS_DB_PASSWORD",
] as const;

export function readEmailDbConfig(): EmailDbConfig {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Artemis database is not configured. Missing: ${missing.join(", ")}`);
  }
  const parsedPort = Number.parseInt(process.env.ARTEMIS_DB_PORT || "3306", 10);
  return {
    host: process.env.ARTEMIS_DB_HOST!,
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3306,
    database: process.env.ARTEMIS_DB_NAME!,
    user: process.env.ARTEMIS_DB_USER!,
    password: process.env.ARTEMIS_DB_PASSWORD!,
  };
}

let pool: mysql.Pool | undefined;

function emailPool(): mysql.Pool {
  if (pool) return pool;
  const config = readEmailDbConfig();
  pool = mysql.createPool({
    ...config,
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 8_000,
    multipleStatements: false,
    supportBigNumbers: true,
    timezone: "Z",
    charset: "utf8mb4",
  });
  return pool;
}

export type EmailDbRunner = {
  query<T extends RowDataPacket>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  execute(sql: string, params?: readonly unknown[]): Promise<{ affectedRows: number }>;
};

function runner(connection: mysql.Pool | mysql.PoolConnection): EmailDbRunner {
  return {
    async query<T extends RowDataPacket>(sql: string, params: readonly unknown[] = []) {
      const [rows] = await connection.query<T[]>(sql, params as unknown[]);
      return rows;
    },
    async execute(sql: string, params: readonly unknown[] = []) {
      const [result] = await connection.execute<ResultSetHeader>(sql, params as any[]);
      return { affectedRows: result.affectedRows ?? 0 };
    },
  };
}

export function emailDb(): EmailDbRunner {
  return runner(emailPool());
}

export async function withEmailTransaction<T>(fn: (db: EmailDbRunner) => Promise<T>): Promise<T> {
  const connection = await emailPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await fn(runner(connection));
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve the original error; never leak driver details to the caller.
    }
    throw error;
  } finally {
    connection.release();
  }
}
