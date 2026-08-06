import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-h-0 flex-col rounded-md border border-border bg-panel shadow-panel",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  right,
  icon,
  className,
}: {
  title: string;
  right?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {icon ? <span className="text-gold/80">{icon}</span> : null}
        <h2 className="truncate font-instrument text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {title}
        </h2>
      </div>
      {right ? <div className="flex shrink-0 items-center gap-1.5">{right}</div> : null}
    </header>
  );
}

export function StatusDot({
  tone = "idle",
  className,
}: {
  tone?: "live" | "idle" | "warn" | "danger";
  className?: string;
}) {
  const tones = {
    live: "bg-live",
    idle: "bg-muted-foreground",
    warn: "bg-warn",
    danger: "bg-destructive",
  } as const;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-1.5 rounded-full",
        tones[tone],
        tone === "live" && "animate-live-dot",
        className,
      )}
    />
  );
}

export function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="label-caps shrink-0">{label}</span>
      <span className="truncate text-right text-[12px] text-foreground">{value}</span>
    </div>
  );
}

export function DemoTag({ children = "Demo data" }: { children?: ReactNode }) {
  return (
    <span className="rounded-sm border border-border px-1.5 py-0.5 font-instrument text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
      {children}
    </span>
  );
}

/** Small dense cockpit button. */
export function ToolButton({
  children,
  onClick,
  active,
  tone = "default",
  className,
  disabled,
  ariaPressed,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  tone?: "default" | "gold" | "danger" | "live";
  className?: string;
  disabled?: boolean;
  ariaPressed?: boolean;
  title?: string;
}) {
  const tones = {
    default:
      "border-border bg-panel-raised text-foreground hover:border-gold/40 hover:text-gold",
    gold: "border-gold/50 bg-gold/10 text-gold hover:bg-gold/20",
    danger:
      "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/20",
    live: "border-live/50 bg-live/10 text-live hover:bg-live/20",
  } as const;
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ariaPressed}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-instrument text-[10px] uppercase tracking-[0.12em] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        tones[tone],
        active && "border-gold/70 bg-gold/15 text-gold",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Waveform({
  active,
  bars = 28,
  className,
  tone = "gold",
}: {
  active: boolean;
  bars?: number;
  className?: string;
  tone?: "gold" | "live";
}) {
  return (
    <div
      className={cn("flex h-5 items-end gap-[2px]", className)}
      aria-hidden="true"
      role="presentation"
    >
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "w-[2px] rounded-full transition-[height,opacity] duration-300",
            tone === "gold" ? "bg-gold/70" : "bg-live/70",
            !active && "opacity-25",
          )}
          style={{
            height: active
              ? `${18 + Math.abs(Math.sin((i + 1) * 1.7)) * 78}%`
              : "18%",
            animation: active
              ? `artemis-pulse-dot ${(0.7 + (i % 5) * 0.16).toFixed(2)}s ease-in-out infinite`
              : undefined,
          }}
        />
      ))}
    </div>
  );
}

export function ComingSoonDialog({
  open,
  title,
  body,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="border-border bg-panel sm:max-w-md">
        <DialogHeader>
          <div className="label-caps text-gold">Artemis roadmap</div>
          <DialogTitle className="font-display text-xl">{title}</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">{body}</DialogDescription>
        </DialogHeader>
        <div className="rounded-sm border border-border bg-panel-raised p-3 font-instrument text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Status · Coming soon
        </div>
        <DialogFooter>
          <Button onClick={onClose} className="bg-gold text-primary-foreground hover:bg-gold-soft">
            Back to cockpit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <p className="max-w-xs text-center text-[12px] leading-relaxed text-muted-foreground">
        {children}
      </p>
    </div>
  );
}
