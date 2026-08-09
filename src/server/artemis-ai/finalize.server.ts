import { createAiEvent, publishAiEvent } from "./event-bus.server";
import type { TranscriptUtterance } from "@/lib/artemis-ai/types";
import { generateCallSummary } from "./openai.server";
import { getCallRuntime } from "./session-store.server";

const root = globalThis as typeof globalThis & { __artemisAiFinalized?: Set<string> };
const finalized = (root.__artemisAiFinalized ??= new Set());

export async function finalizeCallIntelligence(callSessionId: string, reason: string) {
  if (finalized.has(callSessionId)) return { finalized: true, duplicate: true };
  const runtime = getCallRuntime(callSessionId);
  if (!runtime) return { finalized: false, reason: "unknown-session" };
  const utterances = runtime.utterances.filter((item: TranscriptUtterance) => item.final);
  if (!runtime.session.policy.aiSummary || utterances.length === 0)
    return { finalized: false, reason: "summary-disabled-or-empty" };
  const summary = await generateCallSummary({
    leadContext: {
      leadId: runtime.session.vicidialLeadId,
      campaignId: runtime.session.campaignId,
    },
    utterances,
    usageContext: {
      callSessionId,
      agentId: runtime.session.agentId,
      campaignId: runtime.session.campaignId,
    },
  });
  await publishAiEvent(
    createAiEvent(callSessionId, "summary", "OPENAI", { summary, reason }),
    true,
  );
  finalized.add(callSessionId);
  return { finalized: true, duplicate: false };
}
