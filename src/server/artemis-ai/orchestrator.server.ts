import { randomUUID } from "node:crypto";
import { createAiEvent, publishAiEvent } from "./event-bus.server";
import { getCallRuntime } from "./session-store.server";
import { generateLiveIntelligence } from "./openai.server";
import { getArtemisAiHealth } from "./config.server";
import { extractKnowledgeResponseText, retrieveApprovedKnowledge } from "./knowledge.server";

const root = globalThis as typeof globalThis & { __artemisAiLastAnalysis?: Map<string, number> };
const lastAnalysis = (root.__artemisAiLastAnalysis ??= new Map<string, number>());

export async function orchestrateFinalUtterance(callSessionId: string): Promise<void> {
  const runtime = getCallRuntime(callSessionId);
  const health = getArtemisAiHealth();
  if (!runtime || health.mode !== "ready") return;
  const policy = runtime.session.policy;
  if (!policy.whisperCoaching && !policy.objectionDna && !policy.momentumMeter) return;
  const now = Date.now();
  if (now - (lastAnalysis.get(callSessionId) ?? 0) < 2_000) return;
  lastAnalysis.set(callSessionId, now);
  try {
    const analysisStartedAt = Date.now();
    const latestCustomer = [...runtime.utterances].reverse().find((item) => item.final && item.speaker === "CUSTOMER");
    const finalizedAt = latestCustomer?.confidenceOrMetadata?.finalizedAt;
    const transcriptLatencyMs = latestCustomer?.endedAt && typeof finalizedAt === "string"
      ? Math.max(0, Date.parse(finalizedAt) - Date.parse(latestCustomer.endedAt))
      : null;
    const result = await generateLiveIntelligence(runtime.utterances, {
      callSessionId,
      agentId: runtime.session.agentId,
      campaignId: runtime.session.campaignId,
    });
    const objectionDetectedAt = Date.now();
    let knowledgeRetrievalMs: number | null = null;
    let approvedResponse: string | null = null;
    const organizationId = process.env["ARTEMIS_ORGANIZATION_ID"]?.trim();
    const vectorStoreId = process.env["ARTEMIS_KNOWLEDGE_VECTOR_STORE_ID"]?.trim();
    if ((result.objection || result.guidance.appointmentReady) && organizationId && vectorStoreId) {
      const retrievalStartedAt = Date.now();
      const retrievalNeed = result.objection
        ? `the best concise approved ${result.objection.category} rebuttal for this customer statement: ${latestCustomer?.text ?? result.objection.evidence}`
        : `the best concise approved appointment-setting transition supported by these buying signals: ${result.guidance.buyingSignals.join("; ")}`;
      const retrieved = await retrieveApprovedKnowledge({
        vectorStoreId,
        organizationId,
        query: `Retrieve ${retrievalNeed}. Return only representative-ready wording and its source attribution.`,
        scopes: [
          { scope: "ORGANIZATION" },
          { scope: "CAMPAIGN", key: runtime.session.campaignId },
        ],
        usageContext: {
          callSessionId,
          agentId: runtime.session.agentId,
          campaignId: runtime.session.campaignId,
        },
      });
      knowledgeRetrievalMs = Date.now() - retrievalStartedAt;
      approvedResponse = extractKnowledgeResponseText(retrieved);
    }
    const guidance = {
      ...result.guidance,
      suggestedResponse: result.objection ? approvedResponse : null,
      appointmentPrompt: !result.objection && result.guidance.appointmentReady ? approvedResponse : null,
      voiceCue: result.objection
        ? approvedResponse ? "Read the script." : null
        : result.guidance.appointmentReady && approvedResponse
          ? "Set the appointment."
          : result.guidance.voiceCue,
    };
    const latency = {
      transcriptLatencyMs,
      objectionDetectionMs: objectionDetectedAt - analysisStartedAt,
      knowledgeRetrievalMs,
      totalCoachingLatencyMs: latestCustomer?.endedAt
        ? Math.max(0, Date.now() - Date.parse(latestCustomer.endedAt))
        : Date.now() - analysisStartedAt,
    };
    if (policy.whisperCoaching)
      await publishAiEvent(
        createAiEvent(callSessionId, "coaching", "OPENAI", {
          coaching: {
            coachingId: randomUUID(),
            callSessionId,
            text: result.coaching ?? guidance.nextBestAction,
            evidenceUtteranceIds: result.evidenceUtteranceIds,
            createdAt: new Date().toISOString(),
            dismissed: false,
            guidance,
            latency,
          },
        }),
        true,
      );
    if (policy.objectionDna && result.objection)
      await publishAiEvent(
        createAiEvent(callSessionId, "objection", "OPENAI", { objection: result.objection }),
        true,
      );
    if (policy.momentumMeter && result.momentum)
      await publishAiEvent(
        createAiEvent(callSessionId, "momentum", "OPENAI", {
          momentum: {
            ...result.momentum,
            score: Math.max(0, Math.min(100, Math.round(result.momentum.score))),
            timestamp: new Date().toISOString(),
          },
        }),
        true,
      );
    for (const fact of result.facts)
      await publishAiEvent(
        createAiEvent(callSessionId, "fact", "OPENAI", {
          fact,
          requiresConfirmation: fact.classification !== "CONFIRMED",
        }),
        true,
      );
  } catch (error) {
    await publishAiEvent(
      createAiEvent(callSessionId, "error", "ARTEMIS", {
        stage: "live-intelligence",
        message: error instanceof Error ? error.message : "Analysis failed",
      }),
      false,
    );
  }
}
