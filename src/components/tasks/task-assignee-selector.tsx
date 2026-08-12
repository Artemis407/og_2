import { useState } from "react";
import { Check, ChevronsUpDown, Plus, Search, UserRound } from "lucide-react";

import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTasks } from "@/lib/tasks/store";
import { can } from "@/lib/tasks/types";
import { UserAvatar } from "./task-primitives";

/**
 * Assignee picker. Users come from the portal user list — never hard-coded —
 * and the selection is written to `assigned_user_id`.
 */
export function TaskAssigneeSelector({
  value,
  onChange,
  allowUnassigned = true,
  className,
  compact = false,
  disabled = false,
}: {
  value: string | null;
  onChange: (userId: string | null) => void;
  allowUnassigned?: boolean;
  className?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { users, currentUser, role } = useTasks();
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState("");

  // Structural role-awareness: admins pick anyone, managers their team + self,
  // individual users can only hold work themselves.
  const selectable = can(role, "task.assign.any")
    ? users
    : can(role, "task.assign.team")
      ? users
      : users.filter((u) => u.id === currentUser.id);

  const selected = users.find((u) => u.id === value) ?? null;
  const matches=selectable.filter((user)=>`${user.name} ${user.email??""} ${user.title}`.toLowerCase().includes(search.trim().toLowerCase()));
  const choose=(userId:string|null)=>{onChange(userId);setOpen(false);setSearch("")};

  return (
    <Popover open={open} onOpenChange={(next)=>{setOpen(next);if(!next)setSearch("")}}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={selected?`Change assignee: ${selected.name}`:"Assign task"}
          className={cn(
            compact?"inline-flex min-h-7 max-w-[150px] items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11.5px] hover:bg-white/[0.05]":"flex w-full items-center gap-2 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2.5 py-2 text-left text-[12.5px] text-cc-text transition-colors hover:border-cc-violet/35",
            disabled&&"cursor-wait opacity-55",
            className,
          )}
        >
          {selected?<><UserAvatar userId={value} size={20}/><span className="min-w-0 flex-1 truncate">{compact?selected.name.split(" ")[0]:selected.name}</span></>:compact?<Plus className="size-3.5 text-cc-muted"/>:<><UserAvatar userId={value} size={20}/><span className="min-w-0 flex-1 truncate">Unassigned</span></>}
          {!compact?<ChevronsUpDown className="size-3.5 shrink-0 text-cc-muted"/>:null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[264px] border-cc-border-soft bg-cc-panel p-1.5">
        <label className="mb-1.5 flex items-center gap-2 rounded-[8px] border border-cc-border-soft bg-black/25 px-2 py-1.5"><Search className="size-3.5 text-cc-muted"/><input autoFocus value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search team..." className="min-w-0 flex-1 bg-transparent text-[12px] text-cc-text outline-none placeholder:text-cc-muted"/></label>
        {allowUnassigned ? (
          <Option
            label="Unassigned"
            hint="Keep in the company task inbox"
            active={!value}
            onSelect={() => choose(null)}
            icon={<UserRound className="size-3.5 text-cc-muted" />}
          />
        ) : null}
        {matches.map((user) => (
          <Option
            key={user.id}
            label={user.name}
            hint={user.email ? `${user.email} · ${user.title}` : user.title}
            active={value === user.id}
            onSelect={() => choose(user.id)}
            icon={<UserAvatar userId={user.id} size={20} />}
          />
        ))}
        {matches.length === 0 ? (
          <p className="px-2 py-3 text-[11.5px] text-cc-muted">No matching team members in your scope.</p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function Option({
  label,
  hint,
  active,
  onSelect,
  icon,
}: {
  label: string;
  hint?: string;
  active: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left transition-colors",
        active ? "bg-cc-violet/14" : "hover:bg-white/[0.04]",
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] text-cc-text">{label}</span>
        {hint ? <span className="block truncate text-[10.5px] text-cc-muted">{hint}</span> : null}
      </span>
      {active ? <Check className="size-3.5 shrink-0 text-cc-violet" /> : null}
    </button>
  );
}
