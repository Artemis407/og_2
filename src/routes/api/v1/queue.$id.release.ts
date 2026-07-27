import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/queue/$id/release")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { designerQueueService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "admin"]); if (forbidden) return forbidden;
        try {
          return Response.json({ data: await designerQueueService.release(params.id, actor) });
        } catch (err) {
          return apiError((err as Error).message, "release_failed", 409);
        }
      },
    },
  },
});
