import { randomUUID } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/voice/usage")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { readArtemisAiConfig } = await import("@/server/artemis-ai/config.server");
          const { recordUsage } = await import("@/server/artemis-ai/usage.server");
          const context = await requireAiCallContext();
          const body = (await request.json()) as {
            inputTokens?: number;
            outputTokens?: number;
            durationMs?: number;
          };
          const bounded = (value: unknown) => Math.max(0, Math.min(100_000_000, Number(value) || 0));
          await recordUsage({
            usageEventId: randomUUID(),
            callSessionId: context.callSession.callSessionId,
            timestamp: new Date().toISOString(),
            agentId: context.callSession.agentId,
            campaignId: context.callSession.campaignId,
            feature: "voice",
            model: readArtemisAiConfig().voiceModel,
            requestCount: 1,
            inputTokens: bounded(body.inputTokens),
            outputTokens: bounded(body.outputTokens),
            audioSeconds: 0,
            durationMs: bounded(body.durationMs),
          });
          return new Response(null, { status: 204 });
        } catch {
          return Response.json({ error: "Voice usage unavailable" }, { status: 401 });
        }
      },
    },
  },
});
