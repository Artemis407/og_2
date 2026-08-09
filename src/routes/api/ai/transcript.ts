import { createFileRoute } from "@tanstack/react-router";
import type { TranscriptUtterance } from "@/lib/artemis-ai/types";

export const Route = createFileRoute("/api/ai/transcript")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { upsertCallSession } = await import(
            "@/server/artemis-ai/session-store.server"
          );
          const { ingestTranscriptEvent } = await import(
            "@/server/artemis-ai/transcript-ingest.server"
          );
          const context = await requireAiCallContext();
          upsertCallSession(context.callSession);
          const utterance = (await request.json()) as TranscriptUtterance;
          if (
            utterance.callSessionId !== context.callSession.callSessionId ||
            !utterance.utteranceId ||
            !utterance.text
          )
            return Response.json({ error: "Invalid transcript correlation" }, { status: 400 });
          await ingestTranscriptEvent(utterance);
          return Response.json({ ok: true });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Transcript rejected" },
            { status: 403 },
          );
        }
      },
    },
  },
});
