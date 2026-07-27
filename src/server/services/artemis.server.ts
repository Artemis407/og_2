// Artemis service layer — server-only. All business logic lives here.
// Routes and server functions call these; they never touch the DB directly.
// Uses the service-role admin client (RLS bypassed) — every caller must be
// authenticated & authorized by the wrapping serverFn/route before reaching here.

import { supabaseAdmin } from "@/integrations/supabase/client.server";

// ---------- Types ----------
export type AppRole = "homeowner" | "designer" | "sales" | "admin";
export type ProjectStatus =
  | "draft"
  | "waiting_for_designer"
  | "in_progress"
  | "design_complete"
  | "proposal_sent"
  | "accepted"
  | "rejected"
  | "closed"
  | "archived"
  | "info_requested";

export interface Actor {
  userId: string | null;
  role: AppRole | null;
  label: string;
}

// ---------- Helpers ----------
async function assertRole(actor: Actor, allowed: AppRole[]) {
  if (!actor.role || !allowed.includes(actor.role)) {
    throw new Error(`Forbidden: requires one of ${allowed.join(", ")}`);
  }
}

async function nextProjectNumber(): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc as never;
  // No RPC — fetch nextval via query. Use a small select trick:
  const { data: seq, error: seqErr } = await supabaseAdmin
    .from("projects")
    .select("number")
    .order("created_at", { ascending: false })
    .limit(1);
  void data; void error;
  if (seqErr) throw seqErr;
  const last = seq?.[0]?.number ?? "PRJ-1041";
  const n = parseInt(last.replace(/\D+/g, ""), 10) || 1041;
  return `PRJ-${n + 1}`;
}

// ---------- Event service ----------
export const eventService = {
  async record(params: {
    projectId?: string | null;
    requestId?: string | null;
    type: string;
    actor: Actor;
    payload?: Record<string, unknown>;
  }) {
    const { data, error } = await supabaseAdmin
      .from("project_events")
      .insert({
        project_id: params.projectId ?? null,
        request_id: params.requestId ?? null,
        type: params.type,
        actor_id: params.actor.userId,
        actor_label: params.actor.label,
        payload: (params.payload ?? {}) as never,
      })
      .select()
      .single();
    if (error) throw error;
    // Fire-and-forget webhook enqueue
    await webhookService.enqueue(params.type, data.id, {
      event: params.type,
      project_id: data.project_id,
      request_id: data.request_id,
      actor: params.actor.label,
      payload: params.payload ?? {},
      at: data.created_at,
    });
    return data;
  },

  async listForProject(projectId: string) {
    const { data, error } = await supabaseAdmin
      .from("project_events")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
};

// ---------- Notification service ----------
export const notificationService = {
  async notify(params: {
    userId: string;
    type: string;
    projectId?: string | null;
    payload?: Record<string, unknown>;
  }) {
    await supabaseAdmin.from("notifications").insert({
      user_id: params.userId,
      type: params.type,
      project_id: params.projectId ?? null,
      payload: (params.payload ?? {}) as never,
    });
    // Email dispatch would go here (Lovable managed email) — skipped in V1.
  },

  async fanOutToRole(role: AppRole, params: {
    type: string;
    projectId?: string | null;
    payload?: Record<string, unknown>;
  }) {
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", role);
    for (const row of data ?? []) {
      await notificationService.notify({ userId: row.user_id, ...params });
    }
  },
};

// ---------- Webhook service ----------
export const webhookService = {
  async enqueue(eventType: string, eventId: string, payload: Record<string, unknown>) {
    const { data: endpoints } = await supabaseAdmin
      .from("webhook_endpoints")
      .select("*")
      .eq("active", true);
    if (!endpoints?.length) return;
    const rows = endpoints
      .filter((e) => e.events.length === 0 || e.events.includes(eventType))
      .map((e) => ({
        endpoint_id: e.id,
        event_type: eventType,
        event_id: eventId,
        payload: payload as never,
        status: "pending",
        next_retry_at: new Date().toISOString(),
      }));
    if (rows.length) await supabaseAdmin.from("webhook_deliveries").insert(rows);
  },
};

// ---------- Homeowner service ----------
export const homeownerService = {
  async create(input: {
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    userId?: string | null;
  }) {
    const { data, error } = await supabaseAdmin
      .from("homeowners")
      .insert({
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        address: input.address ?? null,
        user_id: input.userId ?? null,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async get(id: string) {
    const { data, error } = await supabaseAdmin
      .from("homeowners").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
  async list() {
    const { data, error } = await supabaseAdmin
      .from("homeowners").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
  async update(id: string, patch: Partial<{ name: string; email: string; phone: string; address: string }>) {
    const { data, error } = await supabaseAdmin
      .from("homeowners").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },
};

// ---------- Design request service ----------
export const designRequestService = {
  async create(input: {
    homeowner: { name: string; email: string; phone?: string | null; address?: string | null };
    projectType?: string; complexity?: string; budgetRange?: string;
    desiredDate?: string | null; description?: string;
    fileNames?: string[]; readinessScore: number;
    actor: Actor;
  }) {
    // Get or create homeowner
    const homeowner = await homeownerService.create({
      name: input.homeowner.name,
      email: input.homeowner.email,
      phone: input.homeowner.phone ?? null,
      address: input.homeowner.address ?? null,
      userId: input.actor.userId,
    });

    const { data: dr, error } = await supabaseAdmin
      .from("design_requests")
      .insert({
        homeowner_id: homeowner.id,
        project_type: input.projectType ?? null,
        complexity: input.complexity ?? null,
        budget_range: input.budgetRange ?? null,
        desired_date: input.desiredDate || null,
        description: input.description ?? null,
        readiness_score: input.readinessScore,
        status: "submitted",
        file_names: input.fileNames ?? [],
      })
      .select()
      .single();
    if (error) throw error;

    // Auto-create Project on submit
    const project = await projectService.createFromRequest({
      requestId: dr.id,
      homeownerId: homeowner.id,
      title: `${(homeowner.address ?? "New Site").split(",")[0]} — ${input.projectType ?? "New Pool Design"}`,
      address: homeowner.address ?? "",
      projectType: input.projectType,
      complexity: input.complexity,
      readinessScore: input.readinessScore,
      dueDate: input.desiredDate ?? null,
      actor: input.actor,
    });

    await eventService.record({
      requestId: dr.id,
      projectId: project.id,
      type: "DesignRequest.Created",
      actor: input.actor,
      payload: { readiness_score: input.readinessScore },
    });
    // Fan-out to designers
    await notificationService.fanOutToRole("designer", {
      type: "new_design_request",
      projectId: project.id,
      payload: { project_number: project.number, title: project.title },
    });

    return { request: dr, project, homeowner };
  },

  async get(id: string) {
    const { data, error } = await supabaseAdmin
      .from("design_requests").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },

  async requestInfo(id: string, note: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("design_requests").update({ status: "info_requested", info_notes: note })
      .eq("id", id).select().single();
    if (error) throw error;
    // Also mark the linked project
    const { data: prj } = await supabaseAdmin
      .from("projects").select("id").eq("request_id", id).maybeSingle();
    if (prj) {
      await supabaseAdmin.from("projects")
        .update({ status: "info_requested" }).eq("id", prj.id);
      await eventService.record({
        projectId: prj.id, requestId: id, type: "Information.Requested",
        actor, payload: { note },
      });
    }
    return data;
  },
};

// ---------- Project service ----------
export const projectService = {
  async createFromRequest(input: {
    requestId: string; homeownerId: string; title: string; address: string;
    projectType?: string; complexity?: string; readinessScore: number;
    dueDate?: string | null; actor: Actor;
  }) {
    const number = await nextProjectNumber();
    const { data, error } = await supabaseAdmin
      .from("projects")
      .insert({
        number,
        request_id: input.requestId,
        homeowner_id: input.homeownerId,
        title: input.title,
        address: input.address,
        project_type: input.projectType ?? null,
        complexity: input.complexity ?? null,
        priority: input.readinessScore >= 85 ? "high" : "standard",
        status: "waiting_for_designer",
        due_date: input.dueDate || null,
        readiness_score: input.readinessScore,
      })
      .select()
      .single();
    if (error) throw error;
    await eventService.record({
      projectId: data.id, requestId: input.requestId,
      type: "Project.Created", actor: input.actor,
      payload: { number: data.number },
    });
    return data;
  },

  async get(id: string) {
    const { data, error } = await supabaseAdmin
      .from("projects").select("*, homeowner:homeowners(*)").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },

  async list(filters?: { status?: ProjectStatus[] }) {
    let q = supabaseAdmin.from("projects")
      .select("*, homeowner:homeowners(name,email,address)")
      .is("archived_at", null)
      .order("created_at", { ascending: false });
    if (filters?.status?.length) q = q.in("status", filters.status);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  },

  async update(id: string, patch: Record<string, unknown>, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("projects").update(patch as never).eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: id, type: "Project.Updated", actor, payload: patch as Record<string, unknown>,
    });
    return data;
  },

  async archive(id: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("projects").update({ archived_at: new Date().toISOString(), status: "archived" })
      .eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({ projectId: id, type: "Project.Archived", actor });
    return data;
  },

  async changeStatus(id: string, status: ProjectStatus, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("projects").update({ status }).eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: id, type: "Project.StatusChanged", actor, payload: { status },
    });
    return data;
  },

  async assignDesigner(id: string, designerId: string, actor: Actor) {
    await assertRole(actor, ["admin"]);
    const { data, error } = await supabaseAdmin
      .from("projects").update({ assigned_designer: designerId }).eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: id, type: "Project.Assigned", actor, payload: { assigned_designer: designerId },
    });
    return data;
  },

  async assignSales(id: string, salesId: string, actor: Actor) {
    await assertRole(actor, ["admin"]);
    const { data, error } = await supabaseAdmin
      .from("projects").update({ assigned_sales: salesId }).eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: id, type: "Project.Assigned", actor, payload: { assigned_sales: salesId },
    });
    return data;
  },
};

// ---------- Designer queue service ----------
export const designerQueueService = {
  async list() {
    const { data, error } = await supabaseAdmin
      .from("projects")
      .select("*, homeowner:homeowners(name,address)")
      .eq("status", "waiting_for_designer")
      .is("archived_at", null)
      .order("readiness_score", { ascending: false });
    if (error) throw error;
    return data;
  },

  async claim(projectId: string, actor: Actor) {
    await assertRole(actor, ["designer", "admin"]);
    if (!actor.userId) throw new Error("Unauthorized");
    // One-active-project constraint is enforced by the unique index; catch violation.
    const { data, error } = await supabaseAdmin
      .from("projects")
      .update({ claimed_by: actor.userId, status: "in_progress" })
      .eq("id", projectId)
      .eq("status", "waiting_for_designer")
      .select().maybeSingle();
    if (error) {
      if (error.code === "23505") {
        throw new Error("You already have an active project. Complete it before claiming another.");
      }
      throw error;
    }
    if (!data) throw new Error("Project is no longer claimable.");
    await eventService.record({
      projectId, type: "Project.Claimed", actor, payload: { by: actor.label },
    });
    return data;
  },

  async release(projectId: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("projects")
      .update({ claimed_by: null, status: "waiting_for_designer" })
      .eq("id", projectId).eq("claimed_by", actor.userId ?? "")
      .select().maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("You do not own this claim.");
    await eventService.record({ projectId, type: "Project.Released", actor });
    return data;
  },

  async complete(projectId: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("projects")
      .update({ status: "design_complete" })
      .eq("id", projectId).select().single();
    if (error) throw error;
    await eventService.record({ projectId, type: "Project.Completed", actor });
    return data;
  },

  async returnToQueue(projectId: string, actor: Actor) {
    await assertRole(actor, ["designer", "admin"]);
    const { data, error } = await supabaseAdmin
      .from("projects")
      .update({ claimed_by: null, status: "waiting_for_designer" })
      .eq("id", projectId).select().single();
    if (error) throw error;
    await eventService.record({ projectId, type: "Project.ReturnedToQueue", actor });
    return data;
  },
};

// ---------- Proposal service ----------
export const proposalService = {
  async generate(projectId: string, actor: Actor) {
    await assertRole(actor, ["sales", "admin"]);
    const project = await projectService.get(projectId);
    if (!project) throw new Error("Project not found");
    // Simple heuristic: base $75k + complexity premium
    const complexityBoost = project.complexity === "Complex" ? 60000
      : project.complexity === "Standard" ? 20000 : 0;
    const amount = 75000 + complexityBoost;
    return { projectId, amount, currency: "USD", notes: "Auto-generated draft" };
  },

  async save(input: { projectId: string; amount: number; notes?: string }, actor: Actor) {
    await assertRole(actor, ["sales", "admin"]);
    const { data, error } = await supabaseAdmin
      .from("proposals")
      .insert({
        project_id: input.projectId,
        amount: input.amount,
        notes: input.notes ?? null,
        status: "draft",
        created_by: actor.userId,
      })
      .select().single();
    if (error) throw error;
    return data;
  },

  async send(proposalId: string, actor: Actor) {
    await assertRole(actor, ["sales", "admin"]);
    const now = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from("proposals").update({ status: "sent", sent_at: now })
      .eq("id", proposalId).select().single();
    if (error) throw error;
    await supabaseAdmin.from("projects")
      .update({ status: "proposal_sent" }).eq("id", data.project_id);
    await eventService.record({
      projectId: data.project_id, type: "Proposal.Sent", actor,
      payload: { proposal_id: proposalId, amount: data.amount },
    });
    return data;
  },

  async accept(proposalId: string, actor: Actor) {
    const now = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from("proposals").update({ status: "accepted", decided_at: now })
      .eq("id", proposalId).select().single();
    if (error) throw error;
    await supabaseAdmin.from("projects")
      .update({ status: "closed" }).eq("id", data.project_id);
    await eventService.record({
      projectId: data.project_id, type: "Proposal.Accepted", actor,
      payload: { proposal_id: proposalId },
    });
    return data;
  },

  async reject(proposalId: string, actor: Actor) {
    const now = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from("proposals").update({ status: "rejected", decided_at: now })
      .eq("id", proposalId).select().single();
    if (error) throw error;
    await supabaseAdmin.from("projects")
      .update({ status: "rejected" }).eq("id", data.project_id);
    await eventService.record({
      projectId: data.project_id, type: "Proposal.Rejected", actor,
      payload: { proposal_id: proposalId },
    });
    return data;
  },
};

// ---------- File service ----------
export const fileService = {
  async recordUpload(input: {
    projectId: string; kind: string; storagePath: string;
    originalName?: string; actor: Actor;
  }) {
    const { data, error } = await supabaseAdmin
      .from("project_files")
      .insert({
        project_id: input.projectId,
        kind: input.kind as never,
        storage_path: input.storagePath,
        original_name: input.originalName ?? null,
        uploaded_by: input.actor.userId,
      })
      .select().single();
    if (error) throw error;
    // Bump files_count
    const { data: proj } = await supabaseAdmin
      .from("projects").select("files_count").eq("id", input.projectId).single();
    await supabaseAdmin.from("projects")
      .update({ files_count: (proj?.files_count ?? 0) + 1 })
      .eq("id", input.projectId);
    await eventService.record({
      projectId: input.projectId, type: "Files.Uploaded", actor: input.actor,
      payload: { kind: input.kind, name: input.originalName },
    });
    return data;
  },
};

// ---------- Auth helpers ----------
export const authService = {
  async resolveActor(userId: string | null): Promise<Actor> {
    if (!userId) return { userId: null, role: null, label: "Anonymous" };
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabaseAdmin.from("profiles").select("full_name,email").eq("id", userId).maybeSingle(),
      supabaseAdmin.from("user_roles").select("role").eq("user_id", userId),
    ]);
    // Pick highest-privilege role for actor label
    const priority: AppRole[] = ["admin", "sales", "designer", "homeowner"];
    const roleList = (roles ?? []).map((r) => r.role as AppRole);
    const role = priority.find((r) => roleList.includes(r)) ?? null;
    return {
      userId,
      role,
      label: profile?.full_name ?? profile?.email ?? "User",
    };
  },

  async listRoles(userId: string): Promise<AppRole[]> {
    const { data } = await supabaseAdmin
      .from("user_roles").select("role").eq("user_id", userId);
    return (data ?? []).map((r) => r.role as AppRole);
  },
};
