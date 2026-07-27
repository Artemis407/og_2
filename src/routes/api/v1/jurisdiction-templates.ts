import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/jurisdiction-templates")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { jurisdictionService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const url = new URL(request.url);
        return Response.json({
          data: await jurisdictionService.listTemplates(
            url.searchParams.get("jurisdiction_id") ?? undefined,
            (url.searchParams.get("permit_type") ?? undefined) as never,
          ),
        });
      },
      POST: async ({ request }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { jurisdictionService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({
          jurisdiction_id: z.string().uuid(),
          permit_type: z.string(),
          name: z.string().min(1),
        }).passthrough().safeParse(body);
        if (!parsed.success) return apiError("Invalid template payload");
        return Response.json({
          data: await jurisdictionService.createTemplate(parsed.data as never),
        }, { status: 201 });
      },
    },
  },
});
