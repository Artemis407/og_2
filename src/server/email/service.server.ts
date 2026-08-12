import { randomBytes, randomUUID } from "node:crypto";
import { crmService } from "@/services/crm/mock-crm";
import type {
  EmailAddress,
  EmailCRMContext,
  EmailDraftInput,
  EmailProviderId,
  EmailSurface,
  RecipientResolution,
} from "@/services/email/contracts";
import { ProviderSendError } from "@/services/email/contracts";
import { emailSecretHash } from "./crypto.server";
import { emailProviderAvailability } from "./config.server";
import { requireEmailOwner } from "./identity.server";
import { getEmailProvider } from "./providers.server";
import {
  createDraft,
  claimDraftForSend,
  discardDraft,
  disconnectConnection,
  getConnectionRecord,
  getDraftRecord,
  listActivities,
  listEmailActivitiesForCrm,
  listConnections,
  listDrafts,
  logEmailActivity,
  patchDraft,
  tokensFromConnection,
  updateTokens,
  updateConnectionStatus,
  updateDraft,
} from "./repository.server";

const sendWindows = new Map<string, number[]>();
function enforceSendRate(ownerKey: string) {
  const now = Date.now();
  const recent = (sendWindows.get(ownerKey) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 10) throw new Error("Email send rate exceeded. Try again shortly.");
  recent.push(now);
  sendWindows.set(ownerKey, recent);
}

function cleanAddress(input: EmailAddress): EmailAddress {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error(`Invalid email recipient: ${email || "empty"}`);
  return { email, name: input.name?.trim().slice(0, 200) || undefined };
}

async function usableConnection(ownerKey: string, id?: string) {
  const row = await getConnectionRecord(ownerKey, id);
  if (!row) throw new Error("Connect an email account before sending");
  const provider = getEmailProvider(row.provider as EmailProviderId);
  let tokens = tokensFromConnection(row);
  if (tokens.expiresAt && new Date(tokens.expiresAt).getTime() < Date.now() + 60_000) {
    try {
      tokens = await provider.refresh(tokens);
      await updateTokens(row.id, ownerKey, tokens);
    } catch {
      const message = `${row.provider === "google" ? "Google" : "Microsoft"} authorization expired. Reconnect the mailbox.`;
      await updateConnectionStatus(row.id, ownerKey, "expired", message);
      throw new Error(message);
    }
  }
  return { row, provider, tokens };
}

async function authoritativeCrmContext(ids?: EmailCRMContext): Promise<EmailCRMContext | null> {
  if (!ids?.leadId) return null;
  const { getLeadById } = await import("@/server/vicidial/lead-context.server");
  const lead = await getLeadById(ids.leadId);
  if (!lead) throw new Error("CRM lead was not found");
  return {
    leadId: lead.leadId,
    name: lead.displayName,
    email: lead.email ?? undefined,
    phone: lead.phoneNumber ?? undefined,
    address: lead.normalizedAddress ?? undefined,
    leadSource: lead.sourceId ?? lead.vendorLeadCode ?? undefined,
    pipelineStage: lead.status ?? undefined,
    notes: lead.comments ? [lead.comments] : [],
  };
}

export async function getEmailWorkspace(surface: EmailSurface, entityIds?: EmailCRMContext) {
  const owner = await requireEmailOwner(surface);
  const active = await getConnectionRecord(owner.key);
  if (active) await usableConnection(owner.key, active.id).catch(() => undefined);
  const [connections, drafts, activities] = await Promise.all([
    listConnections(owner.key),
    listDrafts(owner.key),
    listActivities(owner.key),
  ]);
  let crmContext = await authoritativeCrmContext(entityIds);
  return {
    owner: { displayName: owner.displayName },
    availability: emailProviderAvailability(),
    connections,
    drafts,
    crmContext,
    activities: activities.map((a) => ({
      id: a.id,
      provider: a.provider,
      mailboxEmail: a.mailbox_email,
      recipients: a.recipients,
      subject: a.subject,
      sendResult: a.send_result,
      occurredAt: a.occurred_at,
      leadId: a.lead_id,
    })),
  };
}

export async function disconnectEmail(surface: EmailSurface, id: string) {
  const owner = await requireEmailOwner(surface);
  const row = await getConnectionRecord(owner.key, id);
  if (!row) throw new Error("Mailbox connection not found");
  let remoteRevoked = false;
  try {
    await getEmailProvider(row.provider).revoke(tokensFromConnection(row));
    remoteRevoked = true;
  } catch {
    console.warn(
      `[Email] ${row.provider} authorization revocation could not be confirmed for connection ${row.id}`,
    );
  }
  await disconnectConnection(id, owner.key);
  return {
    localDisconnected: true as const,
    remoteRevoked,
    message: remoteRevoked
      ? "Local connection disconnected. Google authorization revoked."
      : "Local connection disconnected. Google authorization revocation could not be confirmed.",
  };
}

export async function saveEmailDraft(
  surface: EmailSurface,
  input: EmailDraftInput,
  requireConfirmation = false,
  draftId?: string,
) {
  const owner = await requireEmailOwner(surface);
  const authoritativeContext = await authoritativeCrmContext(input.crmContext);
  const normalized = {
    ...input,
    to: input.to.map(cleanAddress),
    cc: input.cc?.map(cleanAddress),
    bcc: input.bcc?.map(cleanAddress),
    subject: input.subject.trim().slice(0, 998),
    bodyText: input.bodyText.slice(0, 500_000),
    bodyHtml: input.bodyHtml?.slice(0, 1_000_000),
    crmContext: authoritativeContext ?? {},
  };
  if (!normalized.to.length) throw new Error("At least one recipient is required");
  if (!normalized.subject) throw new Error("Subject is required");
  const confirmationToken = requireConfirmation ? randomBytes(24).toString("base64url") : undefined;
  const confirmationHash = confirmationToken ? emailSecretHash(confirmationToken) : undefined;
  const saved = draftId
    ? await updateDraft(owner.key, draftId, normalized, confirmationHash)
    : await createDraft(owner.key, normalized, confirmationHash);
  return { ...saved, confirmationToken };
}

export async function discardEmailDraft(surface: EmailSurface, draftId: string): Promise<void> {
  const owner = await requireEmailOwner(surface);
  await discardDraft(owner.key, draftId);
}

export async function generateEmailDraft(
  surface: EmailSurface,
  input: {
    instruction: string;
    recipient: EmailAddress;
    crmContext?: EmailCRMContext;
    tone: string;
  },
) {
  const context = await authoritativeCrmContext(input.crmContext);
  const { generateEmailDraftWithAi } = await import("./ai-draft.server");
  return generateEmailDraftWithAi({ ...input, surface, crmContext: context ?? undefined });
}

export async function sendConfirmedEmail(
  surface: EmailSurface,
  draftId: string,
  confirmationToken: string,
) {
  const owner = await requireEmailOwner(surface);
  enforceSendRate(owner.key);
  const sendAttemptId = randomUUID();
  const row = await claimDraftForSend(
    owner.key,
    draftId,
    emailSecretHash(confirmationToken),
    sendAttemptId,
  );
  if (!row) throw new Error("Email was already sent, is sending, or confirmation expired");
  let attemptedConnection: Awaited<ReturnType<typeof usableConnection>> | null = null;
  let result: { messageId: string; threadId?: string };
  try {
    const connection = await usableConnection(owner.key, row.connection_id ?? undefined);
    attemptedConnection = connection;
    const input: EmailDraftInput = {
      connectionId: connection.row.id,
      to: row.to_recipients,
      cc: row.cc_recipients,
      bcc: row.bcc_recipients,
      subject: row.subject,
      bodyText: row.body_text,
      bodyHtml: row.body_html ?? undefined,
      attachments: row.attachment_metadata,
      crmContext: row.crm_context,
      sendAttemptId,
    };
    result = await connection.provider.send(connection.tokens, input);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Provider rejected the email";
    const unknown = error instanceof ProviderSendError && error.outcome === "unknown";
    await patchDraft(owner.key, draftId, {
      status: unknown ? "send_unknown" : "failed",
      failure_reason: message,
    });
    if (unknown)
      await logEmailActivity({
        owner_key: owner.key,
        organization_id: owner.organizationId,
        connection_id: row.connection_id,
        draft_id: draftId,
        direction: "outbound",
        provider: attemptedConnection?.row.provider ?? "google",
        mailbox_email: attemptedConnection?.row.mailbox_email ?? "unknown",
        recipients: row.to_recipients,
        subject: row.subject,
        lead_id: row.crm_context?.leadId ?? null,
        contact_id: row.crm_context?.contactId ?? null,
        customer_id: row.crm_context?.customerId ?? null,
        opportunity_id: row.crm_context?.opportunityId ?? null,
        send_result: "send_unknown",
        send_attempt_id: sendAttemptId,
        metadata: { source: "artemis", senderDisplayName: owner.displayName },
      });
    throw new Error(message);
  }
  const sentAt = new Date().toISOString();
  await patchDraft(owner.key, draftId, {
    status: "sent",
    sent_at: sentAt,
    provider_message_id: result.messageId,
    provider_thread_id: result.threadId ?? null,
    confirmation_nonce_hash: null,
    confirmation_expires_at: null,
  });
  await logEmailActivity({
    owner_key: owner.key,
    organization_id: owner.organizationId,
    connection_id: attemptedConnection!.row.id,
    draft_id: draftId,
    direction: "outbound",
    provider: attemptedConnection!.row.provider,
    mailbox_email: attemptedConnection!.row.mailbox_email,
    recipients: row.to_recipients,
    subject: row.subject,
    provider_message_id: result.messageId,
    provider_thread_id: result.threadId ?? null,
    lead_id: row.crm_context?.leadId ?? null,
    contact_id: row.crm_context?.contactId ?? null,
    customer_id: row.crm_context?.customerId ?? null,
    opportunity_id: row.crm_context?.opportunityId ?? null,
    send_result: "sent",
    send_attempt_id: sendAttemptId,
    metadata: {
      source: "artemis",
      confirmationRequired: true,
      senderDisplayName: owner.displayName,
    },
  });
  return { ok: true as const, messageId: result.messageId, threadId: result.threadId, sentAt };
}

export async function getCrmEmailTimeline(surface: EmailSurface, association: EmailCRMContext) {
  const owner = await requireEmailOwner(surface);
  const rows = await listEmailActivitiesForCrm(owner.key, association);
  return rows.map((row) => ({
    id: row.id,
    sender: row.metadata?.senderDisplayName ?? owner.displayName,
    recipients: row.recipients ?? [],
    subject: row.subject,
    timestamp: row.occurred_at,
    provider: row.provider,
    sendStatus: row.send_result,
    providerMessageId: row.provider_message_id ?? null,
    leadId: row.lead_id ?? null,
    contactId: row.contact_id ?? null,
    customerId: row.customer_id ?? null,
    opportunityId: row.opportunity_id ?? null,
  }));
}

export function isValidSendConfirmation(
  row: {
    status?: string;
    confirmation_nonce_hash?: string | null;
    confirmation_expires_at?: string | null;
  },
  token: string,
  now = Date.now(),
): boolean {
  return (
    row.status === "awaiting_confirmation" &&
    Boolean(row.confirmation_nonce_hash) &&
    row.confirmation_nonce_hash === emailSecretHash(token) &&
    Boolean(row.confirmation_expires_at) &&
    new Date(row.confirmation_expires_at!).getTime() >= now
  );
}

export function resolveRecipientCandidates(
  value: string,
  context: EmailCRMContext | undefined,
  crmMatches: Array<EmailAddress & { source: "crm" }>,
  providerMatches: Array<EmailAddress & { source: "provider" }>,
): RecipientResolution | null {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return { status: "resolved", recipient: cleanAddress({ email: value }), source: "manual" };
  if (
    context?.email &&
    (!value ||
      value.toLowerCase() === "her" ||
      value.toLowerCase() === "him" ||
      value.toLowerCase() === "this customer" ||
      context.name?.toLowerCase().includes(value.toLowerCase()))
  )
    return {
      status: "resolved",
      recipient: cleanAddress({ email: context.email, name: context.name }),
      source: "context",
    };
  const matches = [...crmMatches, ...providerMatches].filter(
    (item, index, all) =>
      all.findIndex((x) => x.email.toLowerCase() === item.email.toLowerCase()) === index,
  );
  if (matches.length === 1)
    return {
      status: "resolved",
      recipient: { email: matches[0].email, name: matches[0].name },
      source: matches[0].source,
    };
  if (matches.length > 1) return { status: "ambiguous", matches };
  return null;
}

export async function resolveEmailRecipient(
  surface: EmailSurface,
  query: string,
  context?: EmailCRMContext,
): Promise<RecipientResolution> {
  const authoritative = await authoritativeCrmContext(context);
  const value = query.trim();
  const immediate = resolveRecipientCandidates(value, authoritative ?? undefined, [], []);
  if (immediate) return immediate;
  const owner = await requireEmailOwner(surface);
  const contacts = await crmService.listContacts();
  const crmMatches = contacts
    .filter(
      (item) =>
        item.name.toLowerCase().includes(value.toLowerCase()) ||
        item.email.toLowerCase() === value.toLowerCase(),
    )
    .map((item) => ({ email: item.email, name: item.name, source: "crm" as const }));
  let providerMatches: Array<EmailAddress & { source: "provider" }> = [];
  const connection = await getConnectionRecord(owner.key);
  if (connection && value.length >= 2) {
    try {
      const usable = await usableConnection(owner.key, connection.id);
      providerMatches = (await usable.provider.contacts(usable.tokens, value)).map((item) => ({
        email: item.email,
        name: item.name,
        source: "provider" as const,
      }));
    } catch {
      /* Contact lookup failure must not destroy a draft. */
    }
  }
  const resolved = resolveRecipientCandidates(
    value,
    authoritative ?? undefined,
    crmMatches,
    providerMatches,
  );
  if (resolved) return resolved;
  return { status: "not_found", message: `No email contact matched “${value}”.` };
}
