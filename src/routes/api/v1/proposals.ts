import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/proposals")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { proposalService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({
          projectId: z.string().uuid(),
          amount: z.number().positive().max(100_000_000),
          notes: z.string().max(2000).optional(),
        }).safeParse(body);
        if (!parsed.success) return apiError(parsed.error.message);
        return Response.json({ data: await proposalService.save(parsed.data, actor) });
      },
    },
  },
});
