import { createFileRoute } from "@tanstack/react-router";
import type { TranscriptUtterance } from "@/lib/artemis-ai/types";

export const Route = createFileRoute("/api/ai/internal/transcript")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authorizeMediaGateway } = await import(
          "@/server/artemis-ai/internal-auth.server"
        );
        if (!authorizeMediaGateway(request)) return new Response("Unauthorized", { status: 401 });
        try {
          const utterance = (await request.json()) as TranscriptUtterance;
          const { getMediaCallContext } = await import(
            "@/server/artemis-ai/internal-context.server"
          );
          const current = await getMediaCallContext();
          if (
            !("callSession" in current) ||
            utterance.callSessionId !== current.callSession.callSessionId
          ) {
            return Response.json({ error: "Stale call correlation" }, { status: 409 });
          }
          const { ingestTranscriptEvent } = await import(
            "@/server/artemis-ai/transcript-ingest.server"
          );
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
