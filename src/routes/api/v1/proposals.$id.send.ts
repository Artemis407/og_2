import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/proposals/$id/send")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole } =
          await import("@/lib/api-helpers.server");
        const { proposalService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["sales", "admin"]); if (forbidden) return forbidden;
        return Response.json({ data: await proposalService.send(params.id, actor) });
      },
    },
  },
});
