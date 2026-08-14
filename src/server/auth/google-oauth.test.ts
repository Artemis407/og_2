import { afterEach, describe, expect, it } from "vitest";

import {
  createGoogleFlow,
  readGoogleOAuthConfig,
  validateGoogleCallbackInput,
} from "./google-oauth.server";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("Google OAuth security parameters", () => {
  it("creates independent state, nonce, verifier and an S256 challenge", () => {
    const first = createGoogleFlow();
    const second = createGoogleFlow();
    expect(first.state).not.toBe(second.state);
    expect(first.nonce).not.toBe(second.nonce);
    expect(first.verifier).not.toBe(second.verifier);
    expect(first.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("accepts only the exact state during the short-lived flow window", () => {
    const flow = { state: "state-value", nonce: "nonce", verifier: "verifier", startedAt: 1_000 };
    expect(
      validateGoogleCallbackInput(
        { code: "code", state: "state-value", providerError: null },
        flow,
        2_000,
      ),
    ).toBe(true);
    expect(
      validateGoogleCallbackInput(
        { code: "code", state: "wrong-value", providerError: null },
        flow,
        2_000,
      ),
    ).toBe(false);
    expect(
      validateGoogleCallbackInput(
        { code: "code", state: "state-value", providerError: null },
        flow,
        700_001,
      ),
    ).toBe(false);
    expect(
      validateGoogleCallbackInput(
        { code: "", state: "state-value", providerError: null },
        flow,
        2_000,
      ),
    ).toBe(false);
  });

  it("requires the exact production callback and all server credentials", () => {
    process.env.GOOGLE_OAUTH_CLIENT_ID = "client-id";
    process.env.GOOGLE_OAUTH_CLIENT_SECRET = "client-secret";
    process.env.GOOGLE_OAUTH_REDIRECT_URI = "https://myartemis.dev/api/auth/google/callback";
    expect(readGoogleOAuthConfig().ok).toBe(true);
    process.env.GOOGLE_OAUTH_REDIRECT_URI = "https://attacker.example/callback";
    expect(readGoogleOAuthConfig().ok).toBe(false);
    delete process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    expect(readGoogleOAuthConfig().ok).toBe(false);
  });
});
