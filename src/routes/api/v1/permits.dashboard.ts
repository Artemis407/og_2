import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/permits/dashboard")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { permitDashboardService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        return Response.json({
          data: {
            counts: await permitDashboardService.bucketCounts(),
            action_queue: await permitDashboardService.actionQueue(25),
          },
        });
      },
    },
  },
});
