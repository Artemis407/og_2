import type { TranscriptUtterance } from "@/lib/artemis-ai/types";
import { createAiEvent, publishAiEvent } from "./event-bus.server";
import { ingestUtterance } from "./session-store.server";
import { getCallRuntime } from "./session-store.server";

export async function ingestTranscriptEvent(utterance: TranscriptUtterance) {
  ingestUtterance(utterance);
  const session = getCallRuntime(utterance.callSessionId)?.session;
  await publishAiEvent(
    createAiEvent(
      utterance.callSessionId,
      utterance.final ? "transcript.final" : "transcript.partial",
      "MEDIA_GATEWAY",
      {
        utterance,
        speakerIdentity:
          utterance.speaker === "AGENT"
            ? {
                salesRepId: session?.agentId ?? null,
                salesRepDisplayName: session?.salesRepDisplayName ?? null,
                campaignId: session?.campaignId ?? null,
                leadId: session?.vicidialLeadId ?? null,
                callSessionId: utterance.callSessionId,
              }
            : { role: utterance.speaker },
      },
    ),
    utterance.final,
  );
  if (utterance.final && utterance.speaker === "CUSTOMER") {
    const { orchestrateFinalUtterance } = await import("./orchestrator.server");
    void orchestrateFinalUtterance(utterance.callSessionId);
  }
}
