import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/permits/$id/stage")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { permitService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({ stage: z.string(), source: z.string().optional() }).safeParse(body);
        if (!parsed.success) return apiError("stage required");
        return Response.json({
          data: await permitService.updateStage(
            params.id, parsed.data.stage as never,
            { actor, source: (parsed.data.source ?? "manual") as never },
          ),
        });
      },
    },
  },
});
