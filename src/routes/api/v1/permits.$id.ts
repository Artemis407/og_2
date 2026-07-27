import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/permits/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { permitService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const permit = await permitService.get(params.id);
        if (!permit) return Response.json({ error: { code: "not_found" } }, { status: 404 });
        return Response.json({ data: permit });
      },
      PATCH: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { permitService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({ patch: z.record(z.string(), z.unknown()) }).safeParse(body);
        if (!parsed.success) return apiError("patch required");
        return Response.json({
          data: await permitService.update(params.id, parsed.data.patch, { actor, source: "manual" }),
        });
      },
    },
  },
});
