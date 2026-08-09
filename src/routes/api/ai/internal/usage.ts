import { createFileRoute } from "@tanstack/react-router";
import type { ArtemisUsageEvent } from "@/lib/artemis-ai/types";

export const Route = createFileRoute("/api/ai/internal/usage")({
  server: { handlers: { POST: async ({ request }) => {
    const { authorizeMediaGateway } = await import("@/server/artemis-ai/internal-auth.server");
    if (!authorizeMediaGateway(request)) return new Response("Unauthorized", { status: 401 });
    try {
      const event = await request.json() as ArtemisUsageEvent;
      if (!event.callSessionId || !event.agentId || !event.campaignId || !event.feature || !event.model) return Response.json({ error: "Invalid usage event" }, { status: 400 });
      const { recordUsage } = await import("@/server/artemis-ai/usage.server");
      await recordUsage(event);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Usage rejected" }, { status: 400 });
    }
  } } },
});
