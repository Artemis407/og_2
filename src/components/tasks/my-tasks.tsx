import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, LayoutGrid, List, Plus } from "lucide-react";

import { PageHeader } from "@/components/admin/module-primitives";
import { cn } from "@/lib/utils";
import {
  EMPTY_FILTERS,
  filterTasks,
  formatSlot,
  useTasks,
  type TaskFilterState,
} from "@/lib/tasks/store";
import {
  TASK_STATUSES,
  isCompleted,
  isDueToday,
  isOverdue,
  type Task,
} from "@/lib/tasks/types";
import { TaskBoard } from "./task-board";
import { TaskCard } from "./task-card";
import { TaskDetailsDrawer } from "./task-details-drawer";
import { TaskFilters } from "./task-filters";
import { TaskFormDialog } from "./task-form-dialog";
import { TaskList } from "./task-list";
import { TaskScheduleDialog } from "./task-schedule-dialog";

type MyView = "board" | "list" | "scheduled" | "completed";
let myTasksView:MyView="list";

/** Personal task workspace for the signed-in user. */
export function MyTasks() {
  const { tasks, currentUser, setStatus, loading, error } = useTasks();
  const [view, setViewState] = useState<MyView>(()=>myTasksView);
  const setView=(next:MyView)=>{myTasksView=next;setViewState(next)};
  const [filters, setFilters] = useState<TaskFilterState>(EMPTY_FILTERS);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [scheduling, setScheduling] = useState<Task | null>(null);

  const mine = useMemo(
    () => tasks.filter((t) => t.assigned_user_id === currentUser.id),
    [currentUser.id, tasks],
  );
  const visible = useMemo(() => filterTasks(mine, filters), [filters, mine]);
  const openTask = tasks.find((t) => t.id === openTaskId) ?? null;

  const dueToday = mine.filter((t) => isDueToday(t));
  const overdue = mine.filter((t) => isOverdue(t));
  const upcoming = mine.filter(
    (t) => t.due_at && !isCompleted(t) && !isOverdue(t) && !isDueToday(t),
  );
  const inProgress = mine.filter((t) => t.status === "in_progress");
  const completed = mine.filter((t) => isCompleted(t));
  const scheduled = mine
    .filter((t) => t.scheduled_start_at && !isCompleted(t))
    .sort(
      (a, b) =>
        new Date(a.scheduled_start_at as string).getTime() -
        new Date(b.scheduled_start_at as string).getTime(),
    );
  const unscheduled = mine.filter((t) => !t.scheduled_start_at && !isCompleted(t));

  // My Tasks never shows the management-only Unassigned inbox column.
  const myStatuses = TASK_STATUSES.filter((s) => !s.managementOnly);

  if (loading) return <p className="py-16 text-center text-[12.5px] text-cc-muted">Loading your tasks…</p>;
  if (error) return <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-[12.5px] text-red-300">{error}</div>;

  return (
    <>
      <PageHeader
        title="My Tasks"
        description={`${currentUser.name} · ${currentUser.title}. Everything assigned to you, plus the personal work you create for yourself.`}
        actions={
          <div className="flex items-center gap-2">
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
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Summary label="Due today" value={dueToday.length} tone="violet" />
        <Summary label="Upcoming" value={upcoming.length} tone="muted" />
        <Summary label="Overdue" value={overdue.length} tone="danger" />
        <Summary label="In progress" value={inProgress.length} tone="cyan" />
        <Summary label="Completed" value={completed.length} tone="green" />
      </div>

      <section className="cc-panel mt-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <TaskFilters filters={filters} onChange={setFilters} showAssignee={false} />
          <div className="ml-auto flex items-center gap-1 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 p-0.5">
            <Tab active={view === "list"} onClick={() => setView("list")} icon={<List className="size-3.5" />}>
              List
            </Tab>
            <Tab active={view === "board"} onClick={() => setView("board")} icon={<LayoutGrid className="size-3.5" />}>
              Board
            </Tab>
            <Tab
              active={view === "scheduled"}
              onClick={() => setView("scheduled")}
              icon={<CalendarClock className="size-3.5" />}
            >
              Scheduled
            </Tab>
            <Tab
              active={view === "completed"}
              onClick={() => setView("completed")}
              icon={<CheckCircle2 className="size-3.5" />}
            >
              Completed
            </Tab>
          </div>
        </div>

        <div className="mt-4">
          {view === "board" ? (
            <TaskBoard
              statuses={myStatuses}
              tasks={visible.filter((t) => t.status !== "unassigned")}
              onOpen={(t) => setOpenTaskId(t.id)}
              onMove={(id, status) => setStatus(id, status)}
              showAssignee={false}
              emptyHint="Nothing here yet."
            />
          ) : null}

          {view === "list" ? <TaskList tasks={visible} onOpen={(t) => setOpenTaskId(t.id)} /> : null}

          {view === "scheduled" ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-cc-text">
                  On the calendar
                </h3>
                <div className="space-y-2">
                  {scheduled.map((task) => (
                    <div key={task.id} className="space-y-1">
                      <p className="text-[11px] text-cc-violet">
                        {formatSlot(task.scheduled_start_at as string, task.scheduled_end_at)}
                      </p>
                      <TaskCard task={task} onOpen={(t) => setOpenTaskId(t.id)} showAssignee={false} />
                    </div>
                  ))}
                  {scheduled.length === 0 ? (
                    <p className="text-[12px] text-cc-muted">No scheduled time blocks yet.</p>
                  ) : null}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-cc-text">
                  Needs a time block
                </h3>
                <div className="space-y-2">
                  {unscheduled.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onOpen={(t) => setOpenTaskId(t.id)}
                      showAssignee={false}
                    />
                  ))}
                  {unscheduled.length === 0 ? (
                    <p className="text-[12px] text-cc-muted">Everything is scheduled.</p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {view === "completed" ? (
            <TaskList tasks={completed} onOpen={(t) => setOpenTaskId(t.id)} />
          ) : null}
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
        defaultAssignee={currentUser.id}
      />

      <TaskScheduleDialog
        open={Boolean(scheduling)}
        onOpenChange={(open) => !open && setScheduling(null)}
        task={scheduling}
      />
    </>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "violet" | "muted" | "danger" | "cyan" | "green";
}) {
  return (
    <div
      className={cn(
        "rounded-[12px] border bg-cc-panel p-3.5",
        tone === "danger" && value > 0 ? "border-red-500/30" : "border-cc-border-soft",
      )}
    >
      <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-cc-muted">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-[22px] font-semibold tracking-[-0.02em]",
          tone === "danger" && value > 0
            ? "text-red-400"
            : tone === "violet"
              ? "text-cc-violet"
              : tone === "cyan"
                ? "text-cc-cyan"
                : tone === "green"
                  ? "text-cc-green"
                  : "text-cc-text",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function Tab({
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
