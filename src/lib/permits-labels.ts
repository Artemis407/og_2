// Display helpers for permit stages/buckets — shared across permit UI.
export const STAGE_LABELS: Record<string, string> = {
  jurisdiction_not_assigned: "Jurisdiction not assigned",
  contractor_registration_required: "Contractor registration required",
  contractor_registration_in_progress: "Contractor registration in progress",
  jurisdiction_registration_complete: "Jurisdiction registration complete",
  engineering_not_ordered: "Engineering not ordered",
  engineering_pending: "Engineering pending",
  engineering_corrections_required: "Engineering corrections required",
  engineering_complete: "Engineering complete",
  application_being_prepared: "Application being prepared",
  ready_for_submission: "Ready for submission",
  application_submitted: "Application submitted",
  submission_received: "Submission received",
  submission_accepted: "Submission accepted",
  under_plan_review: "Under plan review",
  corrections_requested: "Corrections requested",
  corrections_being_prepared: "Corrections being prepared",
  corrections_resubmitted: "Corrections resubmitted",
  application_or_review_fees_due: "Application / review fees due",
  approved: "Approved",
  issuance_fees_due: "Issuance fees due",
  ready_to_issue: "Ready to issue",
  permit_issued: "Permit issued",
  construction_and_inspection_phase: "Construction & inspection",
  final_inspection_pending: "Final inspection pending",
  ready_for_close_out: "Ready for close-out",
  closed_out: "Closed out",
  on_hold: "On hold",
  denied: "Denied",
  cancelled: "Cancelled",
  expired: "Expired",
  renewal_required: "Renewal required",
  completed_by_another_contractor: "Completed by another contractor",
};

export const PERMIT_STAGES: string[] = Object.keys(STAGE_LABELS);

export const PERMIT_TYPES = [
  "pool", "screen_enclosure", "electrical", "plumbing", "gas",
  "deck", "retaining_wall", "demolition", "other",
] as const;

export const PERMIT_TYPE_LABELS: Record<string, string> = {
  pool: "Pool",
  screen_enclosure: "Screen enclosure",
  electrical: "Electrical",
  plumbing: "Plumbing",
  gas: "Gas",
  deck: "Deck",
  retaining_wall: "Retaining wall",
  demolition: "Demolition",
  other: "Other",
};

export const BUCKET_CLASS: Record<string, string> = {
  red: "bg-red-500/15 text-red-300 ring-1 ring-red-500/30",
  orange: "bg-orange-500/15 text-orange-300 ring-1 ring-orange-500/30",
  yellow: "bg-yellow-500/15 text-yellow-200 ring-1 ring-yellow-500/30",
  blue: "bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/30",
  green: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
  gray: "bg-white/5 text-muted-foreground ring-1 ring-white/10",
};

export const BUCKET_LABEL: Record<string, string> = {
  red: "Action required",
  orange: "Attention soon",
  yellow: "In progress",
  blue: "Issued",
  green: "Closed",
  gray: "Inactive",
};

export const DASHBOARD_CARDS: Array<{ key: string; label: string; tone: string }> = [
  { key: "registration_required", label: "Registration required", tone: "red" },
  { key: "engineering_pending", label: "Engineering pending", tone: "orange" },
  { key: "applications_being_prepared", label: "Applications being prepared", tone: "yellow" },
  { key: "ready_to_submit", label: "Ready to submit", tone: "yellow" },
  { key: "under_jurisdiction_review", label: "Under jurisdiction review", tone: "blue" },
  { key: "corrections_required", label: "Corrections required", tone: "red" },
  { key: "fees_due", label: "Fees due", tone: "red" },
  { key: "ready_to_issue", label: "Ready to issue", tone: "orange" },
  { key: "permits_issued", label: "Permits issued", tone: "blue" },
  { key: "inspections_due", label: "Inspections due", tone: "orange" },
  { key: "failed_inspections", label: "Failed inspections", tone: "red" },
  { key: "ready_for_final", label: "Ready for final", tone: "yellow" },
  { key: "renewals_required", label: "Renewals required", tone: "red" },
  { key: "expired_permits", label: "Expired permits", tone: "red" },
  { key: "closed_permits", label: "Closed permits", tone: "green" },
];
