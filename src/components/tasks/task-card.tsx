import { Calendar, CalendarOff, Clock, MessageSquare, Paperclip, Timer, Briefcase } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatDate, formatSlot, useTasks } from "@/lib/tasks/store";
import { durationLabel, isCompleted, isOverdue, type Task } from "@/lib/tasks/types";
import { MetaChip, PriorityChip, UserAvatar } from "./task-primitives";

/**
 * Single task card, shared by the Management board and My Tasks.
 *
 * Drag data uses `text/artemis-task-id` so a future calendar drop target can
 * accept the same payload without changing this component.
 */
export const TASK_DRAG_TYPE = "text/artemis-task-id";

export function TaskCard({
  task,
  onOpen,
  showAssignee = true,
  dragging = false,
  draggable = true,
}: {
  task: Task;
  onOpen: (task: Task) => void;
  showAssignee?: boolean;
  dragging?: boolean;
  draggable?: boolean;
}) {
  const { comments, attachments } = useTasks();
  const commentCount = comments.filter((c) => c.task_id === task.id).length;
  const attachmentCount = attachments.filter((a) => a.task_id === task.id).length;
  const overdue = isOverdue(task);
  const done = isCompleted(task);

  return (
    <article
      role="button"
      tabIndex={0}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(task);
        }
      }}
      className={cn(
        "group cursor-pointer rounded-[12px] border border-cc-border-soft bg-cc-panel p-3 text-left outline-none transition-[border-color,transform,box-shadow] duration-200",
        "hover:-translate-y-[1px] hover:border-cc-violet/35 hover:shadow-[0_10px_28px_-18px_rgba(139,92,246,0.55)]",
        "focus-visible:border-cc-violet/50 focus-visible:ring-1 focus-visible:ring-cc-violet/40",
        dragging && "opacity-40",
        done && "opacity-70",
      )}
    >
      <div className="flex items-start gap-2">
        <h4
          className={cn(
            "min-w-0 flex-1 text-[12.5px] font-medium leading-snug text-cc-text",
            done && "line-through decoration-cc-muted/60",
          )}
        >
          {task.title}
        </h4>
        {showAssignee ? <UserAvatar userId={task.assigned_user_id} /> : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PriorityChip priority={task.priority} />
        {task.due_at ? (
          <MetaChip icon={<Clock className="size-3" />} tone={overdue ? "danger" : "muted"}>
            {overdue ? "Overdue · " : ""}
            {formatDate(task.due_at)}
          </MetaChip>
        ) : null}
        {task.estimated_duration_minutes ? (
          <MetaChip icon={<Timer className="size-3" />}>
            {durationLabel(task.estimated_duration_minutes)}
          </MetaChip>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {task.scheduled_start_at ? (
          <MetaChip icon={<Calendar className="size-3" />} tone="violet">
            {formatSlot(task.scheduled_start_at, task.scheduled_end_at)}
          </MetaChip>
        ) : (
          <MetaChip icon={<CalendarOff className="size-3" />}>Unscheduled</MetaChip>
        )}
        {task.project_label || task.contact_label ? (
          <MetaChip icon={<Briefcase className="size-3" />}>
            {task.project_label ?? task.contact_label}
          </MetaChip>
        ) : null}
      </div>

      {commentCount || attachmentCount || task.tags.length ? (
        <div className="mt-2.5 flex items-center gap-3 border-t border-cc-border-soft pt-2 text-[10.5px] text-cc-muted">
          {task.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="truncate">
              #{tag}
            </span>
          ))}
          <span className="ml-auto flex items-center gap-2.5">
            {commentCount ? (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3" /> {commentCount}
              </span>
            ) : null}
            {attachmentCount ? (
              <span className="inline-flex items-center gap-1">
                <Paperclip className="size-3" /> {attachmentCount}
              </span>
            ) : null}
          </span>
        </div>
      ) : null}
    </article>
  );
}
