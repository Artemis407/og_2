import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  fromLocalInput,
  toLocalInput,
  useTasks,
  type TaskDraft,
} from "@/lib/tasks/store";
import {
  DURATION_PRESETS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
} from "@/lib/tasks/types";
import { TaskAssigneeSelector } from "./task-assignee-selector";
import { FieldLabel } from "./task-primitives";

const TASK_TAG_SUGGESTIONS = ["follow-up", "customer", "operations", "sales", "internal"];

const EMPTY_DRAFT: TaskDraft = {
  title: "",
  description: "",
  status: "todo",
  priority: "normal",
  assigned_user_id: null,
  due_at: null,
  estimated_duration_minutes: null,
  project_id: null,
  project_label: null,
  contact_id: null,
  contact_label: null,
  tags: [],
  scheduled_start_at: null,
  scheduled_end_at: null,
};

function draftFromTask(task: Task): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assigned_user_id: task.assigned_user_id,
    due_at: task.due_at,
    estimated_duration_minutes: task.estimated_duration_minutes,
    project_id: task.project_id,
    project_label: task.project_label,
    contact_id: task.contact_id,
    contact_label: task.contact_label,
    tags: task.tags,
    scheduled_start_at: task.scheduled_start_at,
    scheduled_end_at: task.scheduled_end_at,
  };
}

/**
 * Create / edit task form. Only the title is required — everything else can be
 * filled in later from the board or the detail drawer.
 */
export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  defaultAssignee = null,
  lockAssignee = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present = edit mode. */
  task?: Task | null;
  defaultAssignee?: string | null;
  lockAssignee?: boolean;
}) {
  const { createTask, updateTask, addAttachment, projects, contacts, storageAvailable } = useTasks();
  const [draft, setDraft] = useState<TaskDraft>(EMPTY_DRAFT);
  const [tagInput, setTagInput] = useState("");
  const [pendingFiles, setPendingFiles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(task ? draftFromTask(task) : { ...EMPTY_DRAFT, assigned_user_id: defaultAssignee });
    setTagInput("");
    setPendingFiles([]);
    setError(null);
  }, [defaultAssignee, open, task]);

  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const addTag = (tag: string) => {
    const clean = tag.trim().replace(/^#/, "").toLowerCase();
    if (!clean || draft.tags.includes(clean)) return;
    set("tags", [...draft.tags, clean]);
    setTagInput("");
  };

  const submit = async () => {
    if (!draft.title.trim()) {
      setError("A task title is required.");
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      if (task) {
        await updateTask(task.id, draft);
        if (storageAvailable) await Promise.all(pendingFiles.map((name) => addAttachment(task.id, name)));
      } else {
        const created = await createTask(draft);
        if (storageAvailable) await Promise.all(pendingFiles.map((name) => addAttachment(created.id, name)));
      }
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Task was not saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="cc-root max-h-[92vh] overflow-y-auto border-cc-border-soft bg-cc-panel sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle className="text-[16px] text-cc-text">
            {task ? "Edit task" : "New task"}
          </DialogTitle>
          <DialogDescription className="text-[12px] text-cc-muted">
            {task
              ? "Update the task record. Creator and history are preserved."
              : "Only a title is required. Leave the assignee empty to drop it into the Unassigned inbox."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <FieldLabel>Task title *</FieldLabel>
            <Input
              autoFocus
              value={draft.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Finish Johnson Pool Proposal"
              className="border-cc-border-soft bg-cc-panel-2 text-[13px] text-cc-text"
            />
          </label>

          <label className="block space-y-1.5">
            <FieldLabel>Description</FieldLabel>
            <Textarea
              value={draft.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
              placeholder="Context, deliverables, links…"
              className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel>Assignee</FieldLabel>
              {lockAssignee ? (
                <div className="rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2.5 py-2 text-[12.5px] text-cc-muted">
                  Assigned to you
                </div>
              ) : (
                <TaskAssigneeSelector
                  value={draft.assigned_user_id}
                  onChange={(id) =>
                    setDraft((d) => ({
                      ...d,
                      assigned_user_id: id,
                      status: id ? (d.status === "unassigned" ? "todo" : d.status) : "unassigned",
                    }))
                  }
                />
              )}
            </div>

            <div className="space-y-1.5">
              <FieldLabel>Status</FieldLabel>
              <Select value={draft.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((s) => (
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
                value={draft.priority}
                onValueChange={(v) => set("priority", v as TaskPriority)}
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

            <label className="block space-y-1.5">
              <FieldLabel>Due date</FieldLabel>
              <Input
                type="datetime-local"
                value={toLocalInput(draft.due_at)}
                onChange={(e) => set("due_at", fromLocalInput(e.target.value))}
                className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
              />
            </label>

            <div className="space-y-1.5">
              <FieldLabel>Estimated duration</FieldLabel>
              <Select
                value={draft.estimated_duration_minutes ? String(draft.estimated_duration_minutes) : "none"}
                onValueChange={(v) =>
                  set("estimated_duration_minutes", v === "none" ? null : Number(v))
                }
              >
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue placeholder="Not estimated" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not estimated</SelectItem>
                  {DURATION_PRESETS.map((d) => (
                    <SelectItem key={d.minutes} value={String(d.minutes)}>
                      {d.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="480">Custom · 8 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <FieldLabel>Related project</FieldLabel>
              <Select
                value={draft.project_id ?? "none"}
                onValueChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    project_id: v === "none" ? null : v,
                    project_label: projects.find((p) => p.id === v)?.label ?? null,
                  }))
                }
              >
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <FieldLabel>Related contact</FieldLabel>
              <Select
                value={draft.contact_id ?? "none"}
                onValueChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    contact_id: v === "none" ? null : v,
                    contact_label: contacts.find((c) => c.id === v)?.label ?? null,
                  }))
                }
              >
                <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {contacts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="block space-y-1.5">
              <FieldLabel>Schedule task (optional)</FieldLabel>
              <Input
                type="datetime-local"
                value={toLocalInput(draft.scheduled_start_at)}
                onChange={(e) => {
                  const start = fromLocalInput(e.target.value);
                  const mins = draft.estimated_duration_minutes ?? 60;
                  setDraft((d) => ({
                    ...d,
                    scheduled_start_at: start,
                    scheduled_end_at: start
                      ? new Date(new Date(start).getTime() + mins * 60000).toISOString()
                      : null,
                  }));
                }}
                className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <FieldLabel>Tags</FieldLabel>
            <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 p-2">
              {draft.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-cc-violet/25 bg-cc-violet/10 px-2 py-0.5 text-[11px] text-cc-violet"
                >
                  #{tag}
                  <button
                    type="button"
                    aria-label={`Remove ${tag}`}
                    onClick={() => set("tags", draft.tags.filter((t) => t !== tag))}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag(tagInput);
                  }
                }}
                placeholder="Add tag and press Enter"
                className="min-w-[160px] flex-1 bg-transparent text-[12px] text-cc-text outline-none placeholder:text-cc-muted"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {TASK_TAG_SUGGESTIONS.filter((t) => !draft.tags.includes(t)).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => addTag(t)}
                  className="rounded-full border border-cc-border-soft px-2 py-0.5 text-[10.5px] text-cc-muted transition-colors hover:text-cc-text"
                >
                  + {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <FieldLabel>Attachments</FieldLabel>
            <div className="rounded-[10px] border border-dashed border-cc-border-soft bg-cc-panel-2 p-3">
              <input
                type="file"
                multiple
                disabled={!storageAvailable}
                onChange={(e) =>
                  setPendingFiles((prev) => [
                    ...prev,
                    ...Array.from(e.target.files ?? []).map((f) => f.name),
                  ])
                }
                className="block w-full text-[11.5px] text-cc-muted file:mr-3 file:rounded-md file:border file:border-cc-border-soft file:bg-cc-panel file:px-2 file:py-1 file:text-[11.5px] file:text-cc-text"
              />
              {pendingFiles.length ? (
                <ul className="mt-2 space-y-1">
                  {pendingFiles.map((name) => (
                    <li key={name} className="text-[11.5px] text-cc-text">
                      {name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[11px] text-cc-muted">
                  {storageAvailable
                    ? "Select files to attach."
                    : "Task file storage is not configured; uploads are disabled."}
                </p>
              )}
            </div>
          </div>

          {error ? <p className="text-[12px] text-red-400">{error}</p> : null}
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-[10px] border border-cc-border-soft px-3 py-2 text-[12.5px] text-cc-muted transition-colors hover:text-cc-text"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className={cn(
              "inline-flex items-center gap-2 rounded-[10px] border border-cc-violet/40 bg-cc-violet/20 px-3.5 py-2 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/30",
            )}
          >
            <Plus className="size-3.5" /> {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
