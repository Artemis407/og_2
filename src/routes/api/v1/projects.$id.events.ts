import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/projects/$id/events")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { eventService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        return Response.json({ data: await eventService.listForProject(params.id) });
      },
    },
  },
});
