import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/v1/jurisdictions")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { jurisdictionService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        return Response.json({ data: await jurisdictionService.list() });
      },
      POST: async ({ request }) => {
        const { resolveActorFromRequest, requireActor, requireRole, apiError } =
          await import("@/lib/api-helpers.server");
        const { jurisdictionService } = await import("@/server/services/permits.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["admin"]); if (forbidden) return forbidden;
        const body = await request.json().catch(() => null);
        const parsed = z.object({ name: z.string().min(1) }).passthrough().safeParse(body);
        if (!parsed.success) return apiError("name required");
        return Response.json({ data: await jurisdictionService.create(parsed.data as never) }, { status: 201 });
      },
    },
  },
});
