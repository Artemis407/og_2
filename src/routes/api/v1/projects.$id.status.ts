import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/projects/$id/status")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { projectService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({ status: z.string() }).safeParse(body);
        if (!parsed.success) return apiError("status required");
        return Response.json({
          data: await projectService.changeStatus(params.id, parsed.data.status as never, actor),
        });
      },
    },
  },
});
