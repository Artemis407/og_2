import { useState } from "react";
import {
  Delete,
  Grid3x3,
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Shuffle,
  UserPlus,
} from "lucide-react";

import { DISPOSITIONS, PARTICIPANTS, TRANSFER_TARGETS } from "@/lib/dialer/data";
import { formatDuration, useDialer } from "@/lib/dialer/store";
import { Panel, PanelHeader, StatusDot, ToolButton, Waveform } from "./primitives";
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

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export function LiveCallPanel() {
  const {
    callStatus,
    seconds,
    muted,
    onHold,
    recording,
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
  } = useDialer();

  const [keypadOpen, setKeypadOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [digits, setDigits] = useState("");

  const live = callStatus === "connected";

  return (
    <Panel className="w-[236px] shrink-0">
      <PanelHeader
        title="Live Call Controls"
        right={
          <span className="flex items-center gap-1.5">
            <StatusDot tone={live && !onHold ? "live" : onHold ? "warn" : "idle"} />
            <span className="font-instrument text-[10px] tabular-nums text-foreground">
              {formatDuration(seconds)}
            </span>
          </span>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
        <div className="rounded-lg border border-border bg-panel-raised p-2.5">
          <div className="flex items-center justify-between">
            <span className="label-caps">Recording</span>
            <span
              className={cn(
                "text-[11px] font-medium",
                recording ? "text-live" : "text-muted-foreground",
              )}
            >
              {recording ? "On" : "Standby"}
            </span>
          </div>
          <Waveform active={recording && !onHold} bars={22} className="mt-2" tone="live" />
        </div>

        <button
          type="button"
          onClick={startDialing}
          disabled={live || callStatus === "dialing"}
          className="press flex items-center justify-center gap-2 rounded-[11px] border border-gold/40 bg-gradient-to-b from-gold/[0.18] to-gold/[0.09] py-2.5 text-[12.5px] font-semibold text-gold shadow-raised hover:border-gold/60 hover:from-gold/[0.24] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PhoneCall className="size-4" />
          {callStatus === "dialing" ? "Dialing…" : "Start Dialing"}
        </button>

        <button
          type="button"
          onClick={endCall}
          disabled={callStatus === "idle" || callStatus === "ended"}
          className="press flex items-center justify-center gap-2 rounded-[11px] border border-destructive/45 bg-destructive/[0.1] py-2.5 text-[12.5px] font-semibold text-destructive shadow-raised hover:border-destructive/60 hover:bg-destructive/[0.16] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PhoneOff className="size-4" />
          End Call
        </button>

        <div className="grid grid-cols-2 gap-2">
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

        <div className="mt-1">
          <div className="mb-2 flex items-center justify-between">
            <span className="label-caps">Disposition</span>
            {leadState.disposition ? (
              <span className="text-[11px] font-medium text-live">
                Saved
              </span>
            ) : null}
          </div>
          <div className="grid gap-1.5">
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
                    "flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? destructive
                        ? "border-destructive/60 bg-destructive/12 text-destructive"
                        : "border-live/55 bg-live/12 text-live"
                      : "border-border bg-panel-raised text-muted-foreground hover:border-gold/40 hover:text-foreground",
                  )}
                >
                  {d}
                  {selected ? <StatusDot tone={destructive ? "danger" : "live"} /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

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

      {/* Transfer */}
      <ChooserDialog
        open={transferOpen}
        onOpenChange={setTransferOpen}
        title="Transfer Call"
        description="Select an agent or department for a warm transfer."
        options={TRANSFER_TARGETS}
        actionLabel="Transfer"
        onConfirm={(label) => transferCall(label)}
      />

      {/* Add call */}
      <ChooserDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Participant"
        description="Bring another party onto the active call."
        options={PARTICIPANTS}
        actionLabel="Add to call"
        onConfirm={(label) => addCall(label)}
      />

      {/* Disposition prompt after End Call */}
      <Dialog open={dispositionPromptOpen} onOpenChange={setDispositionPromptOpen}>
        <DialogContent className="border-border bg-panel sm:max-w-md">
          <DialogHeader>
            <div className="label-caps text-gold">Wrap-up required</div>
            <DialogTitle className="font-display text-xl">Disposition this call</DialogTitle>
            <DialogDescription>
              {lead.name} · {formatDuration(seconds)} · recording saved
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
    </Panel>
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
  const [selected, setSelected] = useState(options[0]!.id);
  const current = options.find((o) => o.id === selected)!;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-panel sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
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
            onClick={() => {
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
