import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Inbox, LayoutGrid, List, Plus } from "lucide-react";

import { PageHeader, StatCards } from "@/components/admin/module-primitives";
import { cn } from "@/lib/utils";
import {
  EMPTY_FILTERS,
  filterTasks,
  scopeTasks,
  useTasks,
  type TaskFilterState,
} from "@/lib/tasks/store";
import { TASK_STATUSES, can, isCompleted, isOverdue, type Task } from "@/lib/tasks/types";
import { TaskBoard } from "./task-board";
import { TaskDetailsDrawer } from "./task-details-drawer";
import { TaskAssigneeRail, TaskFilters } from "./task-filters";
import { TaskFormDialog } from "./task-form-dialog";
import { TaskList } from "./task-list";
import { TaskScheduleDialog } from "./task-schedule-dialog";

/**
 * Management Task Board — the administrative task command center.
 *
 * Uses the same store, card and drawer as My Tasks; the only difference is
 * scope (company / team) and the presence of the Unassigned inbox column.
 */
export function ManagementTasks() {
  const { tasks, users, currentUser, role, setStatus, assignTask, updateTask, loading, error } = useTasks();
  const [filters, setFilters] = useState<TaskFilterState>(EMPTY_FILTERS);
  const [view, setViewState] = useState<ManagementView>(()=>managementView);
  const setView=(next:ManagementView)=>{managementView=next;setViewState(next)};
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [scheduling, setScheduling] = useState<Task | null>(null);

  const scoped = useMemo(() => scopeTasks(tasks, currentUser, users), [currentUser, tasks, users]);
  const visible = useMemo(() => filterTasks(scoped, filters), [filters, scoped]);
  const openTask = tasks.find((t) => t.id === openTaskId) ?? null;

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: scoped.length, unassigned: 0 };
    for (const user of users) map[user.id] = 0;
    for (const task of scoped) {
      if (!task.assigned_user_id) map.unassigned += 1;
      else map[task.assigned_user_id] = (map[task.assigned_user_id] ?? 0) + 1;
    }
    return map;
  }, [scoped, users]);

  const unassignedCount = counts.unassigned;
  const overdueCount = scoped.filter((t) => isOverdue(t)).length;
  const activeCount = scoped.filter((t) => !isCompleted(t)).length;
  const scheduledCount = scoped.filter((t) => t.scheduled_start_at && !isCompleted(t)).length;

  const mayCreate = can(role, "task.create");
  const mayAssign=can(role,"task.assign.any")||can(role,"task.assign.team");
  const viewTasks=view==="scheduled"?visible.filter((task)=>task.scheduled_start_at&&!isCompleted(task)):view==="completed"?visible.filter(isCompleted):visible;

  if (loading) return <p className="py-16 text-center text-[12.5px] text-cc-muted">Loading task management…</p>;
  if (error) return <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[12.5px] text-red-300">{error}</div>;

  return (
    <>
      <PageHeader
        title="Task Management"
        description={
          role === "admin"
            ? "Company-wide task command center: create work without assigning it, route it to a person, schedule it, and track every status change."
            : "Your team's task command center: assign, reassign and schedule work across the people you manage."
        }
        actions={
          <div className="flex items-center gap-2">
            {mayCreate ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-[10px] border border-cc-violet/40 bg-cc-violet/20 px-3.5 py-2 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/30"
              >
                <Plus className="size-4" /> Add Task
              </button>
            ) : null}
          </div>
        }
      />

      <StatCards
        items={[
          { label: "Unassigned inbox", value: String(unassignedCount), hint: "Waiting to be routed" },
          { label: "Active tasks", value: String(activeCount), hint: "Not yet completed" },
          { label: "Overdue", value: String(overdueCount), hint: "Past due, still open" },
          { label: "Scheduled", value: String(scheduledCount), hint: "On the Artemis calendar" },
        ]}
      />

      <section className="cc-panel mt-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <TaskFilters filters={filters} onChange={setFilters} />
          <div className="ml-auto flex items-center gap-1 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 p-0.5">
            <ViewTab active={view === "list"} onClick={() => setView("list")} icon={<List className="size-3.5" />}>
              List
            </ViewTab>
            <ViewTab active={view === "board"} onClick={() => setView("board")} icon={<LayoutGrid className="size-3.5" />}>
              Board
            </ViewTab>
            <ViewTab active={view === "scheduled"} onClick={() => setView("scheduled")} icon={<CalendarClock className="size-3.5" />}>Scheduled</ViewTab>
            <ViewTab active={view === "completed"} onClick={() => setView("completed")} icon={<CheckCircle2 className="size-3.5" />}>Completed</ViewTab>
          </div>
        </div>

        <div className="mt-3 border-t border-cc-border-soft pt-3">
          <TaskAssigneeRail
            value={filters.assignee}
            onChange={(assignee) => setFilters((f) => ({ ...f, assignee }))}
            counts={counts}
          />
        </div>

        {unassignedCount > 0 && filters.assignee === "all" ? (
          <p className="mt-3 inline-flex items-center gap-2 rounded-[10px] border border-cc-amber/25 bg-cc-amber/[0.07] px-3 py-1.5 text-[11.5px] text-cc-amber">
            <Inbox className="size-3.5" />
            {unassignedCount} task{unassignedCount === 1 ? "" : "s"} in the company inbox — drag onto
            a status column or open one to assign it.
          </p>
        ) : null}

        <div className="mt-4">
          {view === "board" ? (
            <TaskBoard
              statuses={TASK_STATUSES}
              tasks={viewTasks}
              onOpen={(t) => setOpenTaskId(t.id)}
              onMove={(id, status) =>
                status === "unassigned" ? assignTask(id, null) : setStatus(id, status)
              }
            />
          ) : <TaskList tasks={viewTasks} onOpen={(t) => setOpenTaskId(t.id)} showAssignee onAssign={mayAssign?assignTask:undefined} onProject={mayAssign?(id,project_id)=>updateTask(id,{project_id}):undefined}/>} 
        </div>
      </section>

      <TaskDetailsDrawer
        task={openTask}
        onOpenChange={(open) => !open && setOpenTaskId(null)}
        onEdit={(task) => {
          setEditing(task);
          setFormOpen(true);
        }}
        onSchedule={(task) => setScheduling(task)}
      />

      <TaskFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        task={editing}
      />

      <TaskScheduleDialog
        open={Boolean(scheduling)}
        onOpenChange={(open) => !open && setScheduling(null)}
        task={scheduling}
      />
    </>
  );
}

type ManagementView="list"|"board"|"scheduled"|"completed";
let managementView:ManagementView="list";

function ViewTab({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] transition-colors",
        active ? "bg-cc-violet/18 text-cc-text" : "text-cc-muted hover:text-cc-text",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
