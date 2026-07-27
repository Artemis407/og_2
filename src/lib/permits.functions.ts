// TanStack server functions for the Permit Intelligence module.
// Thin wrappers over src/server/services/permits.server.ts.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const uuid = z.string().uuid();

const permitTypeSchema = z.enum([
  "pool","screen_enclosure","electrical","plumbing","gas","deck","retaining_wall","demolition","other",
]);
const stageSchema = z.enum([
  "jurisdiction_not_assigned","contractor_registration_required","contractor_registration_in_progress",
  "jurisdiction_registration_complete","engineering_not_ordered","engineering_pending",
  "engineering_corrections_required","engineering_complete","application_being_prepared",
  "ready_for_submission","application_submitted","submission_received","submission_accepted",
  "under_plan_review","corrections_requested","corrections_being_prepared","corrections_resubmitted",
  "application_or_review_fees_due","approved","issuance_fees_due","ready_to_issue","permit_issued",
  "construction_and_inspection_phase","final_inspection_pending","ready_for_close_out","closed_out",
  "on_hold","denied","cancelled","expired","renewal_required","completed_by_another_contractor",
]);
const bucketSchema = z.enum(["red","orange","yellow","blue","green","gray"]);
const feeTypeSchema = z.enum([
  "registration","engineering","application","plan_review","resubmittal",
  "impact","issuance","renewal","inspection","other",
]);
const feePhaseSchema = z.enum(["pre_submission","during_review","pre_issuance","renewal_reinspection"]);
const inspectionResultSchema = z.enum(["pending","passed","failed","cancelled","waived"]);
const sourceSchema = z.enum(["manual","jurisdiction_api","webhook","email_parse","browser_automation"]);

async function actorFromContext(userId: string) {
  const { authService } = await import("@/server/services/artemis.server");
  return authService.resolveActor(userId);
}

// -------- Dashboard --------
export const getPermitDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { permitDashboardService } = await import("@/server/services/permits.server");
    return {
      counts: await permitDashboardService.bucketCounts(),
      actionQueue: await permitDashboardService.actionQueue(15),
    };
  });

export const getPermitActionQueue = createServerFn({ method: "GET" })
  .inputValidator((i: { limit?: number }) => z.object({ limit: z.number().int().min(1).max(200).optional() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { permitDashboardService } = await import("@/server/services/permits.server");
    return permitDashboardService.actionQueue(data.limit ?? 50);
  });

// -------- Permits CRUD --------
export const listPermits = createServerFn({ method: "GET" })
  .inputValidator((i: {
    bucket?: string; stage?: string; jurisdiction_id?: string;
    coordinator_id?: string; project_id?: string; needs_action?: boolean;
  }) => z.object({
    bucket: bucketSchema.optional(),
    stage: stageSchema.optional(),
    jurisdiction_id: uuid.optional(),
    coordinator_id: uuid.optional(),
    project_id: uuid.optional(),
    needs_action: z.boolean().optional(),
  }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { permitService } = await import("@/server/services/permits.server");
    return permitService.list(data);
  });

export const getPermit = createServerFn({ method: "GET" })
  .inputValidator((i: { id: string }) => z.object({ id: uuid }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const { eventService } = await import("@/server/services/artemis.server");
    const permit = await permitService.get(data.id);
    if (!permit) throw new Error("Permit not found");
    const events = await eventService.listForProject(permit.project_id);
    const permitEvents = events.filter((e) => {
      const pl = e.payload as { permit_id?: string } | null;
      return pl?.permit_id === data.id || (e.type as string).startsWith("Permit.");
    });
    return { permit, events: permitEvents };
  });

const createPermitSchema = z.object({
  project_id: uuid,
  permit_type: permitTypeSchema,
  permit_number: z.string().max(80).optional().nullable(),
  jurisdiction_id: uuid.optional().nullable(),
  coordinator_id: uuid.optional().nullable(),
  contractor: z.string().max(200).optional().nullable(),
  engineer: z.string().max(200).optional().nullable(),
  property_address: z.string().max(300).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  source: sourceSchema.optional(),
});
export const createPermit = createServerFn({ method: "POST" })
  .inputValidator((i: z.infer<typeof createPermitSchema>) => createPermitSchema.parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const actor = await actorFromContext(context.userId);
    return permitService.create({ ...data, meta: { actor, source: data.source ?? "manual" } });
  });

const updatePermitSchema = z.object({
  id: uuid,
  patch: z.record(z.string(), z.unknown()),
  source: sourceSchema.optional(),
});
export const updatePermit = createServerFn({ method: "POST" })
  .inputValidator((i: z.infer<typeof updatePermitSchema>) => updatePermitSchema.parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const actor = await actorFromContext(context.userId);
    return permitService.update(data.id, data.patch, { actor, source: data.source ?? "manual" });
  });

export const updatePermitStage = createServerFn({ method: "POST" })
  .inputValidator((i: { id: string; stage: string; source?: string }) =>
    z.object({ id: uuid, stage: stageSchema, source: sourceSchema.optional() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const actor = await actorFromContext(context.userId);
    return permitService.updateStage(data.id, data.stage, { actor, source: data.source ?? "manual" });
  });

export const assignPermitJurisdiction = createServerFn({ method: "POST" })
  .inputValidator((i: { id: string; jurisdiction_id: string }) =>
    z.object({ id: uuid, jurisdiction_id: uuid }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const actor = await actorFromContext(context.userId);
    return permitService.assignJurisdiction(data.id, data.jurisdiction_id, { actor });
  });

export const applyPermitTemplate = createServerFn({ method: "POST" })
  .inputValidator((i: { id: string; template_id: string }) =>
    z.object({ id: uuid, template_id: uuid }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    const actor = await actorFromContext(context.userId);
    return permitService.applyTemplate(data.id, data.template_id, { actor });
  });

export const closePermit = createServerFn({ method: "POST" })
  .inputValidator((i: { id: string }) => z.object({ id: uuid }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    return permitService.close(data.id, { actor: await actorFromContext(context.userId) });
  });

export const renewPermit = createServerFn({ method: "POST" })
  .inputValidator((i: { id: string }) => z.object({ id: uuid }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitService } = await import("@/server/services/permits.server");
    return permitService.renew(data.id, { actor: await actorFromContext(context.userId) });
  });

// -------- Fees --------
export const addPermitFee = createServerFn({ method: "POST" })
  .inputValidator((i: {
    permit_id: string; fee_type: string; phase: string; amount: number;
    due_date?: string; responsible_party?: string; notes?: string;
  }) => z.object({
    permit_id: uuid,
    fee_type: feeTypeSchema,
    phase: feePhaseSchema,
    amount: z.number().nonnegative(),
    due_date: z.string().optional(),
    responsible_party: z.string().max(200).optional(),
    notes: z.string().max(1000).optional(),
  }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitFeeService } = await import("@/server/services/permits.server");
    return permitFeeService.add(data.permit_id, data, await actorFromContext(context.userId));
  });

export const markPermitFeePaid = createServerFn({ method: "POST" })
  .inputValidator((i: { fee_id: string; paid_date?: string; receipt_path?: string }) =>
    z.object({ fee_id: uuid, paid_date: z.string().optional(), receipt_path: z.string().optional() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitFeeService } = await import("@/server/services/permits.server");
    return permitFeeService.markPaid(data.fee_id,
      { paid_date: data.paid_date, receipt_path: data.receipt_path },
      await actorFromContext(context.userId));
  });

// -------- Inspections --------
export const addPermitInspection = createServerFn({ method: "POST" })
  .inputValidator((i: {
    permit_id: string; inspection_type: string; sequence?: number;
    required?: boolean; scheduled_date?: string; inspection_number?: string;
  }) => z.object({
    permit_id: uuid,
    inspection_type: z.string().min(1).max(120),
    sequence: z.number().int().min(0).max(200).optional(),
    required: z.boolean().optional(),
    scheduled_date: z.string().optional(),
    inspection_number: z.string().max(80).optional(),
  }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitInspectionService } = await import("@/server/services/permits.server");
    return permitInspectionService.add(data.permit_id, data, await actorFromContext(context.userId));
  });

export const scheduleInspection = createServerFn({ method: "POST" })
  .inputValidator((i: { inspection_id: string; scheduled_date: string }) =>
    z.object({ inspection_id: uuid, scheduled_date: z.string() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitInspectionService } = await import("@/server/services/permits.server");
    return permitInspectionService.schedule(data.inspection_id, data.scheduled_date,
      await actorFromContext(context.userId));
  });

export const recordInspectionResult = createServerFn({ method: "POST" })
  .inputValidator((i: {
    inspection_id: string; result: string; failure_notes?: string;
    correction_required?: boolean; report_path?: string; inspector_notes?: string;
  }) => z.object({
    inspection_id: uuid,
    result: inspectionResultSchema,
    failure_notes: z.string().max(2000).optional(),
    correction_required: z.boolean().optional(),
    report_path: z.string().optional(),
    inspector_notes: z.string().max(2000).optional(),
  }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitInspectionService } = await import("@/server/services/permits.server");
    return permitInspectionService.recordResult(data.inspection_id, {
      result: data.result as never,
      failure_notes: data.failure_notes,
      correction_required: data.correction_required,
      report_path: data.report_path,
      inspector_notes: data.inspector_notes,
    }, await actorFromContext(context.userId));
  });

// -------- Corrections --------
export const requestCorrections = createServerFn({ method: "POST" })
  .inputValidator((i: { permit_id: string; description: string }) =>
    z.object({ permit_id: uuid, description: z.string().min(1).max(2000) }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitCorrectionService } = await import("@/server/services/permits.server");
    return permitCorrectionService.request(data.permit_id, data.description,
      await actorFromContext(context.userId));
  });

export const resubmitCorrections = createServerFn({ method: "POST" })
  .inputValidator((i: { correction_id: string; notes?: string }) =>
    z.object({ correction_id: uuid, notes: z.string().max(2000).optional() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { permitCorrectionService } = await import("@/server/services/permits.server");
    return permitCorrectionService.resubmit(data.correction_id, data.notes,
      await actorFromContext(context.userId));
  });

// -------- Jurisdictions & templates --------
export const listJurisdictions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { jurisdictionService } = await import("@/server/services/permits.server");
    return jurisdictionService.list();
  });

export const createJurisdiction = createServerFn({ method: "POST" })
  .inputValidator((i: Record<string, unknown>) => z.object({
    name: z.string().min(1).max(200),
    region: z.string().max(100).optional(),
    address: z.string().max(300).optional(),
    portal_url: z.string().max(500).optional(),
    contact_name: z.string().max(200).optional(),
    contact_email: z.string().max(200).optional(),
    contact_phone: z.string().max(80).optional(),
    automation_available: z.boolean().optional(),
    notes: z.string().max(2000).optional(),
  }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { jurisdictionService } = await import("@/server/services/permits.server");
    return jurisdictionService.create(data);
  });

export const listJurisdictionTemplates = createServerFn({ method: "GET" })
  .inputValidator((i: { jurisdiction_id?: string; permit_type?: string }) =>
    z.object({ jurisdiction_id: uuid.optional(), permit_type: permitTypeSchema.optional() }).parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { jurisdictionService } = await import("@/server/services/permits.server");
    return jurisdictionService.listTemplates(data.jurisdiction_id, data.permit_type);
  });

export const createJurisdictionTemplate = createServerFn({ method: "POST" })
  .inputValidator((i: Record<string, unknown>) => z.object({
    jurisdiction_id: uuid,
    permit_type: permitTypeSchema,
    name: z.string().min(1).max(200),
  }).passthrough().parse(i))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data }) => {
    const { jurisdictionService } = await import("@/server/services/permits.server");
    return jurisdictionService.createTemplate(data as Record<string, unknown>);
  });
