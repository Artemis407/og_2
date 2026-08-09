import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/summary")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { getCallRuntime, upsertCallSession } =
            await import("@/server/artemis-ai/session-store.server");
          const { generateCallSummary } = await import("@/server/artemis-ai/openai.server");
          const context = await requireAiCallContext();
          upsertCallSession(context.callSession);
          const runtime = getCallRuntime(context.callSession.callSessionId)!;
          if (!runtime.session.policy.aiSummary)
            return Response.json({ error: "AI summaries are disabled" }, { status: 403 });
          const summary = await generateCallSummary({
            leadContext: { leadId: context.live.leadId, campaignId: context.agent.campaignId },
            utterances: runtime.utterances,
            usageContext: {
              callSessionId: runtime.session.callSessionId,
              agentId: runtime.session.agentId,
              campaignId: runtime.session.campaignId,
            },
          });
          return Response.json({ summary }, { headers: { "cache-control": "no-store, private" } });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Summary failed" },
            { status: 503 },
          );
        }
      },
    },
  },
});
