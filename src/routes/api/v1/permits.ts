import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/permits")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { permitService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const url = new URL(request.url);
        const filters = {
          bucket: url.searchParams.get("bucket") ?? undefined,
          stage: url.searchParams.get("stage") ?? undefined,
          jurisdiction_id: url.searchParams.get("jurisdiction_id") ?? undefined,
          coordinator_id: url.searchParams.get("coordinator_id") ?? undefined,
          project_id: url.searchParams.get("project_id") ?? undefined,
          needs_action: url.searchParams.get("needs_action") === "true" || undefined,
        };
        return Response.json({ data: await permitService.list(filters as never) });
      },
      POST: async ({ request }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { permitService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({
          project_id: z.string().uuid(),
          permit_type: z.string(),
          permit_number: z.string().optional().nullable(),
          jurisdiction_id: z.string().uuid().optional().nullable(),
          coordinator_id: z.string().uuid().optional().nullable(),
          contractor: z.string().optional().nullable(),
          engineer: z.string().optional().nullable(),
          property_address: z.string().optional().nullable(),
          notes: z.string().optional().nullable(),
        }).safeParse(body);
        if (!parsed.success) return apiError("Invalid permit payload");
        const permit = await permitService.create({
          ...parsed.data,
          permit_type: parsed.data.permit_type as never,
          meta: { actor, source: "manual" },
        });
        return Response.json({ data: permit }, { status: 201 });
      },
    },
  },
});
