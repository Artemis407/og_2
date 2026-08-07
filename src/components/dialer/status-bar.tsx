import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, PhoneOff } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { StatusDot, ToolButton, Waveform } from "./primitives";
import { AppointmentDrawer } from "./appointment-drawer";
import { cn } from "@/lib/utils";

export function StatusBar() {
  const {
    callStatus,
    lines,
    callsToday,
    lead,
    getNextLead,
    getPreviousLead,
    endCall,
    recording,
    onHold,
    appointmentsToday,
    openComingSoon,
    hasLead,
  } = useDialer();
  const [apptOpen, setApptOpen] = useState(false);

  const connected = callStatus === "connected";

  return (
    <footer className="flex h-12 shrink-0 items-center gap-4 border-t border-border bg-[#101317] px-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <div className="flex shrink-0 items-center gap-2">
        <span className="label-caps">Dialer Status</span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2.5 py-1",
            connected ? "border-live/40 bg-live/[0.09]" : "border-border/80 bg-white/[0.025]",
          )}
        >
          <StatusDot tone={connected ? "live" : "idle"} />
          <span
            className={cn(
              "text-[11px] font-medium",
              connected ? "text-live" : "text-muted-foreground",
            )}
          >
            {connected ? "Connected" : callStatus === "dialing" ? "Dialing" : "Standby"}
          </span>
        </span>
      </div>

      <dl className="hidden shrink-0 items-center gap-3.5 border-l border-border pl-4 xl:flex">
        <Metric label="Lines" value={`${connected ? lines : 0}/${lines}`} />
        <Metric label="Calls" value={String(callsToday)} />
        <Metric label="Rank" value={hasLead ? lead.rank : "—"} />
        <Metric label="Attempt" value={hasLead ? `#${lead.attempt}` : "—"} />
        <Metric
          label="Last"
          value={hasLead ? (lead.lastContact.split(" · ")[0] ?? lead.lastContact) : "—"}
        />
      </dl>

      <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 2xl:flex">
        <Waveform active={recording && !onHold} bars={24} tone="live" />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ToolButton onClick={getPreviousLead} title="Previous lead">
          <ChevronLeft className="size-3.5" /> Previous
        </ToolButton>
        <ToolButton
          tone="danger"
          onClick={endCall}
          disabled={callStatus === "idle" || callStatus === "ended"}
        >
          <PhoneOff className="size-3.5" /> End Call
        </ToolButton>
        <ToolButton onClick={getNextLead} title="Next lead">
          Next <ChevronRight className="size-3.5" />
        </ToolButton>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-l border-border pl-4">
        <div className="hidden 2xl:block">
          <span className="label-caps">Appts Today</span>
          <div className="font-numeric text-[15px] font-semibold text-gold">
            {appointmentsToday}
          </div>
        </div>
        <ToolButton onClick={() => setApptOpen(true)} tone="gold">
          <CalendarDays className="size-3.5" /> Book
        </ToolButton>
        <ToolButton
          onClick={() =>
            openComingSoon(
              "Team Calendar",
              "A full week/month calendar across every rep is planned. The booking flow for the active lead is live today.",
            )
          }
        >
          View Calendar
        </ToolButton>
      </div>

      <AppointmentDrawer open={apptOpen} onOpenChange={setApptOpen} />
    </footer>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="shrink-0">
      <dt className="label-caps">{label}</dt>
      <dd className="font-numeric text-[12.5px] text-foreground">{value}</dd>
    </div>
  );
}
