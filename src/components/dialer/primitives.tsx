import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, PanelLeftClose } from "lucide-react";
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
    <section className={cn("panel flex min-h-0 flex-col", className)}>{children}</section>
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
        "flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {icon ? <span className="text-gold/70">{icon}</span> : null}
        <h2 className="truncate text-[13px] font-medium tracking-[-0.005em] text-foreground/90">
          {title}
        </h2>
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </header>
  );
}

/** Persisted collapse state for a workspace panel. */
export function usePanelCollapse(storageKey: string, initial = false) {
  const key = `artemis.panel.${storageKey}`;
  const [collapsed, setCollapsed] = useState(initial);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setCollapsed(raw === "1");
    } catch {
      /* ignore */
    }
  }, [key]);

  const toggle = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      try {
        window.localStorage.setItem(key, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [key]);

  return [collapsed, toggle] as const;
}

/** Small, refined square control used in panel headers. */
export function IconControl({
  children,
  onClick,
  label,
  active,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  label: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "press grid size-6 place-items-center rounded-md border text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
        active
          ? "border-gold/45 bg-gold/10 text-gold"
          : "border-border/70 bg-white/[0.02] hover:border-border",
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * A workspace panel that can collapse into a slim vertical rail,
 * freeing horizontal space without removing the feature.
 */
export function CollapsiblePanel({
  storageKey,
  title,
  icon,
  right,
  className,
  children,
}: {
  storageKey: string;
  title: string;
  icon?: ReactNode;
  right?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const [collapsed, toggle] = usePanelCollapse(storageKey);

  if (collapsed) {
    return (
      <Panel className="w-10 shrink-0 items-center gap-3 py-2.5 transition-[width] duration-[220ms] ease-[var(--ease-out-expo)]">
        <IconControl label={`Expand ${title}`} onClick={toggle}>
          <ChevronRight className="size-3.5" />
        </IconControl>
        {icon ? <span className="text-gold/70">{icon}</span> : null}
        <span className="mt-1 select-none text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground [writing-mode:vertical-rl]">
          {title}
        </span>
      </Panel>
    );
  }

  return (
    <Panel className={cn("transition-[width] duration-[220ms] ease-[var(--ease-out-expo)]", className)}>
      <PanelHeader
        title={title}
        icon={icon}
        right={
          <>
            {right}
            <IconControl label={`Collapse ${title}`} onClick={toggle}>
              <PanelLeftClose className="size-3.5" />
            </IconControl>
          </>
        }
      />
      {children}
    </Panel>
  );
}

export { ChevronDown };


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
        "relative inline-block size-1.5 rounded-full",
        tones[tone],
        tone === "live" && "animate-live-dot shadow-[0_0_0_3px_color-mix(in_oklab,var(--live)_18%,transparent)]",
        className,
      )}
    />
  );
}

export function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="label-soft shrink-0">{label}</span>
      <span className="truncate text-right text-[12.5px] font-medium text-foreground">{value}</span>
    </div>
  );
}

export function DemoTag({ children = "Demo data" }: { children?: ReactNode }) {
  return (
    <span className="rounded-lg border border-border px-1.5 py-0.5 font-instrument text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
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
      "border-border panel-raised-surface text-foreground/90 hover:border-gold/35 hover:text-gold hover:shadow-raised",
    gold: "border-gold/45 bg-gold/10 text-gold hover:bg-gold/16 hover:border-gold/60 hover:shadow-raised",
    danger:
      "border-destructive/45 bg-destructive/10 text-destructive hover:bg-destructive/18 hover:border-destructive/60",
    live: "border-live/45 bg-live/10 text-live hover:bg-live/18 hover:border-live/60",
  } as const;
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ariaPressed}
      className={cn(
        "press inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-instrument text-[10.5px] uppercase tracking-[0.07em] outline-none active:translate-y-[0.5px] active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-y-0 disabled:active:scale-100",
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
            "w-[2px] rounded-full transition-[height,opacity] duration-500 ease-[var(--ease-out-expo)]",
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
      <DialogContent className="border-border bg-panel shadow-float sm:max-w-md">
        <DialogHeader>
          <div className="label-caps text-gold">Artemis roadmap</div>
          <DialogTitle className="font-display text-xl">{title}</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">{body}</DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border border-border panel-raised-surface p-3.5 font-instrument text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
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
