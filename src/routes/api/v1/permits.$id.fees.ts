import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/permits/$id/fees")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { permitFeeService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({
          fee_type: z.string(),
          phase: z.string(),
          amount: z.number().nonnegative(),
          due_date: z.string().optional().nullable(),
          responsible_party: z.string().optional().nullable(),
          notes: z.string().optional().nullable(),
        }).safeParse(body);
        if (!parsed.success) return apiError("Invalid fee payload");
        return Response.json({
          data: await permitFeeService.add(params.id, parsed.data as never, actor),
        }, { status: 201 });
      },
    },
  },
});
