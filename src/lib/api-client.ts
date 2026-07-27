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
