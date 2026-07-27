import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/queue")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { resolveActorFromRequest, requireActor, requireRole } =
          await import("@/lib/api-helpers.server");
        const { designerQueueService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        return Response.json({ data: await designerQueueService.list() });
      },
    },
  },
});
