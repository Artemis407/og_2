import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/health")({
  server: {
    handlers: {
      GET: async () => {
        const { getArtemisAiHealth } = await import("@/server/artemis-ai/config.server");
        return Response.json(getArtemisAiHealth(), { headers: { "cache-control": "no-store" } });
      },
    },
  },
});
