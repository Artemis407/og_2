import { Search, SlidersHorizontal, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_FILTERS, useTasks, type TaskFilterState } from "@/lib/tasks/store";
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority } from "@/lib/tasks/types";
import { FieldLabel, UserAvatar } from "./task-primitives";

/** Assignee rail — the primary "show me Sarah's work" control for management. */
export function TaskAssigneeRail({
  value,
  onChange,
  counts,
}: {
  value: TaskFilterState["assignee"];
  onChange: (next: TaskFilterState["assignee"]) => void;
  counts: Record<string, number>;
}) {
  const { users } = useTasks();
  const chips: { id: TaskFilterState["assignee"]; label: string }[] = [
    { id: "all", label: "All tasks" },
    { id: "unassigned", label: "Unassigned" },
    ...users.map((u) => ({ id: u.id as TaskFilterState["assignee"], label: u.name.split(" ")[0] })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => {
        const active = value === chip.id;
        const isUser = chip.id !== "all" && chip.id !== "unassigned";
        return (
          <button
            key={chip.id}
            type="button"
            onClick={() => onChange(chip.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
              active
                ? "border-cc-violet/45 bg-cc-violet/16 text-cc-text"
                : "border-cc-border-soft bg-cc-panel-2 text-cc-muted hover:text-cc-text",
            )}
          >
            {isUser ? <UserAvatar userId={String(chip.id)} size={17} /> : null}
            {chip.label}
            <span className="text-[10.5px] text-cc-muted">{counts[chip.id] ?? 0}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TaskFilters({
  filters,
  onChange,
  showAssignee = true,
}: {
  filters: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  showAssignee?: boolean;
}) {
  const { users, projects } = useTasks();
  const set = <K extends keyof TaskFilterState>(key: K, value: TaskFilterState[K]) =>
    onChange({ ...filters, [key]: value });

  const activeCount = (Object.keys(filters) as (keyof TaskFilterState)[]).filter(
    (k) => k !== "search" && filters[k] !== EMPTY_FILTERS[k],
  ).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[210px] flex-1 sm:max-w-[300px]">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-cc-muted" />
        <Input
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search tasks…"
          className="h-9 border-cc-border-soft bg-cc-panel-2 pl-8 text-[12.5px] text-cc-text"
        />
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-[10px] border px-3 text-[12.5px] transition-colors",
              activeCount
                ? "border-cc-violet/40 bg-cc-violet/14 text-cc-text"
                : "border-cc-border-soft bg-cc-panel-2 text-cc-muted hover:text-cc-text",
            )}
          >
            <SlidersHorizontal className="size-3.5" /> Filters
            {activeCount ? (
              <span className="rounded-full bg-cc-violet px-1.5 text-[10px] font-semibold text-white">
                {activeCount}
              </span>
            ) : null}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-[300px] space-y-3 border-cc-border-soft bg-cc-panel p-3.5"
        >
          {showAssignee ? (
            <Row label="Assignee">
              <Select value={filters.assignee} onValueChange={(v) => set("assignee", v)}>
                <Trigger />
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
          ) : null}

          <Row label="Status">
            <Select value={filters.status} onValueChange={(v) => set("status", v)}>
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Any status</SelectItem>
                {TASK_STATUSES.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>

          <Row label="Priority">
            <Select
              value={filters.priority}
              onValueChange={(v) => set("priority", v as TaskPriority | "all")}
            >
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Any priority</SelectItem>
                {TASK_PRIORITIES.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>

          <Row label="Due">
            <Select
              value={filters.due}
              onValueChange={(v) => set("due", v as TaskFilterState["due"])}
            >
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Any due date</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="today">Due today</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="none">No due date</SelectItem>
              </SelectContent>
            </Select>
          </Row>

          <Row label="Scheduling">
            <Select
              value={filters.scheduling}
              onValueChange={(v) => set("scheduling", v as TaskFilterState["scheduling"])}
            >
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="unscheduled">Unscheduled</SelectItem>
              </SelectContent>
            </Select>
          </Row>

          <Row label="Project">
            <Select value={filters.projectId} onValueChange={(v) => set("projectId", v)}>
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Any project</SelectItem>
                  {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>

          <Row label="Created by">
            <Select value={filters.createdBy} onValueChange={(v) => set("createdBy", v)}>
              <Trigger />
              <SelectContent>
                <SelectItem value="all">Anyone</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>

          <button
            type="button"
            onClick={() => onChange({ ...EMPTY_FILTERS, search: filters.search })}
            className="inline-flex items-center gap-1.5 text-[11.5px] text-cc-muted transition-colors hover:text-cc-text"
          >
            <X className="size-3" /> Reset filters
          </button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <FieldLabel>{label}</FieldLabel>
      {children}
    </div>
  );
}

function Trigger() {
  return (
    <SelectTrigger className="h-9 border-cc-border-soft bg-cc-panel-2 text-[12.5px] text-cc-text">
      <SelectValue />
    </SelectTrigger>
  );
}
