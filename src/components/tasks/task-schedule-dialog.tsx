import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toDateInput, useTasks } from "@/lib/tasks/store";
import { DURATION_PRESETS, type Task } from "@/lib/tasks/types";
import { TaskAssigneeSelector } from "./task-assignee-selector";
import { FieldLabel } from "./task-primitives";

function timeInput(iso: string | null, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function combine(date: string, time: string): string | null {
  if (!date || !time) return null;
  const d = new Date(`${date}T${time}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Scheduling a task attaches a time block to the SAME record — it never
 * creates a second task. `calendar_event_id` is the hook the Artemis calendar
 * integration will populate.
 */
export function TaskScheduleDialog({
  open,
  onOpenChange,
  task,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
}) {
  const { scheduleTask, clearSchedule } = useTasks();
  const [date, setDate] = useState("");
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("09:00");
  const [assignee, setAssignee] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !task) return;
    setDate(toDateInput(task.scheduled_start_at ?? task.due_at ?? new Date().toISOString()));
    setStart(timeInput(task.scheduled_start_at, "08:00"));
    setEnd(
      timeInput(
        task.scheduled_end_at,
        minutesToTime(timeToMinutes("08:00") + (task.estimated_duration_minutes ?? 60)),
      ),
    );
    setAssignee(task.assigned_user_id);
  }, [open, task]);

  if (!task) return null;

  const durationMinutes = Math.max(0, timeToMinutes(end) - timeToMinutes(start));

  const applyDuration = (minutes: number) => setEnd(minutesToTime(timeToMinutes(start) + minutes));

  const save = async () => {
    const startIso = combine(date, start);
    const endIso = combine(date, end);
    if (!startIso || !endIso) return;
    if (saving) return;
    setSaving(true);
    try {
      await scheduleTask(task.id, { start: startIso, end: endIso, assigned_user_id: assignee });
      onOpenChange(false);
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="cc-root border-cc-border-soft bg-cc-panel sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] text-cc-text">
            <CalendarClock className="size-4 text-cc-violet" /> Schedule task
          </DialogTitle>
          <DialogDescription className="text-[12px] text-cc-muted">
            {task.title} — scheduling places this task on the Artemis calendar as a time block.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <FieldLabel>Date</FieldLabel>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <FieldLabel>Start time</FieldLabel>
              <Input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
              />
            </label>
            <label className="block space-y-1.5">
              <FieldLabel>End time</FieldLabel>
              <Input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <FieldLabel>Duration</FieldLabel>
            <Select
              value={DURATION_PRESETS.some((d) => d.minutes === durationMinutes) ? String(durationMinutes) : "custom"}
              onValueChange={(v) => v !== "custom" && applyDuration(Number(v))}
            >
              <SelectTrigger className="border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATION_PRESETS.map((d) => (
                  <SelectItem key={d.minutes} value={String(d.minutes)}>
                    {d.label}
                  </SelectItem>
                ))}
                <SelectItem value="custom">Custom · {durationMinutes} minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <FieldLabel>Assignee</FieldLabel>
            <TaskAssigneeSelector value={assignee} onChange={setAssignee} allowUnassigned={false} />
          </div>
        </div>

        <DialogFooter>
          {task.scheduled_start_at ? (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try { await clearSchedule(task.id); onOpenChange(false); }
                finally { setSaving(false); }
              }}
              className="mr-auto rounded-[10px] border border-cc-border-soft px-3 py-2 text-[12.5px] text-cc-muted transition-colors hover:text-red-400"
            >
              Remove from calendar
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-[10px] border border-cc-border-soft px-3 py-2 text-[12.5px] text-cc-muted transition-colors hover:text-cc-text"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || durationMinutes < 15 || !assignee}
            className="rounded-[10px] border border-cc-violet/40 bg-cc-violet/20 px-3.5 py-2 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/30"
          >
            {saving ? "Saving…" : task.scheduled_start_at ? "Reschedule" : "Schedule"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function timeToMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}
