import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decryptEmailSecret, emailSecretHash, encryptEmailSecret } from "./crypto.server";
import { getEmailProvider } from "./providers.server";
import { isValidSendConfirmation, resolveRecipientCandidates } from "./service.server";

describe("Artemis email security and provider adapters", () => {
  beforeEach(() => {
    process.env.EMAIL_TOKEN_ENCRYPTION_KEY = "test-only-email-encryption-key-with-32-chars";
    process.env.GOOGLE_EMAIL_CLIENT_ID = "google-client";
    process.env.GOOGLE_EMAIL_CLIENT_SECRET = "google-secret";
    process.env.MICROSOFT_EMAIL_CLIENT_ID = "microsoft-client";
    process.env.MICROSOFT_EMAIL_CLIENT_SECRET = "microsoft-secret";
    process.env.MICROSOFT_EMAIL_TENANT = "common";
  });
  afterEach(() => vi.restoreAllMocks());

  it("encrypts OAuth token material with authenticated encryption", () => {
    const encrypted = encryptEmailSecret('{"accessToken":"private"}');
    expect(encrypted).not.toContain("private");
    expect(decryptEmailSecret(encrypted)).toContain("private");
  });

  it("builds Google OAuth with state, PKCE, offline access, and minimal send/contact scopes", () => {
    const url = new URL(
      getEmailProvider("google").authorizationUrl({
        state: "state-1",
        codeChallenge: "challenge",
        redirectUri: "https://app.example.test/api/email/oauth/google/callback",
      }),
    );
    expect(url.searchParams.get("state")).toBe("state-1");
    expect(url.searchParams.get("code_challenge")).toBe("challenge");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("scope")).toContain("gmail.send");
    expect(url.searchParams.get("scope")).not.toContain("gmail.modify");
  });

  it("builds Microsoft OAuth with PKCE, Mail.Send, Contacts.Read, and no Mail.Read", () => {
    const url = new URL(
      getEmailProvider("microsoft").authorizationUrl({
        state: "state-2",
        codeChallenge: "challenge",
        redirectUri: "https://app.example.test/api/email/oauth/microsoft/callback",
      }),
    );
    expect(url.searchParams.get("state")).toBe("state-2");
    expect(url.searchParams.get("scope")).toContain("Mail.Send");
    expect(url.searchParams.get("scope")).toContain("Contacts.Read");
    expect(url.searchParams.get("scope")).not.toContain("Mail.Read");
  });

  it("refreshes Google tokens without losing the refresh token", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ access_token: "new-access", expires_in: 3600, token_type: "Bearer" }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        ),
    );
    const result = await getEmailProvider("google").refresh({
      accessToken: "old",
      refreshToken: "refresh",
      scope: ["email"],
    });
    expect(result.accessToken).toBe("new-access");
    expect(result.refreshToken).toBe("refresh");
  });

  it("sends Gmail through the provider API without exposing tokens in the body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "msg-1", threadId: "thread-1" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const sent = await getEmailProvider("google").send(
      { accessToken: "secret-access", scope: [] },
      { to: [{ email: "customer@example.com" }], subject: "Thanks", bodyText: "Thank you." },
    );
    expect(sent).toEqual({ messageId: "msg-1", threadId: "thread-1" });
    expect(String(fetchMock.mock.calls[0][1]?.body)).not.toContain("secret-access");
  });

  it("rejects provider send failures with a recoverable error", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("rate limited", { status: 429, headers: { "retry-after": "30" } }),
        ),
    );
    await expect(
      getEmailProvider("google").send(
        { accessToken: "token", scope: [] },
        { to: [{ email: "customer@example.com" }], subject: "Hello", bodyText: "Body" },
      ),
    ).rejects.toThrow("retry after 30s");
  });

  it("resolves current CRM context pronouns deterministically", () => {
    expect(
      resolveRecipientCandidates(
        "her",
        { name: "Sarah Johnson", email: "sarah@example.com" },
        [],
        [],
      ),
    ).toEqual({
      status: "resolved",
      recipient: { email: "sarah@example.com", name: "Sarah Johnson" },
      source: "context",
    });
  });

  it("does not silently choose an ambiguous contact", () => {
    const result = resolveRecipientCandidates(
      "Crystal",
      undefined,
      [
        { name: "Crystal A", email: "a@example.com", source: "crm" },
        { name: "Crystal B", email: "b@example.com", source: "crm" },
      ],
      [],
    );
    expect(result?.status).toBe("ambiguous");
  });

  it("requires a one-time unexpired confirmation before send", () => {
    const token = "confirmation";
    const row = {
      status: "awaiting_confirmation",
      confirmation_nonce_hash: emailSecretHash(token),
      confirmation_expires_at: new Date(Date.now() + 60_000).toISOString(),
    };
    expect(isValidSendConfirmation(row, token)).toBe(true);
    expect(isValidSendConfirmation(row, "wrong")).toBe(false);
    expect(
      isValidSendConfirmation(
        { ...row, confirmation_expires_at: new Date(0).toISOString() },
        token,
      ),
    ).toBe(false);
  });
});
