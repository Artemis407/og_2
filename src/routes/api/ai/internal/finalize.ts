import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/internal/finalize")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authorizeMediaGateway } = await import(
          "@/server/artemis-ai/internal-auth.server"
        );
        if (!authorizeMediaGateway(request))
          return Response.json({ error: "Forbidden" }, { status: 403 });
        const body = (await request.json()) as { callSessionId?: string; reason?: string };
        if (!body.callSessionId)
          return Response.json({ error: "Missing callSessionId" }, { status: 400 });
        const { finalizeCallIntelligence } = await import(
          "@/server/artemis-ai/finalize.server"
        );
        const result = await finalizeCallIntelligence(body.callSessionId, body.reason ?? "ended");
        return Response.json(result, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
