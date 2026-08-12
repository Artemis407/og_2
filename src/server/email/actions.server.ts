import type { EmailAction, EmailSurface } from "@/services/email/contracts";
import {
  generateEmailDraft,
  resolveEmailRecipient,
  saveEmailDraft,
  sendConfirmedEmail,
} from "./service.server";

/** Structured Artemis action boundary. Voice/agent layers call this executor; no brittle phrase matching. */
export async function executeEmailAction(surface: EmailSurface, action: EmailAction) {
  switch (action.type) {
    case "open_email_composer":
      return {
        type: action.type,
        href: surface === "agent" ? "/email" : "/admin/email",
        crmContext: action.crmContext,
      };
    case "resolve_email_recipient":
      return resolveEmailRecipient(surface, action.query, action.crmContext);
    case "draft_customer_email": {
      const generated = await generateEmailDraft(surface, {
        instruction: action.instruction,
        recipient: action.recipient,
        crmContext: action.crmContext,
        tone: "professional",
      });
      return saveEmailDraft(
        surface,
        {
          to: [action.recipient],
          subject: generated.subject,
          bodyText: generated.bodyText,
          crmContext: action.crmContext,
        },
        true,
      );
    }
    case "send_email":
      return sendConfirmedEmail(surface, action.draftId, action.confirmationToken);
    case "reply_email":
      throw new Error("Reply requires a synchronized provider thread and is not enabled yet");
  }
}
