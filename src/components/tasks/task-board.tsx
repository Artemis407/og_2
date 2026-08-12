import { useState } from "react";

import { cn } from "@/lib/utils";
import { statusDef, type Task, type TaskStatusDef } from "@/lib/tasks/types";
import { TASK_DRAG_TYPE, TaskCard } from "./task-card";
import { statusAccentBg } from "./task-primitives";

/**
 * Status board. Columns are derived from the status registry, so adding a
 * status never requires touching this file.
 */
export function TaskBoard({
  statuses,
  tasks,
  onOpen,
  onMove,
  showAssignee = true,
  emptyHint,
}: {
  statuses: TaskStatusDef[];
  tasks: Task[];
  onOpen: (task: Task) => void;
  onMove: (taskId: string, status: string) => void;
  showAssignee?: boolean;
  emptyHint?: string;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<string | null>(null);

  return (
    <div
      className="flex gap-3 overflow-x-auto pb-2"
      onDragEnd={() => {
        setDraggingId(null);
        setOverStatus(null);
      }}
    >
      {statuses.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status.id);
        const active = overStatus === status.id;
        return (
          <section
            key={status.id}
            aria-label={status.label}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setOverStatus(status.id);
            }}
            onDragLeave={() => setOverStatus((s) => (s === status.id ? null : s))}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData(TASK_DRAG_TYPE) || e.dataTransfer.getData("text/plain");
              if (id) onMove(id, status.id);
              setDraggingId(null);
              setOverStatus(null);
            }}
            className={cn(
              "flex w-[268px] shrink-0 flex-col rounded-[14px] border bg-cc-bg-2/60 transition-colors duration-200",
              active ? "border-cc-violet/45 bg-cc-violet/[0.06]" : "border-cc-border-soft",
            )}
          >
            <header className="flex items-center gap-2 px-3 py-2.5">
              <span className={cn("size-1.5 rounded-full", statusAccentBg(status.accent))} />
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cc-text">
                {status.label}
              </h3>
              <span className="ml-auto rounded-full border border-cc-border-soft bg-cc-panel-2 px-1.5 text-[10.5px] text-cc-muted">
                {columnTasks.length}
              </span>
            </header>

            <div className="flex min-h-[180px] flex-1 flex-col gap-2 px-2.5 pb-3">
              {columnTasks.map((task) => (
                <div key={task.id} onDragStart={() => setDraggingId(task.id)}>
                  <TaskCard
                    task={task}
                    onOpen={onOpen}
                    showAssignee={showAssignee}
                    dragging={draggingId === task.id}
                  />
                </div>
              ))}

              {columnTasks.length === 0 ? (
                <p className="mt-6 px-2 text-center text-[11.5px] leading-relaxed text-cc-muted/80">
                  {emptyHint ?? `Drop a task here to move it to ${statusDef(status.id).label}.`}
                </p>
              ) : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
