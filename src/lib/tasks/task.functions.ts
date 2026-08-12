import { createServerFn } from "@tanstack/react-start";
import type { TaskDraftInput, TaskFilters } from "@/server/tasks/service.server";

const cleanFilters = (input: unknown): TaskFilters => {
  const value = (input ?? {}) as Record<string, unknown>;
  return {
    search: value.search ? String(value.search).slice(0, 200) : undefined,
    assignee: value.assignee ? String(value.assignee).slice(0, 32) : undefined,
    status: value.status ? String(value.status).slice(0, 30) : undefined,
    priority: value.priority ? String(value.priority).slice(0, 20) : undefined,
    projectId: value.projectId ? String(value.projectId).slice(0, 64) : undefined,
    createdBy: value.createdBy ? String(value.createdBy).slice(0, 32) : undefined,
    scheduling: value.scheduling as TaskFilters["scheduling"],
    due: value.due as TaskFilters["due"],
    limit: Number(value.limit) || 250,
    offset: Number(value.offset) || 0,
  };
};
const cleanDraft = (input: unknown): TaskDraftInput => {
  const value = input as Record<string, unknown>;
  return {
    title: String(value.title ?? "").slice(0, 200),
    description: String(value.description ?? "").slice(0, 20000),
    status: String(value.status ?? "todo").slice(0, 30),
    priority: String(value.priority ?? "normal") as TaskDraftInput["priority"],
    assigned_user_id: value.assigned_user_id ? String(value.assigned_user_id).slice(0, 32) : null,
    due_at: value.due_at ? String(value.due_at) : null,
    estimated_duration_minutes:
      value.estimated_duration_minutes == null
        ? null
        : Math.max(15, Math.min(10080, Number(value.estimated_duration_minutes))),
    project_id: value.project_id ? String(value.project_id).slice(0, 64) : null,
    contact_id: value.contact_id ? String(value.contact_id).slice(0, 64) : null,
    tags: Array.isArray(value.tags)
      ? value.tags.slice(0, 30).map((tag) => String(tag).slice(0, 40))
      : [],
    scheduled_start_at: value.scheduled_start_at ? String(value.scheduled_start_at) : null,
    scheduled_end_at: value.scheduled_end_at ? String(value.scheduled_end_at) : null,
    timezone: value.timezone ? String(value.timezone).slice(0, 80) : undefined,
  };
};
const mutation = (input: unknown) => {
  const value = input as Record<string, unknown>;
  return {
    id: String(value.id ?? "").slice(0, 64),
    patch: (value.patch ?? {}) as Partial<TaskDraftInput>,
    key: String(value.idempotencyKey ?? "").slice(0, 100),
  };
};

export const getTaskBootstrap = createServerFn({ method: "GET" })
  .inputValidator(cleanFilters)
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).bootstrapTasks(data),
  );
export const createArtemisTask = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as Record<string, unknown>;
    return { draft: cleanDraft(value), key: String(value.idempotencyKey ?? "").slice(0, 100) };
  })
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).createTask(data.draft, data.key),
  );
export const patchArtemisTask = createServerFn({ method: "POST" })
  .inputValidator(mutation)
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).updateTask(data.id, data.patch, data.key),
  );
export const deleteArtemisTask = createServerFn({ method: "POST" })
  .inputValidator(mutation)
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).deleteTask(data.id, data.key),
  );
export const commentOnArtemisTask = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as Record<string, unknown>;
    return {
      id: String(value.id ?? "").slice(0, 64),
      body: String(value.body ?? "").slice(0, 20000),
      key: String(value.idempotencyKey ?? "").slice(0, 100),
    };
  })
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).addComment(data.id, data.body, data.key),
  );
export const scheduleArtemisTask = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as Record<string, unknown>;
    return {
      id: String(value.id ?? "").slice(0, 64),
      start: String(value.start ?? ""),
      end: String(value.end ?? ""),
      assigned_user_id:
        value.assigned_user_id === undefined
          ? undefined
          : value.assigned_user_id
            ? String(value.assigned_user_id).slice(0, 32)
            : null,
      timezone: String(value.timezone ?? "UTC").slice(0, 80),
      key: String(value.idempotencyKey ?? "").slice(0, 100),
    };
  })
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).scheduleTask(data.id, data, data.key),
  );
export const unscheduleArtemisTask = createServerFn({ method: "POST" })
  .inputValidator(mutation)
  .handler(async ({ data }) =>
    (await import("@/server/tasks/service.server")).unscheduleTask(data.id, data.key),
  );
export const getCurrentTaskIdentity = createServerFn({ method: "GET" }).handler(async () =>
  (await import("@/server/tasks/service.server")).currentTaskIdentity(),
);
