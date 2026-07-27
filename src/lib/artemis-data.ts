// Shared UI-only types + labels. No store dependency.
export type ProjectStatus =
  | "draft" | "waiting_for_designer" | "in_progress" | "design_complete"
  | "proposal_sent" | "accepted" | "rejected" | "closed" | "archived" | "info_requested";

export interface Project {
  id: string;
  number: string;
  title: string;
  address: string;
  customerName: string;
  customerEmail: string;
  projectType: string;
  complexity: "Simple" | "Standard" | "Complex";
  readinessScore: number;
  filesCount: number;
  dueDate: string;
  status: ProjectStatus;
  priority: "Low" | "Normal" | "High";
  claimedBy?: string;
  createdAt: string;
}

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: "Draft",
  waiting_for_designer: "Waiting for Designer",
  in_progress: "In Progress",
  design_complete: "Design Complete",
  proposal_sent: "Proposal Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  closed: "Closed",
  archived: "Archived",
  info_requested: "Info Requested",
};
