import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/session")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { upsertCallSession } = await import("@/server/artemis-ai/session-store.server");
          const context = await requireAiCallContext();
          const runtime = upsertCallSession(context.callSession);
          return Response.json(
            { session: runtime.session },
            { headers: { "cache-control": "no-store, private" } },
          );
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "AI session unavailable" },
            { status: 401 },
          );
        }
      },
      PATCH: async ({ request }) => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { upsertCallSession, updateCallPolicy } =
            await import("@/server/artemis-ai/session-store.server");
          const context = await requireAiCallContext();
          upsertCallSession(context.callSession);
          const body = (await request.json()) as { feature?: string; enabled?: boolean };
          const allowed = [
            "transcription",
            "whisperCoaching",
            "objectionDna",
            "momentumMeter",
            "recording",
            "aiSummary",
            "replayCoach",
          ] as const;
          if (
            !allowed.includes(body.feature as (typeof allowed)[number]) ||
            typeof body.enabled !== "boolean"
          ) {
            return Response.json({ error: "Invalid AI feature policy" }, { status: 400 });
          }
          const policy = updateCallPolicy(context.callSession.callSessionId, {
            [body.feature!]: body.enabled,
          });
          return Response.json({ policy }, { headers: { "cache-control": "no-store, private" } });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Policy update failed" },
            { status: 401 },
          );
        }
      },
    },
  },
});
