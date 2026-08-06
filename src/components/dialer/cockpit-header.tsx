import { Mic, MicOff, Phone, PhoneForwarded } from "lucide-react";

import { formatDuration, useDialer } from "@/lib/dialer/store";
import { DIALING_MODES } from "@/lib/dialer/data";
import { StatusDot, ToolButton, Waveform } from "./primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function CockpitHeader() {
  const {
    lead,
    leads,
    leadIndex,
    callStatus,
    seconds,
    muted,
    onHold,
    muteCall,
    dialingMode,
    setDialingMode,
    lines,
    setLines,
    nextCallIn,
  } = useDialer();

  const nextLead = leads[(leadIndex + 1) % leads.length]!;
  const live = callStatus === "connected";

  const stateLabel =
    callStatus === "connected"
      ? onHold
        ? "On Hold"
        : "Live"
      : callStatus === "dialing"
        ? "Dialing"
        : callStatus === "ended"
          ? "Wrap-up"
          : "Idle";

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-panel px-4">
      {/* Current call */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="shrink-0">
          <div className="label-caps">Current Call</div>
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-[15px] font-semibold text-foreground">
              {lead.name}
            </span>
            <span className="text-[12px] text-muted-foreground">{lead.city}</span>
          </div>
        </div>
        <div className="hidden shrink-0 items-center gap-2 border-l border-border pl-3 xl:flex">
          <Phone className="size-3.5 text-gold/80" />
          <span className="font-instrument text-[12px] text-foreground">{lead.phone}</span>
        </div>
      </div>

      {/* Waveform + timer */}
      <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
        <Waveform active={live && !onHold} bars={34} tone={live ? "live" : "gold"} />
        <div
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-sm border px-2.5 py-1",
            live && !onHold
              ? "border-live/45 bg-live/10"
              : "border-border bg-panel-raised",
          )}
        >
          <StatusDot tone={live && !onHold ? "live" : onHold ? "warn" : "idle"} />
          <span
            className={cn(
              "font-instrument text-[10px] uppercase tracking-[0.14em]",
              live && !onHold ? "text-live" : "text-muted-foreground",
            )}
          >
            {stateLabel}
          </span>
          <span className="font-instrument text-[12px] tabular-nums text-foreground">
            {formatDuration(seconds)}
          </span>
        </div>
      </div>

      {/* Next call */}
      <div className="hidden shrink-0 items-center gap-2 border-l border-border pl-4 lg:flex">
        <PhoneForwarded className="size-3.5 text-muted-foreground" />
        <div>
          <div className="label-caps">Next Call</div>
          <div className="text-[12px] text-foreground">
            {nextLead.name}{" "}
            <span className="font-instrument text-[11px] text-gold">
              in {String(nextCallIn).padStart(2, "0")}s
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex shrink-0 items-center gap-2 border-l border-border pl-4">
        <ToolButton
          onClick={muteCall}
          active={muted}
          ariaPressed={muted}
          title="Toggle microphone"
        >
          {muted ? <MicOff className="size-3.5" /> : <Mic className="size-3.5" />}
          {muted ? "Muted" : "Mute"}
        </ToolButton>

        <div className="hidden xl:block">
          <label className="label-caps mb-0.5 block" htmlFor="dialing-mode">
            Dialing Mode
          </label>
          <Select value={dialingMode} onValueChange={(v) => setDialingMode(v as never)}>
            <SelectTrigger
              id="dialing-mode"
              className="h-7 w-[150px] border-border bg-panel-raised font-instrument text-[10px] uppercase tracking-[0.1em]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-popover">
              {DIALING_MODES.map((m) => (
                <SelectItem key={m} value={m} className="text-[12px]">
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <span className="label-caps mb-0.5 block">Lines</span>
          <div className="flex items-center gap-1" role="group" aria-label="Active lines">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={lines === n}
                onClick={() => setLines(n)}
                className={cn(
                  "size-7 rounded-sm border font-instrument text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  lines === n
                    ? "border-gold/60 bg-gold/15 text-gold"
                    : "border-border bg-panel-raised text-muted-foreground hover:text-foreground",
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
