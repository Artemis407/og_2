// TanStack server functions — thin RPC wrappers around the service layer.
// The frontend uses these via useServerFn / React Query.
// External HTTP callers use the /api/v1/* server routes (which wrap the same services).

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// ---------- Public: submit a design request (homeowner intake, unauth OK) ----------
const submitSchema = z.object({
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255),
  address: z.string().trim().max(200).optional().default(""),
  projectType: z.string().max(80).optional().default(""),
  complexity: z.string().max(40).optional().default(""),
  budgetRange: z.string().max(40).optional().default(""),
  desiredDate: z.string().max(40).optional().default(""),
  description: z.string().max(2000).optional().default(""),
  fileNames: z.array(z.string().max(200)).max(20).optional().default([]),
  readinessScore: z.number().int().min(0).max(100),
});

export const submitDesignRequest = createServerFn({ method: "POST" })
  .inputValidator((input: z.infer<typeof submitSchema>) => submitSchema.parse(input))
  .handler(async ({ data }) => {
    const { designRequestService, authService } = await import("@/server/services/artemis.server");
    // Resolve actor from bearer if present (optional for public intake)
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const auth = getRequestHeader("authorization");
    let actorUserId: string | null = null;
    if (auth?.startsWith("Bearer ")) {
      const token = auth.slice(7);
      if (token.split(".").length === 3) {
        const { createClient } = await import("@supabase/supabase-js");
        const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
          auth: { persistSession: false },
        });
        const { data: claims } = await sb.auth.getClaims(token);
        actorUserId = claims?.claims?.sub ?? null;
      }
    }
    const actor = await authService.resolveActor(actorUserId);
    const finalActor = actor.userId
      ? actor
      : { userId: null, role: "homeowner" as const, label: data.customerName };
    const result = await designRequestService.create({
      homeowner: {
        name: data.customerName,
        email: data.customerEmail,
        address: data.address || null,
      },
      projectType: data.projectType,
      complexity: data.complexity,
      budgetRange: data.budgetRange,
      desiredDate: data.desiredDate,
      description: data.description,
      fileNames: data.fileNames,
      readinessScore: data.readinessScore,
      actor: finalActor,
    });
    return { project_id: result.project.id, request_id: result.request.id };
  });

// ---------- Authenticated helpers ----------
async function actorFromContext(ctx: { userId: string }) {
  const { authService } = await import("@/server/services/artemis.server");
  return authService.resolveActor(ctx.userId);
}

// ---------- Session ----------
export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { authService } = await import("@/server/services/artemis.server");
    const actor = await authService.resolveActor(context.userId);
    const roles = await authService.listRoles(context.userId);
    return { actor, roles };
  });

// ---------- Projects ----------
export const listProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { projectService } = await import("@/server/services/artemis.server");
    return { data: await projectService.list() };
  });

export const getProject = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { projectService, eventService } = await import("@/server/services/artemis.server");
    const project = await projectService.get(data.id);
    if (!project) throw new Error("Project not found");
    const events = await eventService.listForProject(data.id);
    return { project, events };
  });

export const getQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { designerQueueService } = await import("@/server/services/artemis.server");
    return { data: await designerQueueService.list() };
  });

export const claimProject = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { designerQueueService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return designerQueueService.claim(data.id, actor);
  });

export const releaseProject = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { designerQueueService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return designerQueueService.release(data.id, actor);
  });

export const completeProject = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { designerQueueService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return designerQueueService.complete(data.id, actor);
  });

export const changeProjectStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; status: string }) =>
    z.object({ id: z.string().uuid(), status: z.string() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { projectService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return projectService.changeStatus(data.id, data.status as never, actor);
  });

export const requestMoreInfo = createServerFn({ method: "POST" })
  .inputValidator((input: { requestId: string; note: string }) =>
    z.object({ requestId: z.string().uuid(), note: z.string().min(1).max(500) }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { designRequestService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return designRequestService.requestInfo(data.requestId, data.note, actor);
  });

// ---------- Proposals ----------
export const sendProposal = createServerFn({ method: "POST" })
  .inputValidator((input: { projectId: string; amount: number; notes?: string }) =>
    z.object({
      projectId: z.string().uuid(),
      amount: z.number().positive().max(100_000_000),
      notes: z.string().max(2000).optional(),
    }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { proposalService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    const draft = await proposalService.save(
      { projectId: data.projectId, amount: data.amount, notes: data.notes },
      actor,
    );
    return proposalService.send(draft.id, actor);
  });

export const acceptProposal = createServerFn({ method: "POST" })
  .inputValidator((input: { proposalId: string }) =>
    z.object({ proposalId: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { proposalService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return proposalService.accept(data.proposalId, actor);
  });

export const rejectProposal = createServerFn({ method: "POST" })
  .inputValidator((input: { proposalId: string }) =>
    z.object({ proposalId: z.string().uuid() }).parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { proposalService } = await import("@/server/services/artemis.server");
    const actor = await actorFromContext(context);
    return proposalService.reject(data.proposalId, actor);
  });
