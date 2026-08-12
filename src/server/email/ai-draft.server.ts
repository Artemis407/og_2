import { requireEmailOwner } from "./identity.server";
import { readArtemisAiConfig } from "@/server/artemis-ai/config.server";
import type { EmailCRMContext, EmailSurface } from "@/services/email/contracts";

export async function generateEmailDraftWithAi(input: {
  surface: EmailSurface;
  instruction: string;
  recipient: { email: string; name?: string };
  crmContext?: EmailCRMContext;
  tone: string;
}) {
  await requireEmailOwner(input.surface);
  const config = readArtemisAiConfig();
  if (!config.aiEnabled || !config.apiKey) throw new Error("Artemis AI drafting is unavailable");
  const context = input.crmContext ?? {};
  const minimalContext = {
    name: context.name,
    company: context.company,
    leadSource: context.leadSource,
    pipelineStage: context.pipelineStage,
    recentActivity: context.recentActivity?.slice(-5),
    notes: context.notes?.slice(-5),
  };
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    signal: AbortSignal.timeout(25_000),
    headers: { authorization: `Bearer ${config.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: config.model,
      instructions:
        "Draft a concise sales email. Use only supplied facts; never invent details. Return JSON with subject and bodyText. Do not send anything.",
      input: JSON.stringify({
        instruction: input.instruction,
        tone: input.tone,
        recipientName: input.recipient.name,
        context: minimalContext,
      }),
      text: {
        format: {
          type: "json_schema",
          name: "email_draft",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: { subject: { type: "string" }, bodyText: { type: "string" } },
            required: ["subject", "bodyText"],
          },
        },
      },
    }),
  });
  if (!response.ok) throw new Error(`Artemis email drafting failed (${response.status})`);
  const result = (await response.json()) as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };
  const text =
    result.output_text ??
    result.output
      ?.flatMap((item) => item.content ?? [])
      .map((item) => item.text ?? "")
      .join("") ??
    "";
  const draft = JSON.parse(text) as { subject: string; bodyText: string };
  return {
    subject: draft.subject.slice(0, 998),
    bodyText: draft.bodyText.slice(0, 500_000),
    recipient: input.recipient,
  };
}
