import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  commentOnArtemisTask,
  createArtemisTask,
  deleteArtemisTask,
  getTaskBootstrap,
  patchArtemisTask,
  scheduleArtemisTask,
  unscheduleArtemisTask,
} from "./task.functions";
import { setTaskDirectory } from "./directory";
import {
  isCompleted,
  isOverdue,
  type PortalUser,
  type Task,
  type TaskActivity,
  type TaskAttachment,
  type TaskComment,
  type TaskPriority,
  type TaskRole,
} from "./types";

export type TaskDraft = {
  title: string;
  description: string;
  status: string;
  priority: TaskPriority;
  assigned_user_id: string | null;
  due_at: string | null;
  estimated_duration_minutes: number | null;
  project_id: string | null;
  project_label: string | null;
  contact_id: string | null;
  contact_label: string | null;
  tags: string[];
  scheduled_start_at: string | null;
  scheduled_end_at: string | null;
};
export type TaskFilterState = {
  search: string;
  assignee: string | "all" | "unassigned";
  status: string | "all";
  priority: TaskPriority | "all";
  projectId: string | "all";
  createdBy: string | "all";
  scheduling: "all" | "scheduled" | "unscheduled";
  due: "all" | "overdue" | "today" | "upcoming" | "none";
};
export const EMPTY_FILTERS: TaskFilterState = {
  search: "",
  assignee: "all",
  status: "all",
  priority: "all",
  projectId: "all",
  createdBy: "all",
  scheduling: "all",
  due: "all",
};

type Context = {
  currentUser: PortalUser;
  role: TaskRole;
  setCurrentUserId: (id: string) => void;
  users: PortalUser[];
  tasks: Task[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  activity: TaskActivity[];
  projects: { id: string; label: string }[];
  contacts: { id: string; label: string }[];
  storageAvailable: boolean;
  loading: boolean;
  error: string | null;
  createTask: (draft: TaskDraft) => Promise<Task>;
  updateTask: (id: string, patch: Partial<TaskDraft>) => Promise<void>;
  assignTask: (id: string, userId: string | null) => Promise<void>;
  setStatus: (id: string, status: string) => Promise<void>;
  setPriority: (id: string, priority: TaskPriority) => Promise<void>;
  scheduleTask: (
    id: string,
    input: { start: string; end: string; assigned_user_id?: string | null },
  ) => Promise<void>;
  clearSchedule: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addComment: (id: string, body: string) => Promise<void>;
  addAttachment: (id: string, name: string) => Promise<void>;
};
const TaskContext = createContext<Context | null>(null);
const key = () => crypto.randomUUID();

export function TaskProvider({ children }: { children: ReactNode; initialUserId?: string }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["tasks", "bootstrap"],
    queryFn: () => getTaskBootstrap({ data: { limit: 250 } }),
    retry: 1,
  });
  const data = query.data;
  if (data?.users) setTaskDirectory(data.users);
  const refresh = useCallback(async () => {
    await client.invalidateQueries({ queryKey: ["tasks"] });
  }, [client]);
  const run = useCallback(
    async <T,>(label: string, fn: () => Promise<T>) => {
      try {
        const result = await fn();
        await refresh();
        return result;
      } catch (error) {
        toast.error(label, {
          description: error instanceof Error ? error.message : "Request failed",
        });
        throw error;
      }
    },
    [refresh],
  );
  const patch = useCallback(
    (id: string, value: Record<string, unknown>) =>
      run("Task update failed", () =>
        patchArtemisTask({ data: { id, patch: value, idempotencyKey: key() } }),
      ).then(() => undefined),
    [run],
  );
  const fallback: PortalUser = {
    id: "",
    name: "Authenticated user",
    initials: "AU",
    role: "user",
    title: "",
  };
  const value = useMemo<Context>(
    () => ({
      currentUser: data?.currentUser ?? fallback,
      role: data?.currentUser.role ?? "user",
      setCurrentUserId: () => {},
      users: data?.users ?? [],
      tasks: data?.tasks ?? [],
      comments: data?.comments ?? [],
      attachments: data?.attachments ?? [],
      activity: data?.activity ?? [],
      projects: data?.projects ?? [],
      contacts: data?.contacts ?? [],
      storageAvailable: data?.storageAvailable ?? false,
      loading: query.isLoading,
      error: query.error instanceof Error ? query.error.message : null,
      createTask: (draft) =>
        run("Task creation failed", () =>
          createArtemisTask({
            data: {
              ...draft,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              idempotencyKey: key(),
            },
          }),
        ),
      updateTask: (id, next) => patch(id, next),
      assignTask: (id, assigned_user_id) => patch(id, { assigned_user_id }),
      setStatus: (id, status) => patch(id, { status }),
      setPriority: (id, priority) => patch(id, { priority }),
      scheduleTask: (id, input) =>
        run("Task scheduling failed", () =>
          scheduleArtemisTask({
            data: {
              id,
              ...input,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              idempotencyKey: key(),
            },
          }),
        ).then(() => undefined),
      clearSchedule: (id) =>
        run("Task unscheduling failed", () =>
          unscheduleArtemisTask({ data: { id, idempotencyKey: key() } }),
        ).then(() => undefined),
      completeTask: (id) => patch(id, { status: "completed" }),
      deleteTask: (id) =>
        run("Task deletion failed", () =>
          deleteArtemisTask({ data: { id, idempotencyKey: key() } }),
        ).then(() => undefined),
      addComment: (id, body) =>
        run("Comment was not saved", () =>
          commentOnArtemisTask({ data: { id, body, idempotencyKey: key() } }),
        ).then(() => undefined),
      addAttachment: async () => {
        const message = "Task file storage is not configured; no upload was recorded.";
        toast.error(message);
        throw new Error(message);
      },
    }),
    [data, query.isLoading, query.error, run, patch],
  );
  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}
export function useTasks() {
  const value = useContext(TaskContext);
  if (!value) throw new Error("useTasks must be used inside <TaskProvider>");
  return value;
}

export function filterTasks(tasks: Task[], f: TaskFilterState) {
  const q = f.search.trim().toLowerCase();
  const now = new Date();
  return tasks.filter((t) => {
    if (q && ![t.title, t.description].join(" ").toLowerCase().includes(q)) return false;
    if (f.assignee === "unassigned" && t.assigned_user_id) return false;
    if (f.assignee !== "all" && f.assignee !== "unassigned" && t.assigned_user_id !== f.assignee)
      return false;
    if (f.status !== "all" && t.status !== f.status) return false;
    if (f.priority !== "all" && t.priority !== f.priority) return false;
    if (f.projectId !== "all" && t.project_id !== f.projectId) return false;
    if (f.createdBy !== "all" && t.created_by !== f.createdBy) return false;
    if (f.scheduling === "scheduled" && !t.scheduled_start_at) return false;
    if (f.scheduling === "unscheduled" && t.scheduled_start_at) return false;
    if (f.due === "overdue" && !isOverdue(t, now)) return false;
    if (f.due === "none" && t.due_at) return false;
    if (
      f.due === "today" &&
      (!t.due_at || isCompleted(t) || new Date(t.due_at).toDateString() !== now.toDateString())
    )
      return false;
    if (f.due === "upcoming" && (!t.due_at || isCompleted(t) || new Date(t.due_at) < now))
      return false;
    return true;
  });
}
export function scopeTasks(tasks: Task[], _user?: PortalUser, _users?: PortalUser[]) {
  return tasks;
}
export function formatSlot(start: string, end?: string | null) {
  const s = new Date(start);
  const day = s.toLocaleDateString(undefined, { weekday: "short" });
  const from = s.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return end
    ? `${day} • ${from} – ${new Date(end).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
    : `${day} • ${from}`;
}
export function formatDate(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
}
export function formatDateTime(value: string | null) {
  return value
    ? new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
}
export function relativeTime(value: string) {
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (Math.abs(mins) < 1) return "just now";
  if (Math.abs(mins) < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  return Math.abs(hours) < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso),
    pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(value: string) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
export function toDateInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso),
    pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
