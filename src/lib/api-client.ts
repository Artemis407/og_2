// Frontend API client — thin wrappers around TanStack server functions.
// All reads/writes go through this file; components never call Supabase directly.

import {
  submitDesignRequest,
  getMe,
  listProjects,
  getProject,
  getQueue,
  claimProject,
  completeProject,
  sendProposal,
  acceptProposal,
  requestMoreInfo,
} from "./artemis.functions";
import {
  getPermitDashboard,
  getPermitActionQueue,
  listPermits,
  getPermit,
  createPermit,
  updatePermit,
  updatePermitStage,
  assignPermitJurisdiction,
  applyPermitTemplate,
  closePermit,
  renewPermit,
  addPermitFee,
  markPermitFeePaid,
  addPermitInspection,
  scheduleInspection,
  recordInspectionResult,
  requestCorrections,
  resubmitCorrections,
  listJurisdictions,
  createJurisdiction,
  listJurisdictionTemplates,
  createJurisdictionTemplate,
} from "./permits.functions";

export const api = {
  auth: { me: () => getMe() },
  designRequests: {
    submit: (input: Parameters<typeof submitDesignRequest>[0]["data"]) =>
      submitDesignRequest({ data: input }),
    requestInfo: (requestId: string, note: string) =>
      requestMoreInfo({ data: { requestId, note } }),
  },
  projects: {
    list: () => listProjects(),
    get: (id: string) => getProject({ data: { id } }),
  },
  queue: {
    list: () => getQueue(),
    claim: (id: string) => claimProject({ data: { id } }),
    complete: (id: string) => completeProject({ data: { id } }),
  },
  proposals: {
    send: (projectId: string, amount: number) => sendProposal({ data: { projectId, amount } }),
    accept: (proposalId: string) => acceptProposal({ data: { proposalId } }),
  },
  permits: {
    dashboard: () => getPermitDashboard(),
    actionQueue: (limit?: number) => getPermitActionQueue({ data: { limit } }),
    list: (filters?: Parameters<typeof listPermits>[0] extends { data: infer D } ? D : never) =>
      listPermits({ data: filters ?? {} }),
    get: (id: string) => getPermit({ data: { id } }),
    create: (input: Parameters<typeof createPermit>[0]["data"]) => createPermit({ data: input }),
    update: (id: string, patch: Record<string, unknown>) =>
      updatePermit({ data: { id, patch } }),
    updateStage: (id: string, stage: string) =>
      updatePermitStage({ data: { id, stage } }),
    assignJurisdiction: (id: string, jurisdictionId: string) =>
      assignPermitJurisdiction({ data: { id, jurisdiction_id: jurisdictionId } }),
    applyTemplate: (id: string, templateId: string) =>
      applyPermitTemplate({ data: { id, template_id: templateId } }),
    close: (id: string) => closePermit({ data: { id } }),
    renew: (id: string) => renewPermit({ data: { id } }),
    addFee: (input: Parameters<typeof addPermitFee>[0]["data"]) => addPermitFee({ data: input }),
    markFeePaid: (feeId: string) => markPermitFeePaid({ data: { fee_id: feeId } }),
    addInspection: (input: Parameters<typeof addPermitInspection>[0]["data"]) =>
      addPermitInspection({ data: input }),
    scheduleInspection: (inspectionId: string, scheduledDate: string) =>
      scheduleInspection({ data: { inspection_id: inspectionId, scheduled_date: scheduledDate } }),
    recordInspection: (input: Parameters<typeof recordInspectionResult>[0]["data"]) =>
      recordInspectionResult({ data: input }),
    requestCorrections: (permitId: string, description: string) =>
      requestCorrections({ data: { permit_id: permitId, description } }),
    resubmitCorrections: (correctionId: string, notes?: string) =>
      resubmitCorrections({ data: { correction_id: correctionId, notes } }),
  },
  jurisdictions: {
    list: () => listJurisdictions(),
    create: (input: Parameters<typeof createJurisdiction>[0]["data"]) =>
      createJurisdiction({ data: input }),
    listTemplates: (jurisdictionId?: string, permitType?: string) =>
      listJurisdictionTemplates({
        data: {
          jurisdiction_id: jurisdictionId,
          permit_type: permitType as never,
        },
      }),
    createTemplate: (input: Parameters<typeof createJurisdictionTemplate>[0]["data"]) =>
      createJurisdictionTemplate({ data: input }),
  },
};

export type ProjectRow = {
  id: string;
  number: string;
  title: string;
  address: string | null;
  project_type: string | null;
  complexity: string | null;
  priority: string;
  status: string;
  readiness_score: number;
  claimed_by: string | null;
  files_count: number;
  due_date: string | null;
  created_at: string;
  homeowner?: { name: string; email: string; address: string | null };
};

export type ProjectEventRow = {
  id: string;
  project_id: string | null;
  type: string;
  actor_label: string | null;
  payload: Record<string, unknown>;
  created_at: string;
};

export type PermitBucket = "red" | "orange" | "yellow" | "blue" | "green" | "gray";

export type PermitRow = {
  id: string;
  project_id: string;
  homeowner_id: string;
  permit_type: string;
  permit_number: string | null;
  stage: string;
  status_bucket: PermitBucket;
  jurisdiction_id: string | null;
  coordinator_id: string | null;
  action_owner: string | null;
  contractor: string | null;
  engineer: string | null;
  property_address: string | null;
  submission_date: string | null;
  issue_date: string | null;
  expiration_date: string | null;
  stage_entered_at: string;
  last_update_source: string;
  needs_human_review: boolean;
  notes: string | null;
  jurisdiction?: { name: string } | null;
  project?: { number: string; title: string } | null;
  homeowner?: { name: string; address: string | null } | null;
};

export type PermitActionRow = {
  permit_id: string;
  project_id: string;
  project_number: string;
  project_title: string;
  homeowner_name: string;
  address: string;
  jurisdiction: string;
  stage: string;
  status_bucket: PermitBucket;
  action_owner: string | null;
  coordinator_id: string | null;
  action: string;
  due_date: string | null;
  days_in_stage: number;
  score: number;
};
