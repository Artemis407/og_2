/**
 * Artemis Task Management — domain contracts.
 *
 * Field names intentionally mirror the eventual Supabase schema so Codex can
 * wire persistence without reshaping the UI: `assigned_user_id`, `created_by`,
 * `due_at`, `scheduled_start_at`, `calendar_event_id`, …
 *
 * A task is a single record. Assignment and scheduling are two independent
 * attributes of that record — never duplicated rows.
 */

export type TaskRole = "admin" | "manager" | "user";

export type TaskStatusId =
  | "unassigned"
  | "todo"
  | "in_progress"
  | "blocked"
  | "completed";

/** Extensible status registry: add an entry and every board picks it up. */
export type TaskStatusDef = {
  id: TaskStatusId | string;
  label: string;
  /** Column order on the board. */
  order: number;
  /** Tailwind token used for the column accent + card chip. */
  accent: "muted" | "violet" | "amber" | "cyan" | "green";
  /** Only reachable by management (the unassigned inbox). */
  managementOnly?: boolean;
  terminal?: boolean;
};

export const TASK_STATUSES: TaskStatusDef[] = [
  { id: "unassigned", label: "Unassigned", order: 0, accent: "muted", managementOnly: true },
  { id: "todo", label: "To Do", order: 1, accent: "violet" },
  { id: "in_progress", label: "In Progress", order: 2, accent: "cyan" },
  { id: "blocked", label: "Waiting / Blocked", order: 3, accent: "amber" },
  { id: "completed", label: "Completed", order: 4, accent: "green", terminal: true },
];

export function statusDef(id: string): TaskStatusDef {
  return TASK_STATUSES.find((s) => s.id === id) ?? TASK_STATUSES[1];
}

export type TaskPriority = "low" | "normal" | "high" | "urgent";

export const TASK_PRIORITIES: { id: TaskPriority; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "normal", label: "Normal" },
  { id: "high", label: "High" },
  { id: "urgent", label: "Urgent" },
];

export const DURATION_PRESETS: { minutes: number; label: string }[] = [
  { minutes: 15, label: "15 minutes" },
  { minutes: 30, label: "30 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 120, label: "2 hours" },
  { minutes: 240, label: "4 hours" },
];

export type PortalUser = {
  id: string;
  name: string;
  initials: string;
  role: TaskRole;
  title: string;
  email?: string;
  /** Operational ids which resolve to this canonical Artemis identity. */
  alias_ids?: string[];
  /** Manager who owns this user — drives the manager team scope. */
  manager_id?: string;
};

export type TaskComment = {
  id: string;
  task_id: string;
  author_id: string;
  body: string;
  created_at: string;
  /** User ids mentioned in the body; notifications wired later. */
  mentions: string[];
};

export type TaskAttachment = {
  id: string;
  task_id: string;
  name: string;
  kind: "pdf" | "image" | "document" | "spreadsheet";
  size_label: string;
  uploaded_by: string;
  created_at: string;
};

export type TaskActivityKind =
  | "created"
  | "assigned"
  | "reassigned"
  | "status"
  | "priority"
  | "scheduled"
  | "rescheduled"
  | "due"
  | "completed"
  | "comment"
  | "attachment"
  | "updated";

export type TaskActivity = {
  id: string;
  task_id: string;
  kind: TaskActivityKind;
  actor_id: string;
  /** Rendered sentence. Structured detail stays in `meta` for AI/audit use. */
  message: string;
  meta?: Record<string, string | number | null>;
  created_at: string;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatusId | string;
  priority: TaskPriority;
  assigned_user_id: string | null;
  created_by: string;
  /** Future collaborators/watchers — reserved, single primary assignee today. */
  watcher_ids: string[];
  due_at: string | null;
  estimated_duration_minutes: number | null;
  scheduled_start_at: string | null;
  scheduled_end_at: string | null;
  calendar_event_id: string | null;
  project_id: string | null;
  project_label: string | null;
  contact_id: string | null;
  contact_label: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

/* ------------------------------------------------------------- derivations */

export function isScheduled(task: Task): boolean {
  return Boolean(task.scheduled_start_at);
}

export function isCompleted(task: Task): boolean {
  return statusDef(task.status).terminal === true;
}

export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (!task.due_at || isCompleted(task)) return false;
  return new Date(task.due_at).getTime() < now.getTime();
}

export function isDueToday(task: Task, now: Date = new Date()): boolean {
  if (!task.due_at || isCompleted(task)) return false;
  const d = new Date(task.due_at);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function durationLabel(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes}m`;
  const h = minutes / 60;
  return Number.isInteger(h) ? `${h}h` : `${Math.floor(h)}h ${minutes % 60}m`;
}

/* --------------------------------------------------------- permission model
 * Structural only — the backend remains the source of truth. Every mutating
 * surface in the UI asks these helpers first so Codex can swap the
 * implementation for real policy checks in one place.
 */

export type TaskAbility =
  | "task.create"
  | "task.edit"
  | "task.delete"
  | "task.assign.any"
  | "task.assign.team"
  | "task.view.company"
  | "task.view.team"
  | "task.schedule.any";

export function can(role: TaskRole, ability: TaskAbility): boolean {
  if (role === "admin") return true;
  if (role === "manager") {
    return ability !== "task.assign.any" && ability !== "task.view.company";
  }
  // Canonical Artemis users reach this surface only with tasks.manage. That
  // entitlement permits routing work to eligible directory users, while the
  // server still limits record visibility to work they created or received.
  return ability === "task.create" || ability === "task.edit" || ability === "task.assign.team";
}
