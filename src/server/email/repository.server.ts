/* eslint-disable @typescript-eslint/no-explicit-any -- MariaDB rows are normalized at this boundary. */
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";

import type {
  EmailConnection,
  EmailDraft,
  EmailDraftInput,
  EmailProviderId,
  ProviderTokens,
} from "@/services/email/contracts";
import { decryptEmailSecret, encryptEmailSecret } from "./crypto.server";
import { emailDb, withEmailTransaction, type EmailDbRunner } from "./db.server";

type DbRow = RowDataPacket & Record<string, any>;

function json<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function iso(value: unknown): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function connection(row: DbRow): EmailConnection {
  return {
    id: String(row.id),
    provider: row.provider,
    mailboxEmail: row.mailbox_email,
    mailboxName: row.mailbox_name ?? null,
    status: row.status,
    scopes: json<string[]>(row.granted_scopes, []),
    lastSyncAt: iso(row.last_sync_at),
    lastError: row.last_error ?? null,
  };
}

function normalizeDraftRow(row: DbRow): DbRow {
  return {
    ...row,
    to_recipients: json(row.to_recipients, []),
    cc_recipients: json(row.cc_recipients, []),
    bcc_recipients: json(row.bcc_recipients, []),
    attachment_metadata: json(row.attachment_metadata, []),
    crm_context: json(row.crm_context, {}),
    confirmation_expires_at: iso(row.confirmation_expires_at),
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
    sent_at: iso(row.sent_at),
  };
}

function draft(raw: DbRow, confirmationToken?: string): EmailDraft {
  const row = normalizeDraftRow(raw);
  return {
    id: String(row.id),
    connectionId: row.connection_id ?? undefined,
    to: row.to_recipients,
    cc: row.cc_recipients,
    bcc: row.bcc_recipients,
    subject: row.subject,
    bodyText: row.body_text,
    bodyHtml: row.body_html ?? undefined,
    attachments: row.attachment_metadata,
    crmContext: row.crm_context,
    status: row.status,
    confirmationToken,
    providerMessageId: row.provider_message_id ?? null,
    providerThreadId: row.provider_thread_id ?? null,
    failureReason: row.failure_reason ?? null,
    createdAt: row.created_at!,
    updatedAt: row.updated_at!,
  };
}

async function selectOne(db: EmailDbRunner, sql: string, params: readonly unknown[]) {
  return (await db.query<DbRow>(sql, params))[0] ?? null;
}

export async function listConnections(ownerKey: string): Promise<EmailConnection[]> {
  const rows = await emailDb().query<DbRow>(
    "SELECT * FROM artemis_email_connections WHERE owner_key = ? ORDER BY created_at",
    [ownerKey],
  );
  return rows.map(connection);
}

export async function getConnectionRecord(ownerKey: string, id?: string): Promise<DbRow | null> {
  const params: unknown[] = [ownerKey];
  let sql = "SELECT * FROM artemis_email_connections WHERE owner_key = ? AND status = 'connected'";
  if (id) {
    sql += " AND id = ?";
    params.push(id);
  }
  sql += " ORDER BY updated_at DESC LIMIT 1";
  return selectOne(emailDb(), sql, params);
}

export function tokensFromConnection(row: DbRow): ProviderTokens {
  return {
    accessToken: decryptEmailSecret(row.encrypted_access_token),
    refreshToken: row.encrypted_refresh_token
      ? decryptEmailSecret(row.encrypted_refresh_token)
      : undefined,
    expiresAt: iso(row.token_expires_at) ?? undefined,
    scope: json<string[]>(row.granted_scopes, []),
    tokenType: row.token_type ?? undefined,
  };
}

export async function saveConnection(input: {
  ownerKey: string;
  organizationId: string | null;
  provider: EmailProviderId;
  accountId: string;
  email: string;
  name?: string;
  tokens: ProviderTokens;
}): Promise<EmailConnection> {
  if (!input.accountId || !input.email)
    throw new Error("Mailbox identity response is incomplete");
  return withEmailTransaction(async (db) => {
    const collision = await selectOne(
      db,
      "SELECT id, owner_key FROM artemis_email_connections WHERE provider = ? AND provider_account_id = ? FOR UPDATE",
      [input.provider, input.accountId],
    );
    if (collision && collision.owner_key !== input.ownerKey) {
      throw new Error("That mailbox is already connected to another Artemis user");
    }
    const existing = await selectOne(
      db,
      "SELECT id FROM artemis_email_connections WHERE owner_key = ? AND provider = ? FOR UPDATE",
      [input.ownerKey, input.provider],
    );
    const id = String(existing?.id ?? collision?.id ?? randomUUID());
    const values = [
      input.accountId,
      input.email,
      input.name ?? null,
      encryptEmailSecret(input.tokens.accessToken),
      input.tokens.refreshToken ? encryptEmailSecret(input.tokens.refreshToken) : null,
      JSON.stringify(input.tokens.scope),
      input.tokens.tokenType ?? null,
      input.tokens.expiresAt ? new Date(input.tokens.expiresAt) : null,
      id,
      input.ownerKey,
    ];
    if (existing || collision) {
      await db.execute(
        `UPDATE artemis_email_connections
           SET provider_account_id = ?, mailbox_email = ?, mailbox_name = ?,
               encrypted_access_token = ?, encrypted_refresh_token = ?, granted_scopes = ?,
               token_type = ?, token_expires_at = ?, status = 'connected',
               last_sync_at = CURRENT_TIMESTAMP(3), last_error = NULL
         WHERE id = ? AND owner_key = ?`,
        values,
      );
    } else {
      await db.execute(
        `INSERT INTO artemis_email_connections
          (id, owner_key, provider, provider_account_id, mailbox_email, mailbox_name,
           encrypted_access_token, encrypted_refresh_token, granted_scopes, token_type,
           token_expires_at, status, last_sync_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'connected', CURRENT_TIMESTAMP(3))`,
        [id, input.ownerKey, input.provider, ...values.slice(0, 8)],
      );
    }
    const row = await selectOne(
      db,
      "SELECT * FROM artemis_email_connections WHERE id = ? AND owner_key = ?",
      [id, input.ownerKey],
    );
    if (!row) throw new Error("Unable to save mailbox connection");
    return connection(row);
  });
}

export async function updateTokens(
  id: string,
  ownerKey: string,
  tokens: ProviderTokens,
): Promise<void> {
  const result = await emailDb().execute(
    `UPDATE artemis_email_connections
       SET encrypted_access_token = ?, encrypted_refresh_token = ?, granted_scopes = ?,
           token_type = ?, token_expires_at = ?, status = 'connected', last_error = NULL
     WHERE id = ? AND owner_key = ?`,
    [
      encryptEmailSecret(tokens.accessToken),
      tokens.refreshToken ? encryptEmailSecret(tokens.refreshToken) : null,
      JSON.stringify(tokens.scope),
      tokens.tokenType ?? null,
      tokens.expiresAt ? new Date(tokens.expiresAt) : null,
      id,
      ownerKey,
    ],
  );
  if (result.affectedRows !== 1) throw new Error("Unable to update mailbox tokens");
}

export async function updateConnectionStatus(
  id: string,
  ownerKey: string,
  status: "expired" | "error" | "disconnected",
  lastError: string | null,
): Promise<void> {
  const result = await emailDb().execute(
    "UPDATE artemis_email_connections SET status = ?, last_error = ? WHERE id = ? AND owner_key = ?",
    [status, lastError, id, ownerKey],
  );
  if (result.affectedRows !== 1) throw new Error("Unable to update mailbox status");
}

export async function disconnectConnection(id: string, ownerKey: string): Promise<void> {
  await updateConnectionStatus(id, ownerKey, "disconnected", null);
}

export async function saveOAuthState(input: {
  stateHash: string;
  ownerKey: string;
  provider: EmailProviderId;
  encryptedVerifier: string;
  returnPath: string;
}): Promise<void> {
  const surface = input.returnPath === "/email" ? "agent" : "admin";
  await emailDb().execute(
    `INSERT INTO artemis_email_oauth_states
      (state_hash, owner_key, provider, surface, encrypted_pkce_verifier, return_path, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.stateHash,
      input.ownerKey,
      input.provider,
      surface,
      input.encryptedVerifier,
      input.returnPath,
      new Date(Date.now() + 10 * 60_000),
    ],
  );
}

export async function consumeOAuthState(
  stateHash: string,
  provider: EmailProviderId,
): Promise<DbRow> {
  return withEmailTransaction(async (db) => {
    const result = await db.execute(
      `UPDATE artemis_email_oauth_states SET consumed_at = CURRENT_TIMESTAMP(3)
       WHERE state_hash = ? AND provider = ? AND consumed_at IS NULL
         AND expires_at > CURRENT_TIMESTAMP(3)`,
      [stateHash, provider],
    );
    if (result.affectedRows !== 1) throw new Error("Email authorization expired or invalid");
    const row = await selectOne(
      db,
      "SELECT * FROM artemis_email_oauth_states WHERE state_hash = ? AND provider = ?",
      [stateHash, provider],
    );
    if (!row) throw new Error("Email authorization expired or invalid");
    return row;
  });
}

async function connectionSnapshot(
  db: EmailDbRunner,
  ownerKey: string,
  connectionId?: string,
): Promise<{ id: string | null; provider: EmailProviderId | null; mailbox: string | null }> {
  if (!connectionId) return { id: null, provider: null, mailbox: null };
  const row = await selectOne(
    db,
    "SELECT id, provider, mailbox_email FROM artemis_email_connections WHERE id = ? AND owner_key = ?",
    [connectionId, ownerKey],
  );
  if (!row) throw new Error("Mailbox connection not found");
  return { id: row.id, provider: row.provider, mailbox: row.mailbox_email };
}

function crmColumns(input: EmailDraftInput) {
  const context = input.crmContext ?? {};
  return [
    JSON.stringify(context),
    context.leadId ?? null,
    context.contactId ?? null,
    context.customerId ?? null,
    context.opportunityId ?? null,
  ];
}

export async function createDraft(
  ownerKey: string,
  input: EmailDraftInput,
  confirmationHash?: string,
): Promise<EmailDraft> {
  return withEmailTransaction(async (db) => {
    const id = randomUUID();
    const mailbox = await connectionSnapshot(db, ownerKey, input.connectionId);
    await db.execute(
      `INSERT INTO artemis_email_drafts
        (id, owner_key, connection_id, provider, mailbox_email, to_recipients, cc_recipients,
         bcc_recipients, subject, body_text, body_html, attachment_metadata, crm_context,
         lead_id, contact_id, customer_id, opportunity_id, status,
         confirmation_nonce_hash, confirmation_expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        ownerKey,
        mailbox.id,
        mailbox.provider,
        mailbox.mailbox,
        JSON.stringify(input.to),
        JSON.stringify(input.cc ?? []),
        JSON.stringify(input.bcc ?? []),
        input.subject,
        input.bodyText,
        input.bodyHtml ?? null,
        JSON.stringify(input.attachments ?? []),
        ...crmColumns(input),
        confirmationHash ? "awaiting_confirmation" : "draft",
        confirmationHash ?? null,
        confirmationHash ? new Date(Date.now() + 15 * 60_000) : null,
      ],
    );
    const row = await selectOne(db, "SELECT * FROM artemis_email_drafts WHERE id = ?", [id]);
    if (!row) throw new Error("Unable to save email draft");
    return draft(row);
  });
}

export async function updateDraft(
  ownerKey: string,
  id: string,
  input: EmailDraftInput,
  confirmationHash?: string,
): Promise<EmailDraft> {
  return withEmailTransaction(async (db) => {
    const mailbox = await connectionSnapshot(db, ownerKey, input.connectionId);
    const result = await db.execute(
      `UPDATE artemis_email_drafts
         SET connection_id = ?, provider = ?, mailbox_email = ?, to_recipients = ?,
             cc_recipients = ?, bcc_recipients = ?, subject = ?, body_text = ?, body_html = ?,
             attachment_metadata = ?, crm_context = ?, lead_id = ?, contact_id = ?,
             customer_id = ?, opportunity_id = ?, status = ?, confirmation_nonce_hash = ?,
             confirmation_expires_at = ?, failure_reason = NULL
       WHERE id = ? AND owner_key = ? AND status IN ('draft','awaiting_confirmation','failed')`,
      [
        mailbox.id,
        mailbox.provider,
        mailbox.mailbox,
        JSON.stringify(input.to),
        JSON.stringify(input.cc ?? []),
        JSON.stringify(input.bcc ?? []),
        input.subject,
        input.bodyText,
        input.bodyHtml ?? null,
        JSON.stringify(input.attachments ?? []),
        ...crmColumns(input),
        confirmationHash ? "awaiting_confirmation" : "draft",
        confirmationHash ?? null,
        confirmationHash ? new Date(Date.now() + 15 * 60_000) : null,
        id,
        ownerKey,
      ],
    );
    if (result.affectedRows !== 1) throw new Error("Email draft cannot be edited");
    const row = await selectOne(
      db,
      "SELECT * FROM artemis_email_drafts WHERE id = ? AND owner_key = ?",
      [id, ownerKey],
    );
    if (!row) throw new Error("Email draft cannot be edited");
    return draft(row);
  });
}

export async function discardDraft(ownerKey: string, id: string): Promise<void> {
  const result = await emailDb().execute(
    `UPDATE artemis_email_drafts
       SET status = 'discarded', confirmation_nonce_hash = NULL, confirmation_expires_at = NULL
     WHERE id = ? AND owner_key = ? AND status IN ('draft','awaiting_confirmation','failed')`,
    [id, ownerKey],
  );
  if (result.affectedRows !== 1) throw new Error("Email draft cannot be discarded");
}

export async function listDrafts(ownerKey: string): Promise<EmailDraft[]> {
  const rows = await emailDb().query<DbRow>(
    `SELECT * FROM artemis_email_drafts
     WHERE owner_key = ? AND status IN ('draft','awaiting_confirmation','failed')
     ORDER BY updated_at DESC LIMIT 30`,
    [ownerKey],
  );
  return rows.map((row) => draft(row));
}

export async function getDraftRecord(ownerKey: string, id: string): Promise<DbRow | null> {
  const row = await selectOne(
    emailDb(),
    "SELECT * FROM artemis_email_drafts WHERE id = ? AND owner_key = ?",
    [id, ownerKey],
  );
  return row ? normalizeDraftRow(row) : null;
}

const PATCH_COLUMNS = new Set([
  "status",
  "failure_reason",
  "sent_at",
  "provider_message_id",
  "provider_thread_id",
  "confirmation_nonce_hash",
  "confirmation_expires_at",
]);

export async function patchDraft(
  ownerKey: string,
  id: string,
  values: Record<string, unknown>,
): Promise<DbRow> {
  const entries = Object.entries(values).filter(([key]) => PATCH_COLUMNS.has(key));
  if (!entries.length || entries.length !== Object.keys(values).length)
    throw new Error("Invalid email draft update");
  const result = await emailDb().execute(
    `UPDATE artemis_email_drafts SET ${entries.map(([key]) => `${key} = ?`).join(", ")}
     WHERE id = ? AND owner_key = ?`,
    [
      ...entries.map(([key, value]) =>
        key.endsWith("_at") && value ? new Date(String(value)) : value,
      ),
      id,
      ownerKey,
    ],
  );
  if (result.affectedRows !== 1) throw new Error("Unable to update email draft");
  const row = await getDraftRecord(ownerKey, id);
  if (!row) throw new Error("Unable to update email draft");
  return row;
}

export async function claimDraftForSend(
  ownerKey: string,
  id: string,
  confirmationHash: string,
  sendAttemptId: string,
  now = new Date().toISOString(),
): Promise<DbRow | null> {
  return withEmailTransaction(async (db) => {
    const result = await db.execute(
      `UPDATE artemis_email_drafts
         SET status = 'sending', failure_reason = NULL, send_attempt_id = ?, send_started_at = ?
       WHERE id = ? AND owner_key = ? AND status = 'awaiting_confirmation'
         AND confirmation_nonce_hash = ? AND confirmation_expires_at >= ?`,
      [sendAttemptId, new Date(now), id, ownerKey, confirmationHash, new Date(now)],
    );
    if (result.affectedRows !== 1) return null;
    const row = await selectOne(
      db,
      "SELECT * FROM artemis_email_drafts WHERE id = ? AND owner_key = ? AND send_attempt_id = ?",
      [id, ownerKey, sendAttemptId],
    );
    return row ? normalizeDraftRow(row) : null;
  });
}

function normalizedActivity(row: DbRow): DbRow {
  return {
    ...row,
    recipients: json(row.recipients, []),
    metadata: json(row.metadata, {}),
    occurred_at: iso(row.occurred_at),
  };
}

export async function logEmailActivity(row: Record<string, unknown>): Promise<void> {
  await emailDb().execute(
    `INSERT INTO artemis_email_activities
      (id, owner_key, connection_id, draft_id, direction, provider, mailbox_email, recipients,
       subject, provider_message_id, provider_thread_id, lead_id, contact_id, customer_id,
       opportunity_id, send_result, send_attempt_id, error_code, metadata, occurred_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(),
      row.owner_key,
      row.connection_id ?? null,
      row.draft_id ?? null,
      row.direction,
      row.provider,
      row.mailbox_email,
      JSON.stringify(row.recipients ?? []),
      row.subject,
      row.provider_message_id ?? null,
      row.provider_thread_id ?? null,
      row.lead_id ?? null,
      row.contact_id ?? null,
      row.customer_id ?? null,
      row.opportunity_id ?? null,
      row.send_result,
      row.send_attempt_id ?? null,
      row.error_code ?? null,
      JSON.stringify(row.metadata ?? {}),
      row.occurred_at ? new Date(String(row.occurred_at)) : new Date(),
    ],
  );
}

export async function listActivities(ownerKey: string): Promise<DbRow[]> {
  const rows = await emailDb().query<DbRow>(
    "SELECT * FROM artemis_email_activities WHERE owner_key = ? ORDER BY occurred_at DESC LIMIT 50",
    [ownerKey],
  );
  return rows.map(normalizedActivity);
}

export async function listEmailActivitiesForCrm(
  ownerKey: string,
  association: { leadId?: string; contactId?: string; customerId?: string; opportunityId?: string },
): Promise<DbRow[]> {
  const filters: string[] = [];
  const params: unknown[] = [ownerKey];
  for (const [column, value] of [
    ["lead_id", association.leadId],
    ["contact_id", association.contactId],
    ["customer_id", association.customerId],
    ["opportunity_id", association.opportunityId],
  ] as const) {
    if (value) {
      filters.push(`${column} = ?`);
      params.push(value);
    }
  }
  if (!filters.length) return [];
  const rows = await emailDb().query<DbRow>(
    `SELECT * FROM artemis_email_activities
     WHERE owner_key = ? AND (${filters.join(" OR ")})
     ORDER BY occurred_at DESC LIMIT 50`,
    params,
  );
  return rows.map(normalizedActivity);
}
