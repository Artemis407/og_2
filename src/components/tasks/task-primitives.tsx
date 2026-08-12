/**
 * Shared task presentation primitives. Both the Management board and My Tasks
 * consume these — never fork them.
 */

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { userById } from "@/lib/tasks/directory";
import { statusDef, type TaskPriority } from "@/lib/tasks/types";

export function UserAvatar({
  userId,
  size = 22,
  className,
}: {
  userId: string | null;
  size?: number;
  className?: string;
}) {
  const user = userById(userId);
  return (
    <span
      title={user?.name ?? "Unassigned"}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.4) }}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border font-semibold uppercase tracking-[0.02em]",
        user
          ? "border-cc-violet/30 bg-cc-violet/18 text-cc-violet"
          : "border-dashed border-cc-border-soft bg-cc-panel-2 text-cc-muted",
        className,
      )}
    >
      {user ? user.initials : "—"}
    </span>
  );
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "border-cc-border-soft bg-cc-panel-2 text-cc-muted",
  normal: "border-cc-blue/25 bg-cc-blue/10 text-cc-blue",
  high: "border-cc-amber/30 bg-cc-amber/10 text-cc-amber",
  urgent: "border-red-500/35 bg-red-500/12 text-red-400",
};

export function PriorityChip({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.1em]",
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      <span className="size-1 rounded-full bg-current" />
      {priority}
    </span>
  );
}

const ACCENT_TEXT: Record<string, string> = {
  muted: "text-cc-muted",
  violet: "text-cc-violet",
  cyan: "text-cc-cyan",
  amber: "text-cc-amber",
  green: "text-cc-green",
};

const ACCENT_BG: Record<string, string> = {
  muted: "bg-cc-muted/50",
  violet: "bg-cc-violet",
  cyan: "bg-cc-cyan",
  amber: "bg-cc-amber",
  green: "bg-cc-green",
};

export function statusAccentText(accent: string): string {
  return ACCENT_TEXT[accent] ?? ACCENT_TEXT.muted;
}

export function statusAccentBg(accent: string): string {
  return ACCENT_BG[accent] ?? ACCENT_BG.muted;
}

export function StatusChip({ status, className }: { status: string; className?: string }) {
  const def = statusDef(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-cc-border-soft bg-cc-panel-2 px-2 py-0.5 text-[10.5px] font-medium",
        statusAccentText(def.accent),
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", statusAccentBg(def.accent))} />
      {def.label}
    </span>
  );
}

export function MetaChip({
  icon,
  children,
  tone = "muted",
}: {
  icon?: ReactNode;
  children: ReactNode;
  tone?: "muted" | "danger" | "violet" | "green";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] whitespace-nowrap",
        tone === "danger"
          ? "border-red-500/30 bg-red-500/10 text-red-400"
          : tone === "violet"
            ? "border-cc-violet/25 bg-cc-violet/10 text-cc-violet"
            : tone === "green"
              ? "border-cc-green/25 bg-cc-green/10 text-cc-green"
              : "border-cc-border-soft bg-cc-panel-2 text-cc-muted",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="block text-[10.5px] font-medium uppercase tracking-[0.12em] text-cc-muted">
      {children}
    </span>
  );
}
