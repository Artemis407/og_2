import { UserCog } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useTasks } from "@/lib/tasks/store";
import { UserAvatar } from "./task-primitives";

/**
 * Temporary acting-user switcher.
 *
 * Task surfaces are role-aware today but there is no session yet — this control
 * lets Admin / Manager / User behaviour be reviewed. Codex removes it once the
 * authenticated session drives `currentUser`.
 */
export function RoleSwitcher() {
  const { users, currentUser, setCurrentUserId } = useTasks();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2.5 py-2 text-[12px] text-cc-muted transition-colors hover:text-cc-text"
        >
          <UserCog className="size-3.5" />
          <span className="hidden sm:inline">Viewing as</span>
          <UserAvatar userId={currentUser.id} size={18} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[260px] border-cc-border-soft bg-cc-panel p-1.5">
        <p className="px-2 pb-1.5 pt-1 text-[10.5px] uppercase tracking-[0.12em] text-cc-muted">
          Preview role (session pending)
        </p>
        {users.map((user) => (
          <button
            key={user.id}
            type="button"
            onClick={() => setCurrentUserId(user.id)}
            className={cn(
              "flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left transition-colors",
              currentUser.id === user.id ? "bg-cc-violet/14" : "hover:bg-white/[0.04]",
            )}
          >
            <UserAvatar userId={user.id} size={20} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] text-cc-text">{user.name}</span>
              <span className="block truncate text-[10.5px] capitalize text-cc-muted">
                {user.role} · {user.title}
              </span>
            </span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
