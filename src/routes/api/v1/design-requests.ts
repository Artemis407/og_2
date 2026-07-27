import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const schema = z.object({
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255),
  address: z.string().max(200).optional().default(""),
  projectType: z.string().max(80).optional().default(""),
  complexity: z.string().max(40).optional().default(""),
  budgetRange: z.string().max(40).optional().default(""),
  desiredDate: z.string().max(40).optional().default(""),
  description: z.string().max(2000).optional().default(""),
  fileNames: z.array(z.string().max(200)).max(20).optional().default([]),
  readinessScore: z.number().int().min(0).max(100),
});

export const Route = createFileRoute("/api/v1/design-requests")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.json().catch(() => null);
        const parsed = schema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { error: { code: "invalid_input", message: parsed.error.message } },
            { status: 400 },
          );
        }
        const { resolveActorFromRequest } = await import("@/lib/api-helpers.server");
        const { designRequestService } = await import("@/server/services/artemis.server");
        const actor = await resolveActorFromRequest(request);
        const finalActor = actor.userId
          ? actor
          : { userId: null, role: "homeowner" as const, label: parsed.data.customerName };
        const d = parsed.data;
        const out = await designRequestService.create({
          homeowner: { name: d.customerName, email: d.customerEmail, address: d.address || null },
          projectType: d.projectType,
          complexity: d.complexity,
          budgetRange: d.budgetRange,
          desiredDate: d.desiredDate,
          description: d.description,
          fileNames: d.fileNames,
          readinessScore: d.readinessScore,
          actor: finalActor,
        });
        return Response.json(
          { data: { project_id: out.project.id, request_id: out.request.id } },
          { status: 201 },
        );
      },
    },
  },
});
