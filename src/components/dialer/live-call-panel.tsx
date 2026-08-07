import { useState } from "react";
import {
  ChevronDown,
  Delete,
  Grid3x3,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  Shuffle,
  UserPlus,
} from "lucide-react";

import { DISPOSITIONS, PARTICIPANTS, TRANSFER_TARGETS } from "@/lib/dialer/data";
import { formatDuration, useDialer } from "@/lib/dialer/store";
import { StatusDot, ToolButton, usePanelCollapse } from "./primitives";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

/**
 * Live call controls, hosted inside the primary sidebar as an expandable drawer.
 * All prior actions are preserved: start, end, hold, mute, keypad, transfer,
 * add call, and dispositions (plus the post-call disposition prompt).
 */
export function SidebarCallControls({ railCollapsed }: { railCollapsed: boolean }) {
  const {
    callStatus,
    seconds,
    muted,
    onHold,
    startDialing,
    endCall,
    holdCall,
    muteCall,
    transferCall,
    addCall,
    selectDisposition,
    leadState,
    lead,
    dispositionPromptOpen,
    setDispositionPromptOpen,
    hasLead,
    demoDataEnabled,
  } = useDialer();

  /* Transfer/participant directories are not wired to VICIdial yet — the
     production cockpit therefore offers no fabricated roster. */
  const transferTargets = demoDataEnabled ? TRANSFER_TARGETS : [];
  const participants = demoDataEnabled ? PARTICIPANTS : [];

  const [drawerCollapsed, toggleDrawer] = usePanelCollapse("callcontrols");
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [dispoOpen, setDispoOpen] = useState(false);
  const [digits, setDigits] = useState("");

  const live = callStatus === "connected";
  const open = !drawerCollapsed && !railCollapsed;

  const dialogs = (
    <>
      {/* Keypad */}
      <Dialog open={keypadOpen} onOpenChange={setKeypadOpen}>
        <DialogContent className="border-border bg-panel sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">DTMF Keypad</DialogTitle>
            <DialogDescription>Tones are simulated in this prototype.</DialogDescription>
          </DialogHeader>
          <div
            className="rounded-lg border border-border bg-panel-raised px-3 py-2 font-instrument text-[15px] tabular-nums text-gold"
            aria-live="polite"
          >
            {digits || "—"}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDigits((d) => (d + k).slice(0, 18))}
                className="rounded-lg border border-border bg-panel-raised py-2.5 font-instrument text-[14px] text-foreground transition-colors hover:border-gold/50 hover:text-gold outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {k}
              </button>
            ))}
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setDigits((d) => d.slice(0, -1))}
              className="border-border"
            >
              <Delete className="size-4" /> Delete
            </Button>
            <Button
              onClick={() => setKeypadOpen(false)}
              className="bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChooserDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        title="Transfer Call"
        description="Select an agent or department for a warm transfer."
        options={transferTargets}
        actionLabel="Transfer"
        onConfirm={(label) => transferCall(label)}
      />

      <ChooserDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Participant"
        description="Bring another party onto the active call."
        options={participants}
        actionLabel="Add to call"
        onConfirm={(label) => addCall(label)}
      />

      {/* Disposition prompt after End Call */}
      <Dialog open={dispositionPromptOpen} onOpenChange={setDispositionPromptOpen}>
        <DialogContent className="border-border bg-panel sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Disposition this call</DialogTitle>
            <DialogDescription>
              {hasLead ? `${lead.name} · ` : "No lead loaded · "}
              {formatDuration(seconds)}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {DISPOSITIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => selectDisposition(d)}
                className="rounded-lg border border-border bg-panel-raised px-3 py-2.5 text-left text-[12.5px] text-foreground transition-colors hover:border-gold/50 hover:text-gold outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {d}
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setDispositionPromptOpen(false)}
              className="text-muted-foreground"
            >
              Decide later
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  /* Rail collapsed: single icon that reveals the workspace drawer on click. */
  if (railCollapsed) {
    return (
      <div className="shrink-0 px-2 pb-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={startDialing}
              className="press grid h-9 w-full place-items-center rounded-[10px] border border-gold/40 bg-gradient-to-b from-gold/[0.16] to-gold/[0.07] text-gold outline-none hover:border-gold/60 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
            >
              <Phone className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">Live Call · Start dialing</TooltipContent>
        </Tooltip>
        {dialogs}
      </div>
    );
  }

  return (
    <div className="max-h-[58vh] shrink-0 overflow-y-auto px-2 pb-1">
      <div className="rounded-[12px] border border-border/70 bg-white/[0.015] p-1.5">
        <button
          type="button"
          onClick={toggleDrawer}
          aria-expanded={open}
          className="press flex w-full items-center gap-2 rounded-[9px] px-1.5 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Phone className="size-4 shrink-0 text-gold" />
          <span className="flex-1 text-[12.5px] font-medium text-foreground">Live Call</span>
          <span className="font-instrument text-[10.5px] tabular-nums text-muted-foreground">
            {formatDuration(seconds)}
          </span>
          <StatusDot tone={live && !onHold ? "live" : onHold ? "warn" : "idle"} />
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-[240ms] ease-[var(--ease-out-expo)]",
              open && "rotate-180",
            )}
          />
        </button>

        <div
          className={cn(
            "grid transition-all duration-[260ms] ease-[var(--ease-out-expo)]",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="space-y-2 px-0.5 pb-1 pt-2">
              <button
                type="button"
                onClick={startDialing}
                disabled={live || callStatus === "dialing"}
                className="press flex w-full items-center justify-center gap-2 rounded-[10px] border border-gold/40 bg-gradient-to-b from-gold/[0.18] to-gold/[0.09] py-2 text-[12px] font-semibold text-gold shadow-raised hover:border-gold/60 hover:from-gold/[0.24] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PhoneCall className="size-3.5" />
                {callStatus === "dialing" ? "Dialing…" : "Start Dialing"}
              </button>

              <button
                type="button"
                onClick={endCall}
                disabled={callStatus === "idle" || callStatus === "ended"}
                className="press flex w-full items-center justify-center gap-2 rounded-[10px] border border-destructive/45 bg-destructive/[0.1] py-2 text-[12px] font-semibold text-destructive hover:border-destructive/60 hover:bg-destructive/[0.16] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PhoneOff className="size-3.5" />
                End Call
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <ToolButton onClick={holdCall} active={onHold} ariaPressed={onHold}>
                  {onHold ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                  {onHold ? "Resume" : "Hold"}
                </ToolButton>
                <ToolButton onClick={muteCall} active={muted} ariaPressed={muted}>
                  {muted ? <MicOff className="size-3.5" /> : <Mic className="size-3.5" />}
                  {muted ? "Unmute" : "Mute"}
                </ToolButton>
                <ToolButton onClick={() => setKeypadOpen(true)}>
                  <Grid3x3 className="size-3.5" /> Keypad
                </ToolButton>
                <ToolButton onClick={() => setTransferOpen(true)}>
                  <Shuffle className="size-3.5" /> Transfer
                </ToolButton>
                <ToolButton onClick={() => setAddOpen(true)} className="col-span-2">
                  <UserPlus className="size-3.5" /> Add Call
                </ToolButton>
              </div>

              <button
                type="button"
                onClick={() => setDispoOpen((o) => !o)}
                aria-expanded={dispoOpen}
                className="press flex w-full items-center gap-2 rounded-[10px] border border-border/80 px-2.5 py-2 text-[11.5px] font-medium text-foreground/85 outline-none hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex-1 text-left">Dispositions</span>
                {leadState.disposition ? (
                  <span className="truncate text-[10.5px] text-live">
                    {leadState.disposition}
                  </span>
                ) : null}
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    dispoOpen && "rotate-180",
                  )}
                />
              </button>

              {dispoOpen ? (
                <div className="grid gap-1">
                  {DISPOSITIONS.map((d) => {
                    const selected = leadState.disposition === d;
                    const destructive = d === "Not Interested" || d === "Wrong Number";
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectDisposition(d)}
                        className={cn(
                          "flex items-center justify-between rounded-[9px] border px-2.5 py-1.5 text-left text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? destructive
                              ? "border-destructive/60 bg-destructive/12 text-destructive"
                              : "border-live/55 bg-live/12 text-live"
                            : "border-border/70 text-muted-foreground hover:border-gold/40 hover:text-foreground",
                        )}
                      >
                        {d}
                        {selected ? (
                          <StatusDot tone={destructive ? "danger" : "live"} />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {dialogs}
    </div>
  );
}

function ChooserDialog({
  open,
  onOpenChange,
  title,
  description,
  options,
  actionLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  options: { id: string; label: string; detail: string }[];
  actionLabel: string;
  onConfirm: (label: string) => void;
}) {
  const [selected, setSelected] = useState(options[0]?.id ?? "");
  const current = options.find((o) => o.id === selected) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-panel sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="rounded-lg border border-border bg-panel-raised px-3 py-3 text-[12.5px] leading-relaxed text-muted-foreground">
            No live data available yet — the agent and department directory is not connected to
            VICIdial.
          </p>
        ) : null}
        <ul className="grid gap-1.5" role="radiogroup" aria-label={title}>
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected === o.id}
                onClick={() => setSelected(o.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected === o.id
                    ? "border-gold/60 bg-gold/10"
                    : "border-border bg-panel-raised hover:border-gold/35",
                )}
              >
                <span>
                  <span className="block text-[12.5px] text-foreground">{o.label}</span>
                  <span className="block label-caps">{o.detail}</span>
                </span>
                {selected === o.id ? <StatusDot tone="live" /> : null}
              </button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button
            disabled={!current}
            onClick={() => {
              if (!current) return;
              onConfirm(current.label);
              onOpenChange(false);
            }}
            className="bg-gold text-primary-foreground hover:bg-gold-soft"
          >
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
