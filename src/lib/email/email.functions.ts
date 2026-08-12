import { createServerFn } from "@tanstack/react-start";
import type {
  EmailAction,
  EmailCRMContext,
  EmailDraftInput,
  EmailSurface,
} from "@/services/email/contracts";

const validSurface = (value: unknown): EmailSurface => {
  if (value === "agent" || value === "admin") return value;
  throw new Error("Invalid Artemis email surface");
};

const address = (value: unknown) => {
  const item = (value ?? {}) as { email?: unknown; name?: unknown };
  return {
    email: String(item.email ?? "").slice(0, 320),
    name: item.name ? String(item.name).slice(0, 200) : undefined,
  };
};

const entityIds = (input?: EmailCRMContext): EmailCRMContext => ({
  leadId: input?.leadId ? String(input.leadId).slice(0, 100) : undefined,
  contactId: input?.contactId ? String(input.contactId).slice(0, 100) : undefined,
  customerId: input?.customerId ? String(input.customerId).slice(0, 100) : undefined,
  opportunityId: input?.opportunityId ? String(input.opportunityId).slice(0, 100) : undefined,
});

export const getEmailWorkspace = createServerFn({ method: "GET" })
  .inputValidator((input: { surface: EmailSurface; entityIds?: EmailCRMContext }) => ({
    surface: validSurface(input?.surface),
    entityIds: entityIds(input?.entityIds),
  }))
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.getEmailWorkspace(data.surface, data.entityIds);
  });

export const getCrmEmailTimeline = createServerFn({ method: "GET" })
  .inputValidator((input: { surface: EmailSurface; association: EmailCRMContext }) => ({
    surface: validSurface(input?.surface),
    association: entityIds(input?.association),
  }))
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.getCrmEmailTimeline(data.surface, data.association);
  });

export const disconnectEmailAccount = createServerFn({ method: "POST" })
  .inputValidator((input: { surface: EmailSurface; connectionId: string }) => ({
    surface: validSurface(input?.surface),
    connectionId: String(input?.connectionId ?? "").slice(0, 100),
  }))
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.disconnectEmail(data.surface, data.connectionId);
  });

export const createEmailDraft = createServerFn({ method: "POST" })
  .inputValidator(
    (
      input: EmailDraftInput & {
        surface: EmailSurface;
        draftId?: string;
        requireConfirmation?: boolean;
      },
    ) => ({
      surface: validSurface(input?.surface),
      draftId: input.draftId ? String(input.draftId).slice(0, 100) : undefined,
      connectionId: input.connectionId ? String(input.connectionId).slice(0, 100) : undefined,
      to: Array.isArray(input.to) ? input.to.slice(0, 50).map(address) : [],
      cc: Array.isArray(input.cc) ? input.cc.slice(0, 50).map(address) : [],
      bcc: Array.isArray(input.bcc) ? input.bcc.slice(0, 50).map(address) : [],
      subject: String(input.subject ?? "").slice(0, 998),
      bodyText: String(input.bodyText ?? "").slice(0, 500_000),
      bodyHtml: input.bodyHtml ? String(input.bodyHtml).slice(0, 1_000_000) : undefined,
      attachments: Array.isArray(input.attachments) ? input.attachments.slice(0, 20) : [],
      crmContext: entityIds(input.crmContext),
      requireConfirmation: Boolean(input.requireConfirmation),
    }),
  )
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.saveEmailDraft(data.surface, data, data.requireConfirmation, data.draftId);
  });

export const discardEmailDraft = createServerFn({ method: "POST" })
  .inputValidator((input: { surface: EmailSurface; draftId: string }) => ({
    surface: validSurface(input?.surface),
    draftId: String(input?.draftId ?? "").slice(0, 100),
  }))
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    await service.discardEmailDraft(data.surface, data.draftId);
    return { ok: true as const };
  });

export const confirmAndSendEmail = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { surface: EmailSurface; draftId: string; confirmationToken: string }) => ({
      surface: validSurface(input?.surface),
      draftId: String(input?.draftId ?? "").slice(0, 100),
      confirmationToken: String(input?.confirmationToken ?? "").slice(0, 200),
    }),
  )
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.sendConfirmedEmail(data.surface, data.draftId, data.confirmationToken);
  });

export const resolveEmailRecipient = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { surface: EmailSurface; query: string; crmContext?: EmailCRMContext }) => ({
      surface: validSurface(input?.surface),
      query: String(input?.query ?? "").slice(0, 320),
      crmContext: entityIds(input.crmContext),
    }),
  )
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.resolveEmailRecipient(data.surface, data.query, data.crmContext);
  });

export const generateEmailDraft = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      surface: EmailSurface;
      instruction: string;
      recipient: { email: string; name?: string };
      crmContext?: EmailCRMContext;
      tone?: string;
    }) => ({
      surface: validSurface(input?.surface),
      instruction: String(input?.instruction ?? "").slice(0, 4_000),
      recipient: address(input?.recipient),
      crmContext: entityIds(input.crmContext),
      tone: String(input?.tone ?? "professional").slice(0, 40),
    }),
  )
  .handler(async ({ data }) => {
    const service = await import("@/server/email/service.server");
    return service.generateEmailDraft(data.surface, data);
  });

export const executeArtemisEmailAction = createServerFn({ method: "POST" })
  .inputValidator((input: { surface: EmailSurface; action: EmailAction }) => {
    const surface = validSurface(input?.surface);
    const action = input?.action;
    if (
      !action ||
      ![
        "open_email_composer",
        "resolve_email_recipient",
        "draft_customer_email",
        "send_email",
        "reply_email",
      ].includes(action.type)
    )
      throw new Error("Unsupported Artemis email action");
    return { surface, action };
  })
  .handler(async ({ data }) => {
    const { executeEmailAction } = await import("@/server/email/actions.server");
    return executeEmailAction(data.surface, data.action);
  });
