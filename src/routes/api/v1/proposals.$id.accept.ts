import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/proposals/$id/accept")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { proposalService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        return Response.json({ data: await proposalService.accept(params.id, actor) });
      },
    },
  },
});
