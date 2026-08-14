import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { clearSession, getSession, updateSession } from "@tanstack/react-start/server";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { establishExistingArtemisUserByVerifiedEmail } from "./auth.server";
import { artemisSessionPassword } from "./session.server";

const AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

type GoogleFlow = { state: string; nonce: string; verifier: string; startedAt: number };

export function validateGoogleCallbackInput(
  input: { code: string; state: string; providerError: string | null },
  flow: Partial<GoogleFlow> | null | undefined,
  now = Date.now(),
) {
  if (input.providerError || !input.code || !input.state || !flow?.state) return false;
  const expected = Buffer.from(flow.state);
  const received = Buffer.from(input.state);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return false;
  return Boolean(
    flow.verifier &&
    flow.nonce &&
    Number.isFinite(flow.startedAt) &&
    now - Number(flow.startedAt) <= 10 * 60 * 1000,
  );
}

function flowConfig() {
  return {
    password: artemisSessionPassword(),
    name: "artemis-google-oauth-flow",
    maxAge: 10 * 60,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/api/auth/google" },
  };
}

export function readGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? "";
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim() ?? "";
  if (!clientId || !clientSecret || !redirectUri)
    return { ok: false as const, reason: "Google sign-in is not configured." };
  if (redirectUri !== "https://myartemis.dev/api/auth/google/callback")
    return {
      ok: false as const,
      reason: "Google sign-in redirect URI is not approved for production.",
    };
  return { ok: true as const, clientId, clientSecret, redirectUri };
}

export function createGoogleFlow() {
  const verifier = randomBytes(32).toString("base64url");
  return {
    state: randomBytes(32).toString("base64url"),
    nonce: randomBytes(32).toString("base64url"),
    verifier,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
  };
}

export async function beginGoogleOAuth() {
  const config = readGoogleOAuthConfig();
  if (!config.ok) return { ok: false as const, reason: config.reason };
  const flow = createGoogleFlow();
  await updateSession<GoogleFlow>(flowConfig(), {
    state: flow.state,
    nonce: flow.nonce,
    verifier: flow.verifier,
    startedAt: Date.now(),
  });
  const url = new URL(AUTHORIZATION_ENDPOINT);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: flow.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { ok: true as const, url: url.toString() };
}

export async function finishGoogleOAuth(requestUrl: string) {
  const config = readGoogleOAuthConfig();
  if (!config.ok) return { ok: false as const, reason: "not_configured" as const };
  const url = new URL(requestUrl);
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const providerError = url.searchParams.get("error");
  const flow = (await getSession<GoogleFlow>(flowConfig())).data;
  await clearSession(flowConfig());
  if (!validateGoogleCallbackInput({ code, state, providerError }, flow))
    return { ok: false as const, reason: "invalid_or_expired_oauth_flow" as const };
  const verifier = flow!.verifier!;
  const nonce = flow!.nonce!;

  const tokenResponse = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) return { ok: false as const, reason: "token_exchange_failed" as const };
  const token = (await tokenResponse.json()) as { id_token?: string };
  if (!token.id_token) return { ok: false as const, reason: "missing_id_token" as const };

  const { payload } = await jwtVerify(token.id_token, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId,
    algorithms: ["RS256"],
  });
  if (typeof payload.nonce !== "string")
    return { ok: false as const, reason: "invalid_nonce" as const };
  const expectedNonce = Buffer.from(nonce);
  const returnedNonce = Buffer.from(payload.nonce);
  if (
    expectedNonce.length !== returnedNonce.length ||
    !timingSafeEqual(expectedNonce, returnedNonce)
  )
    return { ok: false as const, reason: "invalid_nonce" as const };
  if (payload.email_verified !== true || typeof payload.email !== "string")
    return { ok: false as const, reason: "unverified_email" as const };
  const linked = await establishExistingArtemisUserByVerifiedEmail(payload.email);
  if (!linked.ok) return linked;
  return { ok: true as const };
}
