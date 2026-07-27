import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/projects/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor } = await import("@/lib/api-helpers.server");
        const { projectService, eventService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const project = await projectService.get(params.id);
        if (!project) return Response.json({ error: { code: "not_found", message: "Project not found" } }, { status: 404 });
        const events = await eventService.listForProject(params.id);
        return Response.json({ data: { project, events } });
      },
      PATCH: async ({ request, params }) => {
        const { resolveActorFromRequest, requireActor, requireRole } = await import("@/lib/api-helpers.server");
        const { projectService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const unauth = requireActor(actor); if (unauth) return unauth;
        const forbidden = requireRole(actor, ["designer", "sales", "admin"]); if (forbidden) return forbidden;
        const patch = await request.json().catch(() => ({}));
        const allowed = ["title", "address", "priority", "due_date", "project_type", "complexity"];
        const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)));
        return Response.json({ data: await projectService.update(params.id, clean, actor) });
      },
    },
  },
});
