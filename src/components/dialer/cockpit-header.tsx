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
    hasLead,
    agent,
    previewMode,
  } = useDialer();

  const nextLead = leads.length > 0 ? leads[(leadIndex + 1) % leads.length]! : null;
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
    <header className="relative flex h-14 shrink-0 items-center gap-5 border-b border-border bg-[#101317] px-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      {previewMode && (
        <span className="shrink-0 rounded-full border border-gold/45 bg-gold/[0.1] px-2.5 py-0.5 font-instrument text-[10px] uppercase tracking-[0.16em] text-gold">
          Preview Mode
        </span>
      )}

      {/* Current call */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="shrink-0">
          <div className="label-caps">Current Call</div>
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-[16px] font-semibold text-foreground">
              {hasLead ? lead.name : "No lead loaded"}
            </span>
            <span className="text-[12px] text-muted-foreground">
              {hasLead ? lead.city : "Waiting for VICIdial lead delivery"}
            </span>
          </div>
        </div>
        <div className="hidden shrink-0 items-center gap-2 border-l border-border pl-3 xl:flex">
          <Phone className="size-3.5 text-gold/80" />
          <span className="font-instrument text-[12px] text-foreground">
            {hasLead ? lead.phone : "—"}
          </span>
        </div>
      </div>

      {/* Waveform + timer */}
      <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
        <Waveform active={live && !onHold} bars={34} tone={live ? "live" : "gold"} />
        <div
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1",
            live && !onHold ? "border-live/40 bg-live/[0.09]" : "border-border/80 bg-white/[0.025]",
          )}
        >
          <StatusDot tone={live && !onHold ? "live" : onHold ? "warn" : "idle"} />
          <span
            className={cn(
              "text-[11px] font-medium tracking-[0.01em]",
              live && !onHold ? "text-live" : "text-muted-foreground",
            )}
          >
            {stateLabel}
          </span>
          <span className="font-numeric text-[12.5px] text-foreground">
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
            {nextLead ? (
              <>
                {nextLead.name}{" "}
                <span className="font-numeric text-[11px] text-gold">
                  in {String(nextCallIn).padStart(2, "0")}s
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">No lead queued</span>
            )}
          </div>
        </div>
      </div>

      {/* Campaign — real authenticated VICIdial value */}
      <div className="hidden shrink-0 border-l border-border pl-4 lg:block">
        <div className="label-caps">Campaign</div>
        <div className="max-w-[190px] truncate text-[12px] text-foreground" title={agent.campaign}>
          {agent.campaign}
        </div>
      </div>

      {/* Controls */}
      <div className="flex shrink-0 items-center gap-2 border-l border-border pl-4">
        <ToolButton onClick={muteCall} active={muted} ariaPressed={muted} title="Toggle microphone">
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
              className="h-7 w-[150px] rounded-[10px] border-border/80 bg-white/[0.025] text-[11.5px]"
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
                  "press size-7 rounded-[9px] border font-numeric text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
                  lines === n
                    ? "border-gold/50 bg-gold/[0.12] text-gold"
                    : "border-border/80 bg-white/[0.025] text-muted-foreground hover:text-foreground",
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
