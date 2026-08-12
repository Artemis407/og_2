import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { emailDb, withEmailTransaction, type EmailDbRunner } from "@/server/email/db.server";
import { readAdminSession } from "@/server/vicidial/admin-session.server";
import { readAgentSession } from "@/server/vicidial/session.server";
import { findActiveAgentProfile, listTaskUserIdentities } from "@/server/vicidial/repositories.server";
import { readArtemisUserSession, hasArtemisPermission } from "@/server/auth/session.server";
import { resolveVicidialUser } from "@/server/vicidial/identity-mapping.server";
import { listAssignableArtemisUsers } from "@/server/auth/directory.server";
import type {
  PortalUser,
  Task,
  TaskActivity,
  TaskAttachment,
  TaskComment,
  TaskPriority,
  TaskRole,
} from "@/lib/tasks/types";

type Identity = {
  id: string;
  name: string;
  role: TaskRole;
  groupId: string | null;
  unrestricted: boolean;
};
type UserIdentity = {
  user: string;
  fullName: string | null;
  userLevel: number;
  userGroupId: string | null;
  email?: string;
  aliasIds?: string[];
};
type TaskRow = RowDataPacket & {
  task_id: string;
  title: string;
  description: string;
  status: string;
  priority: TaskPriority;
  assigned_user_id: string | null;
  assigned_user_group: string | null;
  created_by_user_id: string;
  created_by_user_group: string | null;
  due_at: Date | string | null;
  estimated_duration_minutes: number | null;
  scheduled_start_at: Date | string | null;
  scheduled_end_at: Date | string | null;
  calendar_event_id: string | null;
  project_id: string | null;
  contact_id: string | null;
  tags_json: string;
  completed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
};
type ActivityRow = RowDataPacket & {
  activity_id: string;
  task_id: string;
  actor_user_id: string;
  action_type: string;
  metadata_json: string | null;
  created_at: Date | string;
};
type CommentRow = RowDataPacket & {
  comment_id: string;
  task_id: string;
  author_user_id: string;
  body: string;
  mentions_json: string;
  created_at: Date | string;
};
type AttachmentRow = RowDataPacket & {
  attachment_id: string;
  task_id: string;
  uploaded_by_user_id: string;
  file_name: string;
  storage_key: string;
  mime_type: string | null;
  file_size: number | null;
  created_at: Date | string;
};
export type TaskFilters = {
  search?: string;
  assignee?: string;
  status?: string;
  priority?: string;
  projectId?: string;
  createdBy?: string;
  scheduling?: "scheduled" | "unscheduled";
  due?: "overdue" | "today" | "upcoming" | "none";
  limit?: number;
  offset?: number;
};
export type TaskBootstrap = {
  currentUser: PortalUser;
  users: PortalUser[];
  tasks: Task[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
  activity: TaskActivity[];
  projects: Array<{ id: string; label: string }>;
  contacts: Array<{ id: string; label: string }>;
  storageAvailable: boolean;
};
export type TaskDraftInput = {
  title: string;
  description: string;
  status: string;
  priority: TaskPriority;
  assigned_user_id: string | null;
  due_at: string | null;
  estimated_duration_minutes: number | null;
  project_id: string | null;
  contact_id: string | null;
  tags: string[];
  scheduled_start_at: string | null;
  scheduled_end_at: string | null;
  timezone?: string;
};

const iso = (value: Date | string | null) => (value ? new Date(value).toISOString() : null);
const json = <T>(value: string | null, fallback: T): T => {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
const roleFor = (level: number): TaskRole =>
  level >= 8 ? "admin" : level >= 7 ? "manager" : "user";
const mapTask = (row: TaskRow): Task => ({
  id: row.task_id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  assigned_user_id: row.assigned_user_id,
  created_by: row.created_by_user_id,
  watcher_ids: [],
  due_at: iso(row.due_at),
  estimated_duration_minutes: row.estimated_duration_minutes,
  scheduled_start_at: iso(row.scheduled_start_at),
  scheduled_end_at: iso(row.scheduled_end_at),
  calendar_event_id: row.calendar_event_id,
  project_id: row.project_id,
  project_label: null,
  contact_id: row.contact_id,
  contact_label: null,
  tags: json(row.tags_json, []),
  created_at: iso(row.created_at)!,
  updated_at: iso(row.updated_at)!,
  completed_at: iso(row.completed_at),
});
const activityMessage = (kind: string) =>
  ({
    task_created: "created this task",
    task_updated: "updated the task details",
    task_assigned: "assigned this task",
    task_reassigned: "reassigned this task",
    task_unassigned: "returned this task to the unassigned inbox",
    status_changed: "changed the task status",
    priority_changed: "changed the priority",
    due_date_changed: "changed the due date",
    task_scheduled: "scheduled this task on the Artemis calendar",
    task_rescheduled: "rescheduled this task",
    task_unscheduled: "removed this task from the calendar",
    comment_added: "added a comment",
    attachment_added: "added an attachment",
    task_completed: "completed this task",
    task_reopened: "reopened this task",
    task_deleted: "deleted this task",
  })[kind] ?? kind.replaceAll("_", " ");
const activityKind = (kind: string): TaskActivity["kind"] =>
  kind.includes("comment")
    ? "comment"
    : kind.includes("attachment")
      ? "attachment"
      : kind.includes("scheduled")
        ? kind === "task_scheduled"
          ? "scheduled"
          : "rescheduled"
        : kind.includes("assigned")
          ? kind === "task_assigned"
            ? "assigned"
            : "reassigned"
          : kind.includes("priority")
            ? "priority"
            : kind.includes("complete")
              ? "completed"
              : kind.includes("created")
                ? "created"
                : kind.includes("status") || kind.includes("reopen")
                  ? "status"
                  : "updated";

async function viewer(): Promise<Identity> {
  const admin = await readAdminSession();
  if (admin?.user && admin.userLevel >= 8)
    return {
      id: admin.user,
      name: admin.fullName ?? admin.user,
      role: "admin",
      groupId: admin.userGroupId,
      unrestricted: admin.userLevel >= 9,
    };
  const person = await readArtemisUserSession();
  if (person && hasArtemisPermission(person, "command_center.access") && hasArtemisPermission(person, "tasks.manage")) {
    if (person.role !== "super_admin")
      return { id: person.userId, name: person.displayName, role: "user", groupId: null, unrestricted: false };
    const vicidialUser = await resolveVicidialUser(person.userId);
    const profile = vicidialUser ? await findActiveAgentProfile(vicidialUser) : null;
    return {
      id: profile?.user ?? person.userId,
      name: person.displayName || profile?.fullName || profile?.user || person.email,
      role: "admin",
      groupId: profile?.userGroupId ?? null,
      unrestricted: true,
    };
  }
  const agent = await readAgentSession();
  if (!agent?.user?.user) throw new Error("Authenticated Artemis session required");
  const level = agent.user.userLevel ?? 1;
  return {
    id: agent.user.user,
    name: agent.user.fullName ?? agent.user.user,
    role: roleFor(level),
    groupId: agent.user.userGroupId,
    unrestricted: false,
  };
}
export async function currentTaskIdentity() {
  const identity = await viewer();
  return { id: identity.id, name: identity.name, role: identity.role };
}
async function scopedUsers(id: Identity): Promise<UserIdentity[]> {
  if (id.role === "user") {
    const canonical = await listAssignableArtemisUsers(id.id);
    return canonical.length
      ? canonical.map((user) => ({ user: user.userId, fullName: user.displayName, userLevel: 1, userGroupId: null, email: user.email, aliasIds: user.vicidialUser ? [user.vicidialUser] : [] }))
      : [{ user: id.id, fullName: id.name, userLevel: 1, userGroupId: id.groupId }];
  }
  const operational = await listTaskUserIdentities(id.unrestricted ? null : id.groupId);
  if (!id.unrestricted) return operational;
  const canonical = await listAssignableArtemisUsers();
  const mappedOperational = new Set(canonical.flatMap((user) => user.vicidialUser ? [user.vicidialUser] : []));
  return [
    ...canonical.map((user) => ({ user: user.userId, fullName: user.displayName, userLevel: user.role === "super_admin" ? 9 : 1, userGroupId: null, email: user.email, aliasIds: user.vicidialUser ? [user.vicidialUser] : [] })),
    ...operational.filter((user) => !mappedOperational.has(user.user)),
  ];
}
function portal(user: UserIdentity): PortalUser {
  return {
    id: user.user,
    name: user.fullName ?? user.user,
    initials: initials(user.fullName ?? user.user),
    role: roleFor(user.userLevel),
    title:
      roleFor(user.userLevel) === "admin"
        ? "Administrator"
        : roleFor(user.userLevel) === "manager"
          ? "Manager"
          : "Agent",
    email: user.email,
    alias_ids: user.aliasIds,
  };
}
function taskScope(identity: Identity) {
  if (identity.role === "admin" && identity.unrestricted)
    return { sql: "1=1", params: [] as unknown[] };
  if (identity.role === "admin" || identity.role === "manager")
    return {
      sql: "(assigned_user_group=? OR created_by_user_group=?)",
      params: [identity.groupId, identity.groupId],
    };
  return {
    sql: "(assigned_user_id=? OR created_by_user_id=?)",
    params: [identity.id, identity.id],
  };
}
async function authorizedTask(identity: Identity, taskId: string, db: EmailDbRunner = emailDb()) {
  const scope = taskScope(identity);
  const rows = await db.query<TaskRow>(
    `SELECT * FROM artemis_tasks WHERE task_id=? AND deleted_at IS NULL AND ${scope.sql} LIMIT 1`,
    [taskId, ...scope.params],
  );
  if (!rows[0]) throw new Error("Task not found or outside authorized scope");
  return rows[0];
}
async function target(identity: Identity, userId: string | null) {
  if (!userId) return null;
  const users = await scopedUsers(identity);
  const found = users.find((user) => user.user === userId);
  if (!found) throw new Error("Assignee is outside authorized scope");
  if (identity.role === "user" && userId !== identity.id)
    throw new Error("Users may only assign work to themselves");
  return found;
}
const validStatus = (value: string) =>
  ["unassigned", "todo", "in_progress", "blocked", "completed"].includes(value) ? value : "todo";
const validDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid task date");
  return date;
};
async function audit(
  db: EmailDbRunner,
  taskId: string,
  actor: string,
  action: string,
  key: string,
  oldValue: unknown = null,
  newValue: unknown = null,
  metadata: unknown = null,
) {
  await db.execute(
    "INSERT INTO artemis_task_activity (activity_id,idempotency_key,task_id,actor_user_id,action_type,old_value_json,new_value_json,metadata_json) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
    [
      `tact_${randomUUID()}`,
      key,
      taskId,
      actor,
      action,
      oldValue == null ? null : JSON.stringify(oldValue),
      newValue == null ? null : JSON.stringify(newValue),
      metadata == null ? null : JSON.stringify(metadata),
    ],
  );
}
async function notify(
  db: EmailDbRunner,
  event: string,
  taskId: string,
  recipient: string | null,
  actor: string,
  key: string,
  metadata: unknown = null,
) {
  if (!recipient) return;
  await db.execute(
    "INSERT INTO artemis_task_notification_events (notification_event_id,idempotency_key,event_type,task_id,recipient_user_id,actor_user_id,metadata_json) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE notification_event_id=notification_event_id",
    [
      `tnot_${randomUUID()}`,
      key,
      event,
      taskId,
      recipient,
      actor,
      metadata == null ? null : JSON.stringify(metadata),
    ],
  );
}
function applyFilters(where: string[], params: unknown[], filters: TaskFilters) {
  if (filters.search) {
    where.push("MATCH(title,description) AGAINST (? IN BOOLEAN MODE)");
    params.push(`${filters.search.trim()}*`);
  }
  if (filters.assignee === "unassigned") where.push("assigned_user_id IS NULL");
  else if (filters.assignee) {
    where.push("assigned_user_id=?");
    params.push(filters.assignee);
  }
  if (filters.status) {
    where.push("status=?");
    params.push(filters.status);
  }
  if (filters.priority) {
    where.push("priority=?");
    params.push(filters.priority);
  }
  if (filters.projectId) {
    where.push("project_id=?");
    params.push(filters.projectId);
  }
  if (filters.createdBy) {
    where.push("created_by_user_id=?");
    params.push(filters.createdBy);
  }
  if (filters.scheduling === "scheduled") where.push("scheduled_start_at IS NOT NULL");
  if (filters.scheduling === "unscheduled") where.push("scheduled_start_at IS NULL");
  if (filters.due === "overdue") where.push("due_at<NOW() AND status<>'completed'");
  if (filters.due === "today")
    where.push(
      "due_at>=CURRENT_DATE AND due_at<CURRENT_DATE+INTERVAL 1 DAY AND status<>'completed'",
    );
  if (filters.due === "upcoming") where.push("due_at>=NOW() AND status<>'completed'");
  if (filters.due === "none") where.push("due_at IS NULL");
}

export async function listTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const identity = await viewer();
  const scope = taskScope(identity);
  const where = ["deleted_at IS NULL", scope.sql];
  const params = [...scope.params];
  applyFilters(where, params, filters);
  const limit = Math.max(1, Math.min(500, filters.limit ?? 250));
  const offset = Math.max(0, filters.offset ?? 0);
  return (
    await emailDb().query<TaskRow>(
      `SELECT * FROM artemis_tasks WHERE ${where.join(" AND ")} ORDER BY updated_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )
  ).map(mapTask);
}
export async function bootstrapTasks(filters: TaskFilters = {}): Promise<TaskBootstrap> {
  const identity = await viewer();
  const tasks = await listTasks(filters);
  const ids = tasks.map((task) => task.id);
  const users = (await scopedUsers(identity)).map(portal);
  const representsIdentity = (user: PortalUser) => user.id === identity.id || user.alias_ids?.includes(identity.id);
  if (!users.some(representsIdentity))
    users.unshift({
      id: identity.id,
      name: identity.name,
      initials: initials(identity.name),
      role: identity.role,
      title: identity.role,
    });
  if (!ids.length)
    return {
      currentUser: users.find(representsIdentity)!,
      users,
      tasks,
      comments: [],
      attachments: [],
      activity: [],
      projects: [],
      contacts: [],
      storageAvailable: false,
    };
  const marks = ids.map(() => "?").join(",");
  const [comments, attachments, activity] = await Promise.all([
    emailDb().query<CommentRow>(
      `SELECT * FROM artemis_task_comments WHERE deleted_at IS NULL AND task_id IN (${marks}) ORDER BY created_at`,
      ids,
    ),
    emailDb().query<AttachmentRow>(
      `SELECT * FROM artemis_task_attachments WHERE task_id IN (${marks}) ORDER BY created_at`,
      ids,
    ),
    emailDb().query<ActivityRow>(
      `SELECT * FROM artemis_task_activity WHERE task_id IN (${marks}) ORDER BY created_at`,
      ids,
    ),
  ]);
  return {
    currentUser: users.find(representsIdentity)!,
    users,
    tasks,
    comments: comments.map((row) => ({
      id: row.comment_id,
      task_id: row.task_id,
      author_id: row.author_user_id,
      body: row.body,
      created_at: iso(row.created_at)!,
      mentions: json(row.mentions_json, []),
    })),
    attachments: attachments.map((row) => ({
      id: row.attachment_id,
      task_id: row.task_id,
      name: row.file_name,
      kind: "document",
      size_label: row.file_size == null ? "—" : `${row.file_size} B`,
      uploaded_by: row.uploaded_by_user_id,
      created_at: iso(row.created_at)!,
    })),
    activity: activity.map((row) => ({
      id: row.activity_id,
      task_id: row.task_id,
      kind: activityKind(row.action_type),
      actor_id: row.actor_user_id,
      message: activityMessage(row.action_type),
      meta: json(row.metadata_json, undefined),
      created_at: iso(row.created_at)!,
    })),
    projects: [],
    contacts: [],
    storageAvailable: false,
  };
}

export async function createTask(input: TaskDraftInput, key: string) {
  const identity = await viewer();
  if (!input.title.trim()) throw new Error("Task title is required");
  if (!key) throw new Error("Task idempotency key is required");
  if (input.project_id || input.contact_id)
    throw new Error("Project/contact linking is unavailable until Artemis has stable CRM entities");
  const assigned = await target(identity, input.assigned_user_id);
  const taskId = `task_${randomUUID()}`;
  const due = validDate(input.due_at);
  const scheduledStart = validDate(input.scheduled_start_at);
  const scheduledEnd = validDate(input.scheduled_end_at);
  if (scheduledStart && (!scheduledEnd || scheduledEnd <= scheduledStart))
    throw new Error("Task schedule end must follow start");
  if (scheduledStart && !assigned) throw new Error("Scheduled tasks require an assignee");
  const timezone = input.timezone ?? "UTC";
  if (scheduledStart) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(); }
    catch { throw new Error("A valid IANA timezone is required"); }
  }
  await withEmailTransaction(async (db) => {
    await db.execute(
      "INSERT INTO artemis_tasks (task_id,idempotency_key,title,description,status,priority,assigned_user_id,assigned_user_group,created_by_user_id,created_by_user_group,due_at,estimated_duration_minutes,project_id,contact_id,tags_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE task_id=task_id",
      [
        taskId,
        key,
        input.title.trim(),
        input.description.trim(),
        assigned ? validStatus(input.status) : "unassigned",
        input.priority,
        assigned?.user ?? null,
        assigned?.userGroupId ?? null,
        identity.id,
        identity.groupId,
        due,
        input.estimated_duration_minutes,
        input.project_id,
        input.contact_id,
        JSON.stringify(input.tags ?? []),
      ],
    );
    const persisted = (await db.query<TaskRow>("SELECT * FROM artemis_tasks WHERE idempotency_key=? LIMIT 1", [key]))[0];
    if (!persisted) throw new Error("Task was not persisted");
    if (persisted.task_id !== taskId) return;
    await audit(db, taskId, identity.id, "task_created", `${key}:created`, null, {
      title: input.title,
    });
    if (assigned) {
      await audit(db, taskId, identity.id, "task_assigned", `${key}:assigned`, null, {
        assigned_user_id: assigned.user,
      });
      await notify(
        db,
        "task_assigned",
        taskId,
        assigned.user,
        identity.id,
        `${key}:notify:assigned`,
      );
    }
    if (scheduledStart && scheduledEnd && assigned) {
      const eventId = `apt_${randomUUID()}`;
      const conflicts = await db.query<RowDataPacket & { appointment_id:string }>(
        "SELECT appointment_id FROM artemis_appointments WHERE agent_id=? AND start_at<? AND end_at>? AND status<>'cancelled' AND availability_status IN ('busy','tentative','out_of_office') LIMIT 20",
        [assigned.user, scheduledEnd, scheduledStart],
      );
      await db.execute(
        "INSERT INTO artemis_appointments (appointment_id,idempotency_key,agent_id,agent_name,title,description,appointment_type,event_type,start_at,end_at,timezone,status,availability_status,meeting_method,task_id,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [eventId,`${key}:calendar`,assigned.user,assigned.fullName??assigned.user,input.title.trim(),input.description.trim(),"task","task",scheduledStart,scheduledEnd,timezone,"scheduled","busy","other",taskId,identity.id],
      );
      await db.execute("UPDATE artemis_tasks SET scheduled_start_at=?,scheduled_end_at=?,calendar_event_id=? WHERE task_id=?",[scheduledStart,scheduledEnd,eventId,taskId]);
      await audit(db,taskId,identity.id,"task_scheduled",`${key}:scheduled`,null,{start:input.scheduled_start_at,end:input.scheduled_end_at,eventId},{conflict_ids:conflicts.map((row)=>row.appointment_id)});
      await notify(db,"task_scheduled",taskId,assigned.user,identity.id,`${key}:notify:scheduled`,{conflicts:conflicts.length});
    }
  });
  const saved=(await emailDb().query<TaskRow>("SELECT * FROM artemis_tasks WHERE idempotency_key=? LIMIT 1",[key]))[0]!;
  await authorizedTask(identity,saved.task_id);
  return mapTask(saved);
}
export async function updateTask(taskId: string, patch: Partial<TaskDraftInput>, key: string) {
  const identity = await viewer();
  if (patch.project_id || patch.contact_id)
    throw new Error("Project/contact linking is unavailable until Artemis has stable CRM entities");
  return withEmailTransaction(async (db) => {
    const old = await authorizedTask(identity, taskId, db);
    const assigned =
      patch.assigned_user_id === undefined
        ? undefined
        : await target(identity, patch.assigned_user_id);
    const nextAssignee = assigned === undefined ? old.assigned_user_id : (assigned?.user ?? null);
    const nextGroup =
      assigned === undefined ? old.assigned_user_group : (assigned?.userGroupId ?? null);
    if (identity.role === "user" && old.assigned_user_id !== identity.id && old.created_by_user_id !== identity.id)
      throw new Error("Users may only edit tasks they created or that are assigned to them");
    await db.execute(
      "UPDATE artemis_tasks SET title=?,description=?,status=?,priority=?,assigned_user_id=?,assigned_user_group=?,due_at=?,estimated_duration_minutes=?,project_id=?,contact_id=?,tags_json=?,completed_at=? WHERE task_id=?",
      [
        patch.title?.trim() || old.title,
        patch.description === undefined ? old.description : patch.description.trim(),
        assigned === null ? "unassigned" : validStatus(patch.status ?? old.status),
        patch.priority ?? old.priority,
        nextAssignee,
        nextGroup,
        patch.due_at === undefined ? old.due_at : validDate(patch.due_at),
        patch.estimated_duration_minutes === undefined
          ? old.estimated_duration_minutes
          : patch.estimated_duration_minutes,
        patch.project_id === undefined ? old.project_id : patch.project_id,
        patch.contact_id === undefined ? old.contact_id : patch.contact_id,
        patch.tags === undefined ? old.tags_json : JSON.stringify(patch.tags),
        validStatus(patch.status ?? old.status) === "completed" ? new Date() : null,
        taskId,
      ],
    );
    const assignmentChanged = nextAssignee !== old.assigned_user_id;
    const action = assignmentChanged
      ? nextAssignee
        ? old.assigned_user_id
          ? "task_reassigned"
          : "task_assigned"
        : "task_unassigned"
      : patch.status && patch.status !== old.status
        ? patch.status === "completed"
          ? "task_completed"
          : old.status === "completed"
            ? "task_reopened"
            : "status_changed"
        : patch.priority && patch.priority !== old.priority
          ? "priority_changed"
          : "task_updated";
    await audit(db, taskId, identity.id, action, key, mapTask(old), patch);
    if (assignmentChanged && nextAssignee)
      await notify(
        db,
        old.assigned_user_id ? "task_reassigned" : "task_assigned",
        taskId,
        nextAssignee,
        identity.id,
        `${key}:notify`,
      );
    if (action === "task_completed" && nextAssignee)
      await notify(db, "task_completed", taskId, nextAssignee, identity.id, `${key}:notify:completed`);
    return mapTask(
      (await db.query<TaskRow>("SELECT * FROM artemis_tasks WHERE task_id=?", [taskId]))[0]!,
    );
  });
}
export async function deleteTask(taskId: string, key: string) {
  const identity = await viewer();
  if (identity.role !== "admin") throw new Error("Only administrators may delete tasks");
  await withEmailTransaction(async (db) => {
    const old = await authorizedTask(identity, taskId, db);
    if (old.calendar_event_id)
      await db.execute(
        "UPDATE artemis_appointments SET status='cancelled' WHERE appointment_id=? AND task_id=?",
        [old.calendar_event_id, taskId],
      );
    await audit(db, taskId, identity.id, "task_deleted", key, mapTask(old), null);
    await db.execute(
      "UPDATE artemis_tasks SET deleted_at=NOW(3),calendar_event_id=NULL,scheduled_start_at=NULL,scheduled_end_at=NULL WHERE task_id=?",
      [taskId],
    );
  });
}
export async function addComment(taskId: string, body: string, key: string) {
  const identity = await viewer();
  if (!body.trim()) throw new Error("Comment cannot be empty");
  const users = await scopedUsers(identity);
  const mentions = users
    .filter((user) =>
      body.toLowerCase().includes(`@${(user.fullName ?? user.user).split(" ")[0]!.toLowerCase()}`),
    )
    .map((user) => user.user);
  const id = `tcmt_${randomUUID()}`;
  await withEmailTransaction(async (db) => {
    const task = await authorizedTask(identity, taskId, db);
    await db.execute(
      "INSERT INTO artemis_task_comments (comment_id,task_id,author_user_id,body,mentions_json) VALUES (?,?,?,?,?)",
      [id, taskId, identity.id, body.trim(), JSON.stringify(mentions)],
    );
    await audit(db, taskId, identity.id, "comment_added", key, null, { comment_id: id, mentions });
    for (const recipient of new Set(mentions))
      await notify(
        db,
        "task_mentioned",
        taskId,
        recipient,
        identity.id,
        `${key}:mention:${recipient}`,
      );
    if (task.assigned_user_id && task.assigned_user_id !== identity.id)
      await notify(db, "task_commented", taskId, task.assigned_user_id, identity.id, `${key}:commented`);
  });
  return {
    id,
    task_id: taskId,
    author_id: identity.id,
    body: body.trim(),
    created_at: new Date().toISOString(),
    mentions,
  };
}

/** Metadata registration boundary for a future allowlisted storage adapter. */
export async function addAttachmentMetadata(taskId:string,input:{fileName:string;storageKey:string;mimeType:string|null;fileSize:number|null},key:string){
  const identity=await viewer();
  if(!input.storageKey.trim())throw new Error("A verified task storage key is required");
  const attachmentId=`tatt_${randomUUID()}`;
  await withEmailTransaction(async(db)=>{await authorizedTask(identity,taskId,db);await db.execute("INSERT INTO artemis_task_attachments (attachment_id,task_id,uploaded_by_user_id,file_name,storage_key,mime_type,file_size) VALUES (?,?,?,?,?,?,?)",[attachmentId,taskId,identity.id,input.fileName.slice(0,255),input.storageKey.slice(0,1024),input.mimeType?.slice(0,150)??null,input.fileSize]);await audit(db,taskId,identity.id,"attachment_added",key,null,{attachment_id:attachmentId,storage_key:input.storageKey})});
  return attachmentId;
}

/** Idempotent hook for a later scheduler/worker; this does not send any channel directly. */
export async function emitDueTaskNotifications(now=new Date()){
  const rows=await emailDb().query<TaskRow>("SELECT * FROM artemis_tasks WHERE deleted_at IS NULL AND assigned_user_id IS NOT NULL AND status<>'completed' AND due_at IS NOT NULL AND due_at<=?",[new Date(now.getTime()+24*60*60*1000)]);
  await withEmailTransaction(async(db)=>{for(const task of rows){const due=new Date(task.due_at!);const event=due<now?"task_overdue":"task_due_soon";await notify(db,event,task.task_id,task.assigned_user_id,"system",`${task.task_id}:${event}:${due.toISOString().slice(0,10)}`,{due_at:due.toISOString()})}});
  return rows.length;
}

export async function scheduleTask(
  taskId: string,
  input: { start: string; end: string; assigned_user_id?: string | null; timezone: string },
  key: string,
) {
  const identity = await viewer();
  const start = validDate(input.start)!;
  const end = validDate(input.end)!;
  if (end <= start) throw new Error("Task schedule end must follow start");
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: input.timezone }).format();
  } catch {
    throw new Error("A valid IANA timezone is required");
  }
  return withEmailTransaction(async (db) => {
    const old = await authorizedTask(identity, taskId, db);
    const assigned = await target(
      identity,
      input.assigned_user_id === undefined ? old.assigned_user_id : input.assigned_user_id,
    );
    if (!assigned) throw new Error("Scheduled tasks require an assignee");
    if (identity.role === "user" && assigned.user !== identity.id)
      throw new Error("Users may only schedule their own tasks");
    const conflicts = await db.query<RowDataPacket & { appointment_id: string }>(
      "SELECT appointment_id FROM artemis_appointments WHERE agent_id=? AND start_at<? AND end_at>? AND status<>'cancelled' AND availability_status IN ('busy','tentative','out_of_office') AND (? IS NULL OR appointment_id<>?) LIMIT 20",
      [assigned.user, end, start, old.calendar_event_id, old.calendar_event_id],
    );
    let eventId = old.calendar_event_id;
    const action = eventId ? "task_rescheduled" : "task_scheduled";
    if (eventId) {
      const result = await db.execute(
        "UPDATE artemis_appointments SET title=?,description=?,agent_id=?,agent_name=?,start_at=?,end_at=?,timezone=?,status='scheduled',availability_status='busy',task_id=? WHERE appointment_id=? AND task_id=?",
        [
          old.title,
          old.description,
          assigned.user,
          assigned.fullName ?? assigned.user,
          start,
          end,
          input.timezone,
          taskId,
          eventId,
          taskId,
        ],
      );
      if (!result.affectedRows) eventId = null;
    }
    if (!eventId) {
      eventId = `apt_${randomUUID()}`;
      await db.execute(
        "INSERT INTO artemis_appointments (appointment_id,idempotency_key,agent_id,agent_name,title,description,appointment_type,event_type,start_at,end_at,timezone,status,availability_status,meeting_method,task_id,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [
          eventId,
          `${key}:calendar`,
          assigned.user,
          assigned.fullName ?? assigned.user,
          old.title,
          old.description,
          "task",
          "task",
          start,
          end,
          input.timezone,
          "scheduled",
          "busy",
          "other",
          taskId,
          identity.id,
        ],
      );
    }
    await db.execute(
      "UPDATE artemis_tasks SET assigned_user_id=?,assigned_user_group=?,status=IF(status='unassigned','todo',status),scheduled_start_at=?,scheduled_end_at=?,calendar_event_id=? WHERE task_id=?",
      [assigned.user, assigned.userGroupId, start, end, eventId, taskId],
    );
    await audit(
      db,
      taskId,
      identity.id,
      action,
      key,
      { start: iso(old.scheduled_start_at), end: iso(old.scheduled_end_at) },
      { start: input.start, end: input.end, eventId },
      { conflict_ids: conflicts.map((row) => row.appointment_id) },
    );
    await notify(db, action, taskId, assigned.user, identity.id, `${key}:notify`, {
      conflicts: conflicts.length,
    });
    return {
      task: mapTask(
        (await db.query<TaskRow>("SELECT * FROM artemis_tasks WHERE task_id=?", [taskId]))[0]!,
      ),
      conflicts: conflicts.map((row) => row.appointment_id),
    };
  });
}
export async function unscheduleTask(taskId: string, key: string) {
  const identity = await viewer();
  return withEmailTransaction(async (db) => {
    const old = await authorizedTask(identity, taskId, db);
    if (identity.role === "user" && old.assigned_user_id !== identity.id)
      throw new Error("Users may only unschedule their own tasks");
    if (old.calendar_event_id)
      await db.execute(
        "UPDATE artemis_appointments SET status='cancelled' WHERE appointment_id=? AND task_id=?",
        [old.calendar_event_id, taskId],
      );
    await db.execute(
      "UPDATE artemis_tasks SET calendar_event_id=NULL,scheduled_start_at=NULL,scheduled_end_at=NULL WHERE task_id=?",
      [taskId],
    );
    await audit(
      db,
      taskId,
      identity.id,
      "task_unscheduled",
      key,
      { eventId: old.calendar_event_id },
      null,
    );
    return mapTask(
      (await db.query<TaskRow>("SELECT * FROM artemis_tasks WHERE task_id=?", [taskId]))[0]!,
    );
  });
}
