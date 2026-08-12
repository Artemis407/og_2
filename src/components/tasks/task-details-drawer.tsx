import { useState } from "react";
import {
  CalendarClock,
  Check,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Pencil,
  Send,
  Sheet as SheetIcon,
  Trash2,
  UserCog,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { userById } from "@/lib/tasks/directory";
import { formatDateTime, formatSlot, relativeTime, useTasks } from "@/lib/tasks/store";
import {
  can,
  durationLabel,
  isCompleted,
  isOverdue,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskAttachment,
  type TaskPriority,
} from "@/lib/tasks/types";
import { TaskAssigneeSelector } from "./task-assignee-selector";
import { FieldLabel, PriorityChip, StatusChip, UserAvatar } from "./task-primitives";

const ATTACHMENT_ICON: Record<TaskAttachment["kind"], typeof FileText> = {
  pdf: FileText,
  image: ImageIcon,
  document: FileText,
  spreadsheet: SheetIcon,
};

/**
 * Right-side task detail drawer. Opened from any board or list without leaving
 * the page.
 */
export function TaskDetailsDrawer({
  task,
  onOpenChange,
  onEdit,
  onSchedule,
}: {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (task: Task) => void;
  onSchedule: (task: Task) => void;
}) {
  const {
    role,
    currentUser,
    comments,
    attachments,
    activity,
    assignTask,
    setStatus,
    setPriority,
    completeTask,
    deleteTask,
    addComment,
  } = useTasks();
  const [comment, setComment] = useState("");
  const [commentSaving, setCommentSaving] = useState(false);

  if (!task) return null;

  const taskComments = comments.filter((c) => c.task_id === task.id);
  const taskAttachments = attachments.filter((a) => a.task_id === task.id);
  const taskActivity = [...activity.filter((a) => a.task_id === task.id)].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const done = isCompleted(task);
  const overdue = isOverdue(task);
  const mayAssign = can(role, "task.assign.any") || can(role, "task.assign.team");
  const mayDelete = can(role, "task.delete");
  const mayEdit = can(role, "task.edit");

  return (
    <Sheet open={Boolean(task)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="cc-root flex w-full flex-col gap-0 overflow-y-auto border-cc-border-soft bg-cc-bg p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="space-y-2 border-b border-cc-border-soft p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusChip status={task.status} />
            <PriorityChip priority={task.priority} />
            {overdue ? (
              <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-red-400">
                Overdue
              </span>
            ) : null}
            <span className="ml-auto text-[10.5px] text-cc-muted">{task.id}</span>
          </div>
          <SheetTitle className="text-[17px] leading-snug tracking-[-0.01em] text-cc-text">
            {task.title}
          </SheetTitle>
          <SheetDescription className="text-[12px] text-cc-muted">
            Created by {userById(task.created_by)?.name ?? "—"} ·{" "}
            {formatDateTime(task.created_at)} · Updated {relativeTime(task.updated_at)}
          </SheetDescription>
        </SheetHeader>

        {/* actions */}
        <div className="flex flex-wrap gap-2 border-b border-cc-border-soft px-5 py-3">
          {mayEdit ? (
            <ActionButton icon={<Pencil className="size-3.5" />} onClick={() => onEdit(task)}>
              Edit
            </ActionButton>
          ) : null}
          <ActionButton icon={<CalendarClock className="size-3.5" />} onClick={() => onSchedule(task)}>
            {task.scheduled_start_at ? "Reschedule" : "Schedule"}
          </ActionButton>
          {!done ? (
            <ActionButton
              primary
              icon={<Check className="size-3.5" />}
              onClick={() => completeTask(task.id)}
            >
              Mark complete
            </ActionButton>
          ) : (
            <ActionButton icon={<Check className="size-3.5" />} onClick={() => setStatus(task.id, "todo")}>
              Reopen
            </ActionButton>
          )}
          {mayDelete ? (
            <ActionButton
              danger
              icon={<Trash2 className="size-3.5" />}
              onClick={() => {
                deleteTask(task.id);
                onOpenChange(false);
              }}
            >
              Delete
            </ActionButton>
          ) : null}
        </div>

        <div className="space-y-5 p-5">
          {task.description ? (
            <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-cc-text/90">
              {task.description}
            </p>
          ) : (
            <p className="text-[12.5px] italic text-cc-muted">No description yet.</p>
          )}

          {/* inline controls */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel>Assignee</FieldLabel>
              {mayAssign ? (
                <TaskAssigneeSelector
                  value={task.assigned_user_id}
                  onChange={(id) => assignTask(task.id, id)}
                />
              ) : (
                <div className="flex items-center gap-2 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2.5 py-2 text-[12.5px] text-cc-text">
                  <UserAvatar userId={task.assigned_user_id} size={20} />
                  {userById(task.assigned_user_id)?.name ?? "Unassigned"}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <FieldLabel>Status</FieldLabel>
              <Select value={String(task.status)} onValueChange={(v) => setStatus(task.id, v)}>
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.filter((s) => mayAssign || s.id !== "unassigned").map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <FieldLabel>Priority</FieldLabel>
              <Select
                value={task.priority}
                onValueChange={(v) => setPriority(task.id, v as TaskPriority)}
              >
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITIES.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Read label="Due date" value={task.due_at ? formatDateTime(task.due_at) : "No due date"} />
            <Read
              label="Estimated duration"
              value={durationLabel(task.estimated_duration_minutes) ?? "Not estimated"}
            />
            <Read
              label="Scheduled time"
              value={
                task.scheduled_start_at
                  ? formatSlot(task.scheduled_start_at, task.scheduled_end_at)
                  : "Unscheduled"
              }
            />
            <Read label="Related project" value={task.project_label ?? "—"} />
            <Read label="Related contact" value={task.contact_label ?? "—"} />
            <Read label="Created by" value={userById(task.created_by)?.name ?? "—"} />
            <Read
              label="Completed"
              value={task.completed_at ? formatDateTime(task.completed_at) : "—"}
            />
          </div>

          {task.tags.length ? (
            <div className="space-y-1.5">
              <FieldLabel>Tags</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-cc-violet/25 bg-cc-violet/10 px-2 py-0.5 text-[11px] text-cc-violet"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <Tabs defaultValue="comments">
            <TabsList className="bg-cc-panel-2">
              <TabsTrigger value="comments" className="text-[12px]">
                Comments {taskComments.length ? `(${taskComments.length})` : ""}
              </TabsTrigger>
              <TabsTrigger value="attachments" className="text-[12px]">
                Files {taskAttachments.length ? `(${taskAttachments.length})` : ""}
              </TabsTrigger>
              <TabsTrigger value="activity" className="text-[12px]">
                Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="comments" className="mt-3 space-y-3">
              {taskComments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[10px] border border-cc-border-soft bg-cc-panel-2 p-3"
                >
                  <div className="flex items-center gap-2">
                    <UserAvatar userId={c.author_id} size={20} />
                    <span className="text-[12px] text-cc-text">
                      {userById(c.author_id)?.name ?? "—"}
                    </span>
                    <span className="ml-auto text-[10.5px] text-cc-muted">
                      {relativeTime(c.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-cc-text/90">{c.body}</p>
                </div>
              ))}
              {taskComments.length === 0 ? (
                <p className="text-[12px] text-cc-muted">No comments yet.</p>
              ) : null}

              <div className="space-y-2">
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  placeholder={`Comment as ${currentUser.name}. Use @name to mention.`}
                  className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
                />
                <button
                  type="button"
                  disabled={!comment.trim() || commentSaving}
                  onClick={async () => {
                    if (commentSaving) return;
                    setCommentSaving(true);
                    try { await addComment(task.id, comment.trim()); setComment(""); }
                    finally { setCommentSaving(false); }
                  }}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-cc-violet/40 bg-cc-violet/20 px-3 py-1.5 text-[12px] text-cc-text transition-colors hover:bg-cc-violet/30 disabled:opacity-40"
                >
                  <Send className="size-3.5" /> {commentSaving ? "Posting…" : "Post comment"}
                </button>
              </div>
            </TabsContent>

            <TabsContent value="attachments" className="mt-3 space-y-2">
              {taskAttachments.map((a) => {
                const Icon = ATTACHMENT_ICON[a.kind];
                return (
                  <div
                    key={a.id}
                    className="flex items-center gap-2.5 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-3 py-2"
                  >
                    <Icon className="size-4 shrink-0 text-cc-violet" />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-cc-text">
                      {a.name}
                    </span>
                    <span className="shrink-0 text-[10.5px] text-cc-muted">{a.size_label}</span>
                  </div>
                );
              })}
              {taskAttachments.length === 0 ? (
                <p className="flex items-center gap-2 text-[12px] text-cc-muted">
                  <Paperclip className="size-3.5" /> No files attached.
                </p>
              ) : null}
            </TabsContent>

            <TabsContent value="activity" className="mt-3">
              <ol className="space-y-3 border-l border-cc-border-soft pl-4">
                {taskActivity.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 size-1.5 rounded-full bg-cc-violet" />
                    <p className="text-[12.5px] text-cc-text">
                      <span className="font-medium">{userById(a.actor_id)?.name ?? "System"}</span>{" "}
                      {a.message}
                    </p>
                    <p className="text-[10.5px] text-cc-muted">{formatDateTime(a.created_at)}</p>
                  </li>
                ))}
              </ol>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Read({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <FieldLabel>{label}</FieldLabel>
      <div className="rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2.5 py-2 text-[12.5px] text-cc-text">
        {value}
      </div>
    </div>
  );
}

function ActionButton({
  children,
  icon,
  onClick,
  primary,
  danger,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[12px] transition-colors",
        primary
          ? "border-cc-green/35 bg-cc-green/14 text-cc-green hover:bg-cc-green/22"
          : danger
            ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/18"
            : "border-cc-border-soft bg-cc-panel-2 text-cc-text hover:border-cc-violet/35",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export { UserCog };
