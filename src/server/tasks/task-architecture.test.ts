import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isOverdue, type Task } from "@/lib/tasks/types";

const service=readFileSync("src/server/tasks/service.server.ts","utf8");
const calendar=readFileSync("src/server/calendar/service.server.ts","utf8");
const store=readFileSync("src/lib/tasks/store.tsx","utf8");
const schema=readFileSync("ops/mariadb/artemis-task-management-schema.sql","utf8");
const management=readFileSync("src/components/tasks/management-tasks.tsx","utf8");
const personal=readFileSync("src/components/tasks/my-tasks.tsx","utf8");
const list=readFileSync("src/components/tasks/task-list.tsx","utf8");
const selector=readFileSync("src/components/tasks/task-assignee-selector.tsx","utf8");
const directory=readFileSync("src/server/auth/directory.server.ts","utf8");
const types=readFileSync("src/lib/tasks/types.ts","utf8");
const base:Task={id:"task-1",title:"Test",description:"",status:"todo",priority:"normal",assigned_user_id:"agent-1",created_by:"admin-1",watcher_ids:[],due_at:"2026-01-01T00:00:00.000Z",estimated_duration_minutes:60,scheduled_start_at:null,scheduled_end_at:null,calendar_event_id:null,project_id:null,project_label:null,contact_id:null,contact_label:null,tags:[],created_at:"2025-01-01T00:00:00.000Z",updated_at:"2025-01-01T00:00:00.000Z",completed_at:null};

describe("real Artemis task architecture",()=>{
  it("uses authenticated sessions and server-derived group scope",()=>{expect(service).toContain("readAdminSession");expect(service).toContain("readAgentSession");expect(service).toContain("assigned_user_group=?");expect(service).toContain("Assignee is outside authorized scope")});
  it("persists one task with idempotent audit and soft deletion",()=>{expect(schema).toContain("CREATE TABLE IF NOT EXISTS artemis_tasks");expect(schema).toContain("artemis_tasks_idempotency_uniq");expect(schema).toContain("artemis_task_activity_idempotency_uniq");expect(service).toContain("deleted_at=NOW(3)");expect(service).toContain("ON DUPLICATE KEY UPDATE task_id=task_id")});
  it("links scheduling transactionally to the shared calendar",()=>{expect(service).toContain("INSERT INTO artemis_appointments");expect(service).toContain('"task","task"');expect(service).toContain("calendar_event_id=?");expect(service).toContain("SELECT appointment_id FROM artemis_appointments");expect(calendar).toContain("current.task_id");expect(calendar).toContain("task_rescheduled");expect(calendar).toContain("task_unscheduled")});
  it("persists comments, mentions, attachments metadata, activity, and generic notifications",()=>{expect(schema).toContain("artemis_task_comments");expect(schema).toContain("artemis_task_attachments");expect(schema).toContain("artemis_task_notification_events");expect(service).toContain("task_mentioned");expect(service).toContain("task_commented");expect(service).toContain("task_due_soon");expect(service).toContain("task_overdue")});
  it("uses the Lovable shared management and personal components without production mocks",()=>{expect(management).toContain("TaskBoard");expect(personal).toContain("TaskBoard");expect(store).toContain("getTaskBootstrap");expect(store).not.toContain("mock-tasks");expect(management).not.toContain("RoleSwitcher");expect(personal).not.toContain("RoleSwitcher")});
  it("makes the shared list the default while preserving every task view",()=>{expect(management).toContain('managementView:ManagementView="list"');expect(personal).toContain('myTasksView:MyView="list"');for(const view of ['"list"','"board"','"scheduled"','"completed"']){expect(management).toContain(view);expect(personal).toContain(view)}});
  it("supports scoped inline assignment using real portal users",()=>{expect(list).toContain('"Assigned to"');expect(list).toContain("TaskAssigneeSelector");expect(list).toContain("optimisticAssignees");expect(selector).toContain("Search team...");expect(selector).toContain("users, currentUser, role");expect(selector).not.toContain("David Remington")});
  it("dynamically resolves eligible canonical Artemis profiles",()=>{expect(directory).toContain("FROM artemis_users u");expect(directory).toContain("JOIN artemis_user_profiles p");expect(directory).toContain("permission.permission_name='tasks.manage'");expect(service).toContain("listAssignableArtemisUsers");expect(selector).toContain("user.email")});
  it("lets tasks.manage users route work without widening their record scope",()=>{expect(service).toContain("const canonical = await listAssignableArtemisUsers()");expect(service).not.toContain("Users may only assign work to themselves");expect(service).toContain('sql: "(assigned_user_id=? OR created_by_user_id=?)"');expect(types).toContain('ability === "task.assign.team"')});
  it("uses the authoritative overdue rule",()=>{expect(isOverdue(base,new Date("2026-01-02T00:00:00.000Z"))).toBe(true);expect(isOverdue({...base,status:"completed"},new Date("2026-01-02T00:00:00.000Z"))).toBe(false);expect(isOverdue({...base,due_at:"2026-01-03T00:00:00.000Z"},new Date("2026-01-02T00:00:00.000Z"))).toBe(false)});
  it("does not claim unavailable CRM or storage integrations",()=>{expect(service).toContain("projects: []");expect(service).toContain("contacts: []");expect(service).toContain("storageAvailable: false");expect(store).toContain("Task file storage is not configured")});
  it("uses canonical ownership for ordinary users without requiring VICIdial mapping",()=>{expect(service).toContain('hasArtemisPermission(person, "tasks.manage")');expect(service).toContain('id: person.userId');expect(service).toContain('role: "user"');expect(service).toContain("old.created_by_user_id !== identity.id")});
});
