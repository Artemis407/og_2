import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/internal/context")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { authorizeMediaGateway } = await import(
          "@/server/artemis-ai/internal-auth.server"
        );
        if (!authorizeMediaGateway(request)) return new Response("Unauthorized", { status: 401 });
        try {
          const { getMediaCallContext } = await import(
            "@/server/artemis-ai/internal-context.server"
          );
          return Response.json(await getMediaCallContext(), {
            headers: { "cache-control": "no-store" },
          });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Context unavailable" },
            { status: 503 },
          );
        }
      },
    },
  },
});
