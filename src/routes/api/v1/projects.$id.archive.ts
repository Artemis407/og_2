import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/projects/$id/archive")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole } =
          await import("@/lib/api-helpers.server");
        const { projectService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["admin"]); if (forbidden) return forbidden;
        return Response.json({ data: await projectService.archive(params.id, actor) });
      },
    },
  },
});
