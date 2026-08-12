import { createHash, randomBytes } from "node:crypto";
import type { EmailProviderId, EmailSurface } from "@/services/email/contracts";
import { decryptEmailSecret, emailSecretHash, encryptEmailSecret } from "./crypto.server";
import { requireEmailOwner } from "./identity.server";
import { consumeOAuthState, saveConnection, saveOAuthState } from "./repository.server";
import { emailOAuthRedirectUri, getEmailProvider } from "./providers.server";

export function emailReturnPath(surface: EmailSurface): "/email" | "/admin/email" {
  return surface === "agent" ? "/email" : "/admin/email";
}

export function surfaceForEmailReturn(path: string | null): EmailSurface {
  if (path === "/email") return "agent";
  if (path === "/admin/email") return "admin";
  throw new Error("Invalid Artemis email return route");
}

export async function beginEmailOAuth(
  providerId: EmailProviderId,
  returnPath: string | null,
): Promise<string> {
  const surface = surfaceForEmailReturn(returnPath);
  const owner = await requireEmailOwner(surface);
  const provider = getEmailProvider(providerId);
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  await saveOAuthState({
    stateHash: emailSecretHash(state),
    ownerKey: owner.key,
    provider: providerId,
    encryptedVerifier: encryptEmailSecret(verifier),
    returnPath: emailReturnPath(surface),
  });
  return provider.authorizationUrl({
    state,
    codeChallenge: challenge,
    redirectUri: emailOAuthRedirectUri(providerId),
  });
}

export async function finishEmailOAuth(
  providerId: EmailProviderId,
  query: URLSearchParams,
): Promise<{ path: "/email" | "/admin/email"; error?: string }> {
  const state = query.get("state");
  if (!state) throw new Error("Email authorization response is incomplete");
  const record = await consumeOAuthState(emailSecretHash(state), providerId);
  const surface = surfaceForEmailReturn(record.return_path);
  let stage = "owner_validation";
  try {
    const owner = await requireEmailOwner(surface);
    if (record.owner_key !== owner.key) throw new Error("Email authorization owner does not match");
    if (query.get("error"))
      return { path: emailReturnPath(surface), error: "Google authorization was cancelled." };
    const code = query.get("code");
    if (!code)
      return {
        path: emailReturnPath(surface),
        error: "Unable to connect Gmail. Please try again.",
      };
    const provider = getEmailProvider(providerId);
    stage = "token_exchange";
    const tokens = await provider.exchangeCode({
      code,
      codeVerifier: decryptEmailSecret(record.encrypted_pkce_verifier),
      redirectUri: emailOAuthRedirectUri(providerId),
    });
    stage = "mailbox_identity";
    const mailbox = await provider.mailbox(tokens);
    stage = "connection_persistence";
    await saveConnection({
      ownerKey: owner.key,
      organizationId: owner.organizationId,
      provider: providerId,
      accountId: mailbox.accountId,
      email: mailbox.email,
      name: mailbox.name,
      tokens,
    });
    return { path: emailReturnPath(surface) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown failure";
    console.error(`[artemis-email-oauth] provider=${providerId} stage=${stage} error=${reason}`);
    return {
      path: emailReturnPath(surface),
      error:
        providerId === "google"
          ? "Unable to connect Gmail. Please try again."
          : "Unable to connect Microsoft email. Please try again.",
    };
  }
}
