/* eslint-disable @typescript-eslint/no-explicit-any -- isolated driver doubles intentionally model raw rows. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  queries: [] as Array<{ sql: string; params: readonly unknown[] }>,
  executes: [] as Array<{ sql: string; params: readonly unknown[] }>,
  queryResults: [] as any[][],
  affectedRows: [] as number[],
}));

const runner = vi.hoisted(() => ({
  query: async (sql: string, params: readonly unknown[] = []) => {
    state.queries.push({ sql, params });
    return state.queryResults.shift() ?? [];
  },
  execute: async (sql: string, params: readonly unknown[] = []) => {
    state.executes.push({ sql, params });
    return { affectedRows: state.affectedRows.shift() ?? 1 };
  },
}));

vi.mock("./db.server", () => ({
  emailDb: () => runner,
  withEmailTransaction: async (fn: (db: typeof runner) => unknown) => fn(runner),
}));

import {
  claimDraftForSend,
  consumeOAuthState,
  createDraft,
  getConnectionRecord,
  listEmailActivitiesForCrm,
  logEmailActivity,
  saveConnection,
  saveOAuthState,
  tokensFromConnection,
} from "./repository.server";

describe("MariaDB Email repository", () => {
  beforeEach(() => {
    process.env.EMAIL_TOKEN_ENCRYPTION_KEY = "repository-test-encryption-key-that-is-long-enough";
    state.queries = [];
    state.executes = [];
    state.queryResults = [];
    state.affectedRows = [];
  });

  it("creates owner/provider-bound, expiring OAuth state without SQL interpolation", async () => {
    await saveOAuthState({
      stateHash: "a".repeat(64),
      ownerKey: "agent:alice",
      provider: "google",
      encryptedVerifier: "encrypted-verifier",
      returnPath: "/email",
    });
    expect(state.executes[0].sql).toContain("VALUES (?, ?, ?, ?, ?, ?, ?)");
    expect(state.executes[0].params.slice(0, 6)).toEqual([
      "a".repeat(64),
      "agent:alice",
      "google",
      "agent",
      "encrypted-verifier",
      "/email",
    ]);
    expect(state.executes[0].params[6]).toBeInstanceOf(Date);
  });

  it("consumes an OAuth state exactly once", async () => {
    state.affectedRows = [1, 0];
    state.queryResults = [[{ owner_key: "agent:alice", provider: "google" }]];
    await expect(consumeOAuthState("hash", "google")).resolves.toMatchObject({
      owner_key: "agent:alice",
    });
    await expect(consumeOAuthState("hash", "google")).rejects.toThrow("expired or invalid");
    expect(state.executes[0].sql).toContain("consumed_at IS NULL");
    expect(state.executes[0].sql).toContain("expires_at > CURRENT_TIMESTAMP(3)");
  });

  it("encrypts access and refresh tokens separately before persistence", async () => {
    state.queryResults = [
      [],
      [],
      [
        {
          id: "connection-1",
          provider: "google",
          mailbox_email: "alice@example.com",
          mailbox_name: "Alice",
          status: "connected",
          granted_scopes: '["gmail.send"]',
          last_sync_at: null,
          last_error: null,
        },
      ],
    ];
    await saveConnection({
      ownerKey: "agent:alice",
      organizationId: null,
      provider: "google",
      accountId: "provider-account",
      email: "alice@example.com",
      tokens: {
        accessToken: "plain-access-token",
        refreshToken: "plain-refresh-token",
        scope: ["gmail.send"],
      },
    });
    const insert = state.executes.find((entry) => entry.sql.includes("INSERT INTO"))!;
    expect(insert.params).not.toContain("plain-access-token");
    expect(insert.params).not.toContain("plain-refresh-token");
    const encrypted = insert.params.filter(
      (value) => typeof value === "string" && value.startsWith("v1."),
    );
    expect(encrypted).toHaveLength(2);
    expect(
      tokensFromConnection({
        encrypted_access_token: encrypted[0],
        encrypted_refresh_token: encrypted[1],
        granted_scopes: '["gmail.send"]',
      } as any),
    ).toMatchObject({
      accessToken: "plain-access-token",
      refreshToken: "plain-refresh-token",
    });
  });

  it("always scopes connection access to the authenticated owner", async () => {
    state.queryResults = [[]];
    await getConnectionRecord("admin:alice", "connection-1");
    expect(state.queries[0].sql).toContain("owner_key = ?");
    expect(state.queries[0].params).toEqual(["admin:alice", "connection-1"]);
  });

  it("persists drafts as JSON with stable CRM identifiers and owner isolation", async () => {
    state.queryResults = [
      [{ id: "connection-1", provider: "google", mailbox_email: "alice@example.com" }],
      [
        {
          id: "draft-1",
          owner_key: "agent:alice",
          connection_id: "connection-1",
          status: "awaiting_confirmation",
          to_recipients: '[{"email":"lead@example.com"}]',
          cc_recipients: "[]",
          bcc_recipients: "[]",
          subject: "Follow up",
          body_text: "Body",
          body_html: null,
          attachment_metadata: "[]",
          crm_context: '{"leadId":"42"}',
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
    ];
    const saved = await createDraft(
      "agent:alice",
      {
        connectionId: "connection-1",
        to: [{ email: "lead@example.com" }],
        subject: "Follow up",
        bodyText: "Body",
        crmContext: { leadId: "42" },
      },
      "confirmation-hash",
    );
    expect(saved).toMatchObject({ id: "draft-1", status: "awaiting_confirmation" });
    expect(state.queries[0].params).toEqual(["connection-1", "agent:alice"]);
    const insert = state.executes[0];
    expect(insert.params).toContain('{"leadId":"42"}');
    expect(insert.params).toContain("42");
    expect(insert.params).toContain("agent:alice");
  });

  it("atomically allows only one conditional send claim", async () => {
    state.affectedRows = [1, 0];
    state.queryResults = [
      [
        {
          id: "draft-1",
          owner_key: "agent:alice",
          status: "sending",
          to_recipients: "[]",
          cc_recipients: "[]",
          bcc_recipients: "[]",
          attachment_metadata: "[]",
          crm_context: "{}",
        },
      ],
    ];
    const now = "2026-08-09T20:00:00.000Z";
    const first = await claimDraftForSend("agent:alice", "draft-1", "hash", "attempt-1", now);
    const second = await claimDraftForSend("agent:alice", "draft-1", "hash", "attempt-2", now);
    expect(first).toMatchObject({ status: "sending" });
    expect(second).toBeNull();
    expect(state.executes[0].sql).toContain("status = 'awaiting_confirmation'");
    expect(state.executes[0].sql).toContain("confirmation_nonce_hash = ?");
    expect(state.executes[0].sql).toContain("confirmation_expires_at >= ?");
  });

  it("retrieves lead Email activity with owner isolation", async () => {
    state.queryResults = [
      [
        {
          id: "activity-1",
          recipients: "[]",
          metadata: "{}",
          occurred_at: new Date("2026-08-09T20:00:00Z"),
        },
      ],
    ];
    const rows = await listEmailActivitiesForCrm("agent:alice", { leadId: "42" });
    expect(rows).toHaveLength(1);
    expect(state.queries[0].sql).toContain("owner_key = ? AND (lead_id = ?)");
    expect(state.queries[0].params).toEqual(["agent:alice", "42"]);
  });

  it("logs minimal activity metadata without message bodies", async () => {
    await logEmailActivity({
      owner_key: "agent:alice",
      direction: "outbound",
      provider: "google",
      mailbox_email: "alice@example.com",
      recipients: [{ email: "lead@example.com" }],
      subject: "Follow up",
      lead_id: "42",
      send_result: "sent",
      send_attempt_id: "attempt-1",
      metadata: { source: "artemis" },
    });
    expect(state.executes[0].sql).toContain("INSERT INTO artemis_email_activities");
    expect(state.executes[0].sql).not.toMatch(/body_text|body_html/);
    expect(state.executes[0].params).toContain("agent:alice");
    expect(state.executes[0].params).toContain("42");
  });
});
