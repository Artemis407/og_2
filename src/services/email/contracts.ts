export type EmailProviderId = "google" | "microsoft";
export type EmailSurface = "agent" | "admin";
export type EmailAddress = { email: string; name?: string };

export type EmailCRMContext = {
  leadId?: string;
  contactId?: string;
  customerId?: string;
  opportunityId?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  leadSource?: string;
  pipelineStage?: string;
  recentActivity?: string[];
  notes?: string[];
};

export type EmailConnection = {
  id: string;
  provider: EmailProviderId;
  mailboxEmail: string;
  mailboxName: string | null;
  status: "connected" | "expired" | "error" | "disconnected";
  scopes: string[];
  lastSyncAt: string | null;
  lastError: string | null;
};

export type EmailDraftInput = {
  /** Stable per-attempt identifier used for provider reconciliation and Message-ID. */
  sendAttemptId?: string;
  connectionId?: string;
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  attachments?: Array<{ name: string; contentType: string; size: number; storageKey: string }>;
  crmContext?: EmailCRMContext;
};

export type EmailDraft = EmailDraftInput & {
  id: string;
  status:
    | "draft"
    | "awaiting_confirmation"
    | "sending"
    | "sent"
    | "send_unknown"
    | "failed"
    | "discarded";
  confirmationToken?: string;
  providerMessageId?: string | null;
  providerThreadId?: string | null;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProviderTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  scope: string[];
  tokenType?: string;
};

export type ProviderMailbox = { accountId: string; email: string; name?: string };
export type ProviderContact = EmailAddress & { providerId: string };
export type ProviderSendResult = { messageId: string; threadId?: string };

export class ProviderSendError extends Error {
  constructor(
    message: string,
    readonly outcome: "rejected" | "unknown",
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ProviderSendError";
  }
}

export interface UserEmailProvider {
  readonly id: EmailProviderId;
  authorizationUrl(input: { state: string; codeChallenge: string; redirectUri: string }): string;
  exchangeCode(input: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<ProviderTokens>;
  refresh(tokens: ProviderTokens): Promise<ProviderTokens>;
  revoke(tokens: ProviderTokens): Promise<void>;
  mailbox(tokens: ProviderTokens): Promise<ProviderMailbox>;
  contacts(tokens: ProviderTokens, query: string): Promise<ProviderContact[]>;
  send(tokens: ProviderTokens, input: EmailDraftInput): Promise<ProviderSendResult>;
}

export type RecipientResolution =
  | {
      status: "resolved";
      recipient: EmailAddress;
      source: "context" | "crm" | "provider" | "manual";
    }
  | { status: "ambiguous"; matches: Array<EmailAddress & { source: "crm" | "provider" }> }
  | { status: "not_found"; message: string };

export type EmailAction =
  | { type: "open_email_composer"; crmContext?: EmailCRMContext }
  | { type: "resolve_email_recipient"; query: string; crmContext?: EmailCRMContext }
  | {
      type: "draft_customer_email";
      instruction: string;
      recipient: EmailAddress;
      crmContext?: EmailCRMContext;
    }
  | { type: "send_email"; draftId: string; confirmationToken: string }
  | { type: "reply_email"; threadId: string; instruction: string };
