// Permit Intelligence service layer — server-only. Business logic only.
// Every mutation writes to the shared project_events timeline and, when
// relevant, to the shared notifications table. No parallel event system.

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { eventService, notificationService, type Actor } from "./artemis.server";

export type PermitStage =
  | "jurisdiction_not_assigned"
  | "contractor_registration_required"
  | "contractor_registration_in_progress"
  | "jurisdiction_registration_complete"
  | "engineering_not_ordered"
  | "engineering_pending"
  | "engineering_corrections_required"
  | "engineering_complete"
  | "application_being_prepared"
  | "ready_for_submission"
  | "application_submitted"
  | "submission_received"
  | "submission_accepted"
  | "under_plan_review"
  | "corrections_requested"
  | "corrections_being_prepared"
  | "corrections_resubmitted"
  | "application_or_review_fees_due"
  | "approved"
  | "issuance_fees_due"
  | "ready_to_issue"
  | "permit_issued"
  | "construction_and_inspection_phase"
  | "final_inspection_pending"
  | "ready_for_close_out"
  | "closed_out"
  | "on_hold"
  | "denied"
  | "cancelled"
  | "expired"
  | "renewal_required"
  | "completed_by_another_contractor";

export type PermitStatusBucket = "red" | "orange" | "yellow" | "blue" | "green" | "gray";
export type PermitType =
  | "pool" | "screen_enclosure" | "electrical" | "plumbing" | "gas"
  | "deck" | "retaining_wall" | "demolition" | "other";
export type PermitFeeType =
  | "registration" | "engineering" | "application" | "plan_review" | "resubmittal"
  | "impact" | "issuance" | "renewal" | "inspection" | "other";
export type PermitFeePhase =
  | "pre_submission" | "during_review" | "pre_issuance" | "renewal_reinspection";
export type PermitInspectionResult = "pending" | "passed" | "failed" | "cancelled" | "waived";
export type PermitUpdateSource =
  | "manual" | "jurisdiction_api" | "webhook" | "email_parse" | "browser_automation";

interface MutationMeta {
  actor: Actor;
  source?: PermitUpdateSource;
  rawStatusText?: string;
  confidence?: number;
  needsHumanReview?: boolean;
}

function metaPatch(m?: Partial<MutationMeta>) {
  if (!m) return {};
  const patch: Record<string, unknown> = {};
  if (m.source) patch.last_update_source = m.source;
  patch.last_checked_at = new Date().toISOString();
  if (m.rawStatusText !== undefined) patch.raw_status_text = m.rawStatusText;
  if (m.confidence !== undefined) patch.confidence = m.confidence;
  if (m.needsHumanReview !== undefined) patch.needs_human_review = m.needsHumanReview;
  return patch;
}

// ---------- Jurisdictions ----------
export const jurisdictionService = {
  async list() {
    const { data, error } = await supabaseAdmin
      .from("jurisdictions").select("*").order("name");
    if (error) throw error;
    return data;
  },
  async get(id: string) {
    const { data, error } = await supabaseAdmin
      .from("jurisdictions").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
  async create(input: {
    name: string; region?: string; address?: string; portal_url?: string;
    contact_name?: string; contact_email?: string; contact_phone?: string;
    automation_available?: boolean; notes?: string;
  }) {
    const { data, error } = await supabaseAdmin
      .from("jurisdictions").insert(input as never).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, patch: Record<string, unknown>) {
    const { data, error } = await supabaseAdmin
      .from("jurisdictions").update(patch as never).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },

  async listTemplates(jurisdictionId?: string, permitType?: PermitType) {
    let q = supabaseAdmin.from("jurisdiction_templates").select("*, jurisdiction:jurisdictions(name)");
    if (jurisdictionId) q = q.eq("jurisdiction_id", jurisdictionId);
    if (permitType) q = q.eq("permit_type", permitType);
    const { data, error } = await q.order("name");
    if (error) throw error;
    return data;
  },
  async getTemplate(id: string) {
    const { data, error } = await supabaseAdmin
      .from("jurisdiction_templates").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
  async createTemplate(input: Record<string, unknown>) {
    const { data, error } = await supabaseAdmin
      .from("jurisdiction_templates").insert(input as never).select().single();
    if (error) throw error;
    return data;
  },
  async updateTemplate(id: string, patch: Record<string, unknown>) {
    const { data, error } = await supabaseAdmin
      .from("jurisdiction_templates").update(patch as never).eq("id", id).select().single();
    if (error) throw error;
    return data;
  },
};

// ---------- Permits ----------
export const permitService = {
  async create(input: {
    project_id: string;
    permit_type: PermitType;
    permit_number?: string | null;
    jurisdiction_id?: string | null;
    coordinator_id?: string | null;
    contractor?: string | null;
    engineer?: string | null;
    property_address?: string | null;
    notes?: string | null;
    meta: MutationMeta;
  }) {
    // Derive homeowner from project
    const { data: proj, error: projErr } = await supabaseAdmin
      .from("projects").select("homeowner_id, address").eq("id", input.project_id).maybeSingle();
    if (projErr) throw projErr;
    if (!proj) throw new Error("Project not found");

    const stage: PermitStage = input.jurisdiction_id
      ? "contractor_registration_required"
      : "jurisdiction_not_assigned";

    const { data, error } = await supabaseAdmin
      .from("permits").insert({
        project_id: input.project_id,
        homeowner_id: proj.homeowner_id,
        permit_type: input.permit_type,
        permit_number: input.permit_number ?? null,
        jurisdiction_id: input.jurisdiction_id ?? null,
        coordinator_id: input.coordinator_id ?? null,
        contractor: input.contractor ?? null,
        engineer: input.engineer ?? null,
        property_address: input.property_address ?? proj.address ?? null,
        notes: input.notes ?? null,
        stage,
        ...metaPatch(input.meta),
      } as never).select().single();
    if (error) throw error;

    await eventService.record({
      projectId: input.project_id, type: "Permit.Created",
      actor: input.meta.actor,
      payload: { permit_id: data.id, permit_type: data.permit_type, stage: data.stage },
    });
    return data;
  },

  async get(id: string) {
    const { data, error } = await supabaseAdmin
      .from("permits")
      .select(`*,
        jurisdiction:jurisdictions(*),
        template:jurisdiction_templates(*),
        fees:permit_fees(*),
        inspections:permit_inspections(*),
        documents:permit_documents(*),
        corrections:permit_corrections(*)`)
      .eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },

  async list(filters?: {
    bucket?: PermitStatusBucket;
    stage?: PermitStage;
    jurisdiction_id?: string;
    coordinator_id?: string;
    project_id?: string;
    needs_action?: boolean;
  }) {
    let q = supabaseAdmin.from("permits")
      .select("*, jurisdiction:jurisdictions(name), project:projects(number,title,homeowner_id), homeowner:homeowners(name,address)")
      .order("stage_entered_at", { ascending: true });
    if (filters?.bucket) q = q.eq("status_bucket", filters.bucket);
    if (filters?.stage) q = q.eq("stage", filters.stage);
    if (filters?.jurisdiction_id) q = q.eq("jurisdiction_id", filters.jurisdiction_id);
    if (filters?.coordinator_id) q = q.eq("coordinator_id", filters.coordinator_id);
    if (filters?.project_id) q = q.eq("project_id", filters.project_id);
    if (filters?.needs_action) q = q.in("status_bucket", ["red", "orange"]);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  },

  async update(id: string, patch: Record<string, unknown>, meta: MutationMeta) {
    const before = await this.get(id);
    const { data, error } = await supabaseAdmin
      .from("permits").update({ ...patch, ...metaPatch(meta) } as never)
      .eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: data.project_id, type: "Permit.Updated",
      actor: meta.actor, payload: { permit_id: id, patch, before_stage: before?.stage },
    });
    return data;
  },

  async updateStage(id: string, stage: PermitStage, meta: MutationMeta) {
    const before = await this.get(id);
    if (!before) throw new Error("Permit not found");
    const { data, error } = await supabaseAdmin
      .from("permits").update({ stage, ...metaPatch(meta) } as never)
      .eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: data.project_id, type: "Permit.StageChanged",
      actor: meta.actor,
      payload: { permit_id: id, from: before.stage, to: stage, source: meta.source ?? "manual" },
    });
    // Notify action owner if red bucket
    if (data.status_bucket === "red" && data.action_owner) {
      await notificationService.notify({
        userId: data.action_owner, type: "permit_action_required",
        projectId: data.project_id,
        payload: { permit_id: id, stage, permit_type: data.permit_type },
      });
    }
    return data;
  },

  async assignJurisdiction(id: string, jurisdictionId: string, meta: MutationMeta) {
    const { data, error } = await supabaseAdmin
      .from("permits").update({
        jurisdiction_id: jurisdictionId, ...metaPatch(meta),
      } as never).eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: data.project_id, type: "Permit.JurisdictionAssigned",
      actor: meta.actor, payload: { permit_id: id, jurisdiction_id: jurisdictionId },
    });
    return data;
  },

  async applyTemplate(id: string, templateId: string, meta: MutationMeta) {
    const template = await jurisdictionService.getTemplate(templateId);
    if (!template) throw new Error("Template not found");

    // Set template_id + jurisdiction_id
    await supabaseAdmin.from("permits").update({
      template_id: templateId,
      jurisdiction_id: template.jurisdiction_id,
      ...metaPatch(meta),
    } as never).eq("id", id);

    // Materialize inspection sequence into permit_inspections
    const seq = Array.isArray(template.inspection_sequence) ? template.inspection_sequence : [];
    if (seq.length > 0) {
      const rows = (seq as Array<{ type?: string; required?: boolean }>).map((s, i) => ({
        permit_id: id,
        inspection_type: s.type ?? "Inspection",
        sequence: i + 1,
        required: s.required ?? true,
      }));
      await supabaseAdmin.from("permit_inspections").insert(rows as never);
    }

    // Materialize fee_checkpoints into permit_fees
    const fees = Array.isArray(template.fee_checkpoints) ? template.fee_checkpoints : [];
    if (fees.length > 0) {
      const rows = (fees as Array<{
        fee_type?: PermitFeeType; phase?: PermitFeePhase; amount?: number; notes?: string;
      }>).map((f) => ({
        permit_id: id,
        fee_type: (f.fee_type ?? "other") as PermitFeeType,
        phase: (f.phase ?? "pre_submission") as PermitFeePhase,
        amount: f.amount ?? 0,
        notes: f.notes ?? null,
      }));
      await supabaseAdmin.from("permit_fees").insert(rows as never);
    }

    const permit = await this.get(id);
    await eventService.record({
      projectId: permit!.project_id, type: "Permit.TemplateApplied",
      actor: meta.actor,
      payload: { permit_id: id, template_id: templateId, inspections: seq.length, fees: fees.length },
    });
    return permit;
  },

  async pause(id: string, meta: MutationMeta) {
    return this.updateStage(id, "on_hold", meta).then(async (p) => {
      await supabaseAdmin.from("permits").update({ paused_at: new Date().toISOString() } as never).eq("id", id);
      return p;
    });
  },

  async cancel(id: string, meta: MutationMeta) {
    const p = await this.updateStage(id, "cancelled", meta);
    await supabaseAdmin.from("permits").update({ cancelled_at: new Date().toISOString() } as never).eq("id", id);
    return p;
  },

  async close(id: string, meta: MutationMeta) {
    const p = await this.updateStage(id, "closed_out", meta);
    await supabaseAdmin.from("permits").update({ closed_at: new Date().toISOString() } as never).eq("id", id);
    return p;
  },

  async renew(id: string, meta: MutationMeta) {
    return this.updateStage(id, "renewal_required", meta);
  },

  async reassign(id: string, params: { coordinator_id?: string | null; action_owner?: string | null }, meta: MutationMeta) {
    const { data, error } = await supabaseAdmin
      .from("permits").update({ ...params, ...metaPatch(meta) } as never)
      .eq("id", id).select().single();
    if (error) throw error;
    await eventService.record({
      projectId: data.project_id, type: "Permit.Reassigned",
      actor: meta.actor, payload: { permit_id: id, ...params },
    });
    return data;
  },
};

// ---------- Fees ----------
export const permitFeeService = {
  async add(permitId: string, input: {
    fee_type: PermitFeeType; phase: PermitFeePhase; amount: number;
    due_date?: string | null; responsible_party?: string | null; notes?: string | null;
  }, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_fees").insert({ permit_id: permitId, ...input } as never)
      .select().single();
    if (error) throw error;
    const { data: p } = await supabaseAdmin.from("permits").select("project_id").eq("id", permitId).maybeSingle();
    await eventService.record({
      projectId: p?.project_id ?? null, type: "Permit.FeeAdded",
      actor, payload: { permit_id: permitId, fee_id: data.id, fee_type: input.fee_type, amount: input.amount },
    });
    return data;
  },

  async markPaid(feeId: string, input: { paid_date?: string; receipt_path?: string | null }, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_fees").update({
        paid: true,
        paid_date: input.paid_date ?? new Date().toISOString().slice(0, 10),
        receipt_path: input.receipt_path ?? null,
      } as never).eq("id", feeId).select("*, permit:permits(project_id)").single();
    if (error) throw error;
    await eventService.record({
      projectId: (data.permit as { project_id: string } | null)?.project_id ?? null,
      type: "Permit.FeePaid", actor,
      payload: { fee_id: feeId, permit_id: data.permit_id, amount: data.amount },
    });
    return data;
  },
};

// ---------- Inspections ----------
export const permitInspectionService = {
  async add(permitId: string, input: {
    inspection_type: string; sequence?: number; required?: boolean;
    scheduled_date?: string | null; inspection_number?: string | null;
  }, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_inspections").insert({ permit_id: permitId, ...input } as never)
      .select().single();
    if (error) throw error;
    const { data: p } = await supabaseAdmin.from("permits").select("project_id").eq("id", permitId).maybeSingle();
    await eventService.record({
      projectId: p?.project_id ?? null, type: "Permit.InspectionAdded",
      actor, payload: { permit_id: permitId, inspection_id: data.id, type: input.inspection_type },
    });
    return data;
  },

  async schedule(inspectionId: string, scheduledDate: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_inspections").update({ scheduled_date: scheduledDate } as never)
      .eq("id", inspectionId).select("*, permit:permits(project_id)").single();
    if (error) throw error;
    await eventService.record({
      projectId: (data.permit as { project_id: string } | null)?.project_id ?? null,
      type: "Permit.InspectionScheduled", actor,
      payload: { inspection_id: inspectionId, scheduled_date: scheduledDate },
    });
    return data;
  },

  async recordResult(inspectionId: string, input: {
    result: PermitInspectionResult; failure_notes?: string | null;
    correction_required?: boolean; report_path?: string | null; inspector_notes?: string | null;
  }, actor: Actor) {
    const today = new Date().toISOString().slice(0, 10);
    const patch: Record<string, unknown> = {
      result: input.result,
      failure_notes: input.failure_notes ?? null,
      correction_required: input.correction_required ?? false,
      report_path: input.report_path ?? null,
      inspector_notes: input.inspector_notes ?? null,
    };
    if (input.result === "passed") patch.passed_date = today;
    if (input.result === "failed") patch.failed_date = today;

    const { data, error } = await supabaseAdmin
      .from("permit_inspections").update(patch as never).eq("id", inspectionId)
      .select("*, permit:permits(project_id)").single();
    if (error) throw error;
    await eventService.record({
      projectId: (data.permit as { project_id: string } | null)?.project_id ?? null,
      type: "Permit.InspectionResult", actor,
      payload: { inspection_id: inspectionId, result: input.result },
    });
    return data;
  },
};

// ---------- Corrections ----------
export const permitCorrectionService = {
  async request(permitId: string, description: string, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_corrections").insert({ permit_id: permitId, description } as never)
      .select().single();
    if (error) throw error;
    await permitService.updateStage(permitId, "corrections_requested", { actor });
    return data;
  },
  async resubmit(correctionId: string, notes: string | undefined, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_corrections").update({
        resubmitted_at: new Date().toISOString(),
        notes: notes ?? null,
      } as never).eq("id", correctionId).select("*, permit:permits(id, project_id)").single();
    if (error) throw error;
    const permitId = (data.permit as { id: string } | null)?.id;
    if (permitId) await permitService.updateStage(permitId, "corrections_resubmitted", { actor });
    return data;
  },
};

// ---------- Documents ----------
export const permitDocumentService = {
  async add(permitId: string, input: { kind: string; storage_path: string; original_name?: string | null }, actor: Actor) {
    const { data, error } = await supabaseAdmin
      .from("permit_documents").insert({
        permit_id: permitId,
        kind: input.kind,
        storage_path: input.storage_path,
        original_name: input.original_name ?? null,
        uploaded_by: actor.userId,
      } as never).select().single();
    if (error) throw error;
    const { data: p } = await supabaseAdmin.from("permits").select("project_id").eq("id", permitId).maybeSingle();
    await eventService.record({
      projectId: p?.project_id ?? null, type: "Permit.DocumentAdded",
      actor, payload: { permit_id: permitId, doc_id: data.id, kind: input.kind, name: input.original_name },
    });
    return data;
  },
};

// ---------- Dashboard ----------
export const permitDashboardService = {
  async bucketCounts() {
    const { data, error } = await supabaseAdmin
      .from("permits").select("id, stage, status_bucket, expiration_date, needs_human_review");
    if (error) throw error;
    const counts: Record<string, number> = {
      // 15 dashboard cards from spec
      registration_required: 0,
      engineering_pending: 0,
      applications_being_prepared: 0,
      ready_to_submit: 0,
      under_jurisdiction_review: 0,
      corrections_required: 0,
      fees_due: 0,
      ready_to_issue: 0,
      permits_issued: 0,
      inspections_due: 0,
      failed_inspections: 0,
      ready_for_final: 0,
      renewals_required: 0,
      expired_permits: 0,
      closed_permits: 0,
    };
    const today = new Date().toISOString().slice(0, 10);

    for (const p of data ?? []) {
      switch (p.stage) {
        case "contractor_registration_required":
        case "contractor_registration_in_progress":
          counts.registration_required++; break;
        case "engineering_not_ordered":
        case "engineering_pending":
        case "engineering_corrections_required":
          counts.engineering_pending++; break;
        case "application_being_prepared":
          counts.applications_being_prepared++; break;
        case "ready_for_submission":
          counts.ready_to_submit++; break;
        case "application_submitted":
        case "submission_received":
        case "submission_accepted":
        case "under_plan_review":
        case "corrections_resubmitted":
          counts.under_jurisdiction_review++; break;
        case "corrections_requested":
        case "corrections_being_prepared":
          counts.corrections_required++; break;
        case "application_or_review_fees_due":
        case "issuance_fees_due":
          counts.fees_due++; break;
        case "approved":
        case "ready_to_issue":
          counts.ready_to_issue++; break;
        case "permit_issued":
        case "construction_and_inspection_phase":
          counts.permits_issued++; break;
        case "final_inspection_pending":
          counts.ready_for_final++; break;
        case "ready_for_close_out":
          counts.ready_for_final++; break;
        case "renewal_required":
          counts.renewals_required++; break;
        case "expired":
          counts.expired_permits++; break;
        case "closed_out":
        case "cancelled":
        case "completed_by_another_contractor":
          counts.closed_permits++; break;
      }
      // inspections due: separate query below
      if (p.expiration_date && p.expiration_date < today && p.stage !== "closed_out") {
        counts.expired_permits++;
      }
    }

    // Inspections due
    const { count: insCount } = await supabaseAdmin
      .from("permit_inspections")
      .select("id", { count: "exact", head: true })
      .eq("result", "pending")
      .lte("scheduled_date", today);
    counts.inspections_due = insCount ?? 0;

    // Failed inspections (with correction still required)
    const { count: failCount } = await supabaseAdmin
      .from("permit_inspections")
      .select("id", { count: "exact", head: true })
      .eq("result", "failed").eq("correction_required", true);
    counts.failed_inspections = failCount ?? 0;

    return counts;
  },

  // Ranked action queue for "Today's Permit Priorities"
  async actionQueue(limit = 25) {
    const { data: permits, error } = await supabaseAdmin
      .from("permits")
      .select("*, project:projects(number,title), homeowner:homeowners(name,address), jurisdiction:jurisdictions(name), fees:permit_fees(id,paid,due_date,fee_type,phase), inspections:permit_inspections(id,result,scheduled_date,inspection_type,correction_required)")
      .in("status_bucket", ["red", "orange", "yellow"]);
    if (error) throw error;

    const today = new Date();
    const rows = (permits ?? []).map((p) => {
      let score = 0;
      let action = "Review permit";

      const daysInStage = Math.floor(
        (today.getTime() - new Date(p.stage_entered_at as string).getTime()) / 86400000,
      );

      if (p.status_bucket === "red") { score += 100; action = "Immediate action required"; }
      if (p.status_bucket === "orange") score += 60;
      if (p.status_bucket === "yellow") score += 30;

      // Fee-due
      const feeDue = (p.fees as Array<{ paid: boolean; due_date: string | null }> | null ?? [])
        .some((f) => !f.paid);
      if (feeDue) { score += 25; action = "Fees due"; }

      // Corrections
      if (p.stage === "corrections_requested") { score += 40; action = "Prepare corrections"; }
      if (p.stage === "ready_for_submission") { score += 30; action = "Submit application"; }
      if (p.stage === "ready_to_issue") { score += 30; action = "Issue permit"; }
      if (p.stage === "renewal_required") { score += 50; action = "Renew permit"; }
      if (p.stage === "engineering_not_ordered") { score += 45; action = "Order engineering"; }
      if (p.stage === "contractor_registration_required") { score += 45; action = "Register contractor"; }

      // Expiring soon
      if (p.expiration_date) {
        const daysToExpire = Math.floor(
          (new Date(p.expiration_date as string).getTime() - today.getTime()) / 86400000,
        );
        if (daysToExpire < 0) { score += 80; action = "Permit expired"; }
        else if (daysToExpire <= 14) { score += 40; action = `Expires in ${daysToExpire}d`; }
      }

      // Failed inspection
      const failed = (p.inspections as Array<{ result: string; correction_required: boolean }> | null ?? [])
        .some((i) => i.result === "failed" && i.correction_required);
      if (failed) { score += 55; action = "Failed inspection follow-up"; }

      // Staleness
      if (daysInStage > 14) score += Math.min(daysInStage, 60);

      return {
        permit_id: p.id,
        project_id: p.project_id,
        project_number: (p.project as { number?: string } | null)?.number ?? "",
        project_title: (p.project as { title?: string } | null)?.title ?? "",
        homeowner_name: (p.homeowner as { name?: string } | null)?.name ?? "",
        address: (p.homeowner as { address?: string } | null)?.address ?? p.property_address ?? "",
        jurisdiction: (p.jurisdiction as { name?: string } | null)?.name ?? "Unassigned",
        stage: p.stage,
        status_bucket: p.status_bucket,
        action_owner: p.action_owner,
        coordinator_id: p.coordinator_id,
        action,
        due_date: p.expiration_date,
        days_in_stage: daysInStage,
        score,
      };
    });

    rows.sort((a, b) => b.score - a.score);
    return rows.slice(0, limit);
  },
};

// ---------- Reports (Phase 2 stubs — signatures stable for MCP later) ----------
export const permitReportsService = {
  async generatePermitDailyBrief(_: { date?: string; coordinator_id?: string }) {
    return { generated_at: new Date().toISOString(), sections: [], note: "Phase 2 — pending AI integration" };
  },
  async generatePermitProjectSummary(_: { project_id: string }) {
    return { generated_at: new Date().toISOString(), summary: "", note: "Phase 2 — pending AI integration" };
  },
};
