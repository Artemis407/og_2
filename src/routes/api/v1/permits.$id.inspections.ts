import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/permits/$id/inspections")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { permitInspectionService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({
          inspection_type: z.string().min(1),
          sequence: z.number().int().optional(),
          required: z.boolean().optional(),
          scheduled_date: z.string().optional(),
          inspection_number: z.string().optional(),
        }).safeParse(body);
        if (!parsed.success) return apiError("Invalid inspection payload");
        return Response.json({
          data: await permitInspectionService.add(params.id, parsed.data, actor),
        }, { status: 201 });
      },
    },
  },
});
