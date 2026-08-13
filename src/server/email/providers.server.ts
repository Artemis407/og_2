import { emailBaseUrl, emailMessageIdDomain, readEmailProviderConfig } from "./config.server";
import type {
  EmailDraftInput,
  EmailProviderId,
  ProviderContact,
  ProviderMailbox,
  ProviderSendResult,
  ProviderTokens,
  UserEmailProvider,
} from "@/services/email/contracts";
import { ProviderSendError } from "@/services/email/contracts";

async function jsonRequest<T>(url: string, init: RequestInit, label: string): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) {
    const retry = response.headers.get("retry-after");
    const suffix = retry ? `; retry after ${retry}s` : "";
    throw new Error(`${label} failed (${response.status})${suffix}`);
  }
  return response.status === 204 ? ({} as T) : ((await response.json()) as T);
}

function encodeMime(input: EmailDraftInput): string {
  const header = (items: Array<{ email: string; name?: string }> = []) =>
    items
      .map((item) =>
        item.name ? `"${item.name.replace(/["\r\n]/g, "")}" <${item.email}>` : item.email,
      )
      .join(", ");
  const lines = [
    `To: ${header(input.to)}`,
    ...(input.cc?.length ? [`Cc: ${header(input.cc)}`] : []),
    ...(input.bcc?.length ? [`Bcc: ${header(input.bcc)}`] : []),
    `Subject: ${input.subject.replace(/[\r\n]/g, " ")}`,
    ...(input.sendAttemptId
      ? [`Message-ID: <artemis-${input.sendAttemptId}@${emailMessageIdDomain()}>`]
      : []),
    "MIME-Version: 1.0",
    `Content-Type: ${input.bodyHtml ? "text/html" : "text/plain"}; charset=UTF-8`,
    "Content-Transfer-Encoding: 8bit",
    "",
    input.bodyHtml || input.bodyText,
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

class GoogleEmailProvider implements UserEmailProvider {
  readonly id = "google" as const;
  private scopes = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/contacts.readonly",
  ];

  authorizationUrl(input: { state: string; codeChallenge: string; redirectUri: string }): string {
    const { clientId } = readEmailProviderConfig(this.id);
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: input.redirectUri,
      response_type: "code",
      scope: this.scopes.join(" "),
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state: input.state,
      code_challenge: input.codeChallenge,
      code_challenge_method: "S256",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
  }

  async exchangeCode(input: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<ProviderTokens> {
    const config = readEmailProviderConfig(this.id);
    const body = new URLSearchParams({
      code: input.code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
    });
    const result = await jsonRequest<{
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      scope: string;
      token_type: string;
    }>(
      "https://oauth2.googleapis.com/token",
      { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
      "Google OAuth exchange",
    );
    return {
      accessToken: result.access_token,
      refreshToken: result.refresh_token,
      expiresAt: new Date(Date.now() + result.expires_in * 1000).toISOString(),
      scope: result.scope.split(" "),
      tokenType: result.token_type,
    };
  }

  async refresh(tokens: ProviderTokens): Promise<ProviderTokens> {
    if (!tokens.refreshToken) throw new Error("Google access expired; reconnect the mailbox");
    const config = readEmailProviderConfig(this.id);
    const body = new URLSearchParams({
      refresh_token: tokens.refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "refresh_token",
    });
    const result = await jsonRequest<{
      access_token: string;
      expires_in: number;
      scope?: string;
      token_type: string;
    }>(
      "https://oauth2.googleapis.com/token",
      { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
      "Google token refresh",
    );
    return {
      ...tokens,
      accessToken: result.access_token,
      expiresAt: new Date(Date.now() + result.expires_in * 1000).toISOString(),
      scope: result.scope?.split(" ") ?? tokens.scope,
      tokenType: result.token_type,
    };
  }

  async revoke(tokens: ProviderTokens): Promise<void> {
    const token = tokens.refreshToken || tokens.accessToken;
    const response = await fetch(
      `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) throw new Error(`Google revocation was rejected (${response.status})`);
  }

  mailbox(tokens: ProviderTokens): Promise<ProviderMailbox> {
    return jsonRequest<{ sub: string; email: string; name?: string }>(
      "https://openidconnect.googleapis.com/v1/userinfo",
      { headers: { authorization: `Bearer ${tokens.accessToken}` } },
      "Google mailbox identity",
    ).then((x) => ({ accountId: x.sub, email: x.email, name: x.name }));
  }

  async contacts(tokens: ProviderTokens, query: string): Promise<ProviderContact[]> {
    const params = new URLSearchParams({ query, readMask: "names,emailAddresses", pageSize: "10" });
    const data = await jsonRequest<{
      results?: Array<{
        person?: {
          resourceName?: string;
          names?: Array<{ displayName?: string }>;
          emailAddresses?: Array<{ value?: string }>;
        };
      }>;
    }>(
      `https://people.googleapis.com/v1/people:searchContacts?${params}`,
      { headers: { authorization: `Bearer ${tokens.accessToken}` } },
      "Google contacts",
    );
    return (data.results ?? []).flatMap(({ person }) =>
      person?.emailAddresses?.[0]?.value
        ? [
            {
              providerId: person.resourceName ?? person.emailAddresses[0].value!,
              email: person.emailAddresses[0].value!,
              name: person.names?.[0]?.displayName,
            },
          ]
        : [],
    );
  }

  async send(tokens: ProviderTokens, input: EmailDraftInput): Promise<ProviderSendResult> {
    try {
      const data = await jsonRequest<{ id: string; threadId?: string }>(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${tokens.accessToken}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ raw: encodeMime(input) }),
        },
        "Gmail send",
      );
      return { messageId: data.id, threadId: data.threadId };
    } catch (error) {
      if (error instanceof TypeError || error instanceof DOMException)
        throw new ProviderSendError(
          "Gmail delivery result is unknown. Review the mailbox before taking further action.",
          "unknown",
          { cause: error },
        );
      throw new ProviderSendError(
        error instanceof Error ? error.message : "Gmail rejected the email.",
        "rejected",
        { cause: error },
      );
    }
  }
}

class MicrosoftEmailProvider implements UserEmailProvider {
  readonly id = "microsoft" as const;
  private scopes = [
    "openid",
    "profile",
    "email",
    "offline_access",
    "User.Read",
    "Mail.Send",
    "Contacts.Read",
  ];
  private authority(): string {
    return `https://login.microsoftonline.com/${readEmailProviderConfig(this.id).tenant}`;
  }

  authorizationUrl(input: { state: string; codeChallenge: string; redirectUri: string }): string {
    const { clientId } = readEmailProviderConfig(this.id);
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: input.redirectUri,
      response_type: "code",
      response_mode: "query",
      scope: this.scopes.join(" "),
      state: input.state,
      code_challenge: input.codeChallenge,
      code_challenge_method: "S256",
    });
    return `${this.authority()}/oauth2/v2.0/authorize?${query}`;
  }

  async exchangeCode(input: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<ProviderTokens> {
    const config = readEmailProviderConfig(this.id);
    const body = new URLSearchParams({
      code: input.code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
      scope: this.scopes.join(" "),
    });
    const result = await jsonRequest<{
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      scope: string;
      token_type: string;
    }>(
      `${this.authority()}/oauth2/v2.0/token`,
      { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
      "Microsoft OAuth exchange",
    );
    return {
      accessToken: result.access_token,
      refreshToken: result.refresh_token,
      expiresAt: new Date(Date.now() + result.expires_in * 1000).toISOString(),
      scope: result.scope.split(" "),
      tokenType: result.token_type,
    };
  }

  async refresh(tokens: ProviderTokens): Promise<ProviderTokens> {
    if (!tokens.refreshToken) throw new Error("Microsoft access expired; reconnect the mailbox");
    const config = readEmailProviderConfig(this.id);
    const body = new URLSearchParams({
      refresh_token: tokens.refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "refresh_token",
      scope: this.scopes.join(" "),
    });
    const result = await jsonRequest<{
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      scope: string;
      token_type: string;
    }>(
      `${this.authority()}/oauth2/v2.0/token`,
      { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
      "Microsoft token refresh",
    );
    return {
      accessToken: result.access_token,
      refreshToken: result.refresh_token || tokens.refreshToken,
      expiresAt: new Date(Date.now() + result.expires_in * 1000).toISOString(),
      scope: result.scope.split(" "),
      tokenType: result.token_type,
    };
  }

  async revoke(): Promise<void> {
    /* Graph has no universal delegated-token revocation endpoint; local deletion is authoritative. */
  }

  mailbox(tokens: ProviderTokens): Promise<ProviderMailbox> {
    return jsonRequest<{
      id: string;
      mail?: string;
      userPrincipalName: string;
      displayName?: string;
    }>(
      "https://graph.microsoft.com/v1.0/me?$select=id,mail,userPrincipalName,displayName",
      { headers: { authorization: `Bearer ${tokens.accessToken}` } },
      "Microsoft mailbox identity",
    ).then((x) => ({ accountId: x.id, email: x.mail || x.userPrincipalName, name: x.displayName }));
  }

  async contacts(tokens: ProviderTokens, query: string): Promise<ProviderContact[]> {
    const safe = query.replace(/'/g, "''");
    const url = `https://graph.microsoft.com/v1.0/me/contacts?$top=10&$select=id,displayName,emailAddresses&$filter=startswith(displayName,'${encodeURIComponent(safe)}')`;
    const data = await jsonRequest<{
      value: Array<{
        id: string;
        displayName?: string;
        emailAddresses?: Array<{ address?: string }>;
      }>;
    }>(url, { headers: { authorization: `Bearer ${tokens.accessToken}` } }, "Microsoft contacts");
    return data.value.flatMap((x) =>
      x.emailAddresses?.[0]?.address
        ? [{ providerId: x.id, email: x.emailAddresses[0].address, name: x.displayName }]
        : [],
    );
  }

  async send(tokens: ProviderTokens, input: EmailDraftInput): Promise<ProviderSendResult> {
    const recipients = (values: Array<{ email: string; name?: string }> = []) =>
      values.map((x) => ({ emailAddress: { address: x.email, name: x.name } }));
    const message = {
      subject: input.subject,
      body: {
        contentType: input.bodyHtml ? "HTML" : "Text",
        content: input.bodyHtml || input.bodyText,
      },
      toRecipients: recipients(input.to),
      ccRecipients: recipients(input.cc),
      bccRecipients: recipients(input.bcc),
    };
    const draft = await jsonRequest<{ id: string; conversationId?: string }>(
      "https://graph.microsoft.com/v1.0/me/messages",
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${tokens.accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(message),
      },
      "Microsoft draft create",
    );
    await jsonRequest<Record<string, never>>(
      `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(draft.id)}/send`,
      { method: "POST", headers: { authorization: `Bearer ${tokens.accessToken}` } },
      "Microsoft send",
    );
    return { messageId: draft.id, threadId: draft.conversationId };
  }
}

const providers: Record<EmailProviderId, UserEmailProvider> = {
  google: new GoogleEmailProvider(),
  microsoft: new MicrosoftEmailProvider(),
};
export function getEmailProvider(id: EmailProviderId): UserEmailProvider {
  return providers[id];
}
export function emailOAuthRedirectUri(id: EmailProviderId): string {
  return `${emailBaseUrl()}/api/email/oauth/${id}/callback`;
}
