import {
  CalendarCheck,
  ChevronRight,
  Mic,
  Pause,
  PhoneCall,
  Save,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { GlassPanel } from "./primitives";

/**
 * Marketing demonstration of the Artemis AI Voice Agent operating inside the
 * cockpit. Deliberately a presentation-only composition built from the shared
 * Artemis token language (violet `.cc-theme` accents, hairline borders, dark
 * glass panels) — it renders no live dialer state, no VICIdial session and no
 * customer data.
 */

const NAV = [
  "Dashboard",
  "Conversations",
  "Call Center",
  "Calendar",
  "Customers",
  "Analytics",
  "Settings",
];

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-cc-muted">
      {children}
    </p>
  );
}

function FakeField({ placeholder }: { placeholder: string }) {
  return (
    <div className="flex h-8 items-center rounded-lg border border-cc-border-soft bg-cc-panel-2 px-2.5 text-[11.5px] text-cc-muted">
      {placeholder}
    </div>
  );
}

function MiniButton({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "violet" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium",
        tone === "violet" && "border-cc-violet/50 bg-cc-violet/20 text-foreground",
        tone === "danger" && "border-[#f2555a]/40 bg-[#f2555a]/12 text-[#ff8a8e]",
        tone === "default" && "border-cc-border-soft bg-cc-panel-2 text-cc-text/80",
      )}
    >
      {children}
    </span>
  );
}

function OnTheAir() {
  return (
    <div className="relative flex size-14 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-[#ff3b6b]/60 shadow-[0_0_18px_rgba(255,59,107,0.45)]"
      />
      <img
        src="/assets/on-the-air-logo.png"
        alt="Artemis On The Air indicator — the AI voice agent is live on a call"
        width={56}
        height={56}
        loading="lazy"
        decoding="async"
        className="size-full rounded-full object-contain p-0.5"
      />
    </div>
  );
}

export function VoiceAgentConsole({ className }: { className?: string }) {
  return (
    <GlassPanel className={cn("overflow-hidden p-0", className)}>
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-[168px] shrink-0 flex-col border-r border-cc-border bg-cc-bg-2/80 p-3 sm:flex">
          <div className="flex items-center gap-2 px-1 pb-3">
            <span className="size-4 rounded-[5px] bg-gradient-to-br from-[#a78bfa] to-[#6366f1]" />
            <span className="font-display text-[11px] font-semibold tracking-[0.24em] text-foreground">
              ARTEMIS
            </span>
          </div>
          <ul className="space-y-0.5">
            {NAV.map((item, i) => (
              <li
                key={item}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-[11.5px]",
                  i === 0
                    ? "border border-cc-violet/35 bg-cc-violet/[0.14] text-foreground"
                    : "text-cc-muted",
                )}
              >
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2 rounded-lg border border-cc-border-soft bg-cc-panel-2 px-2 py-1.5">
            <UserRound className="size-3.5 text-cc-muted" />
            <div className="min-w-0">
              <p className="truncate text-[11px] text-foreground">Demo Agent</p>
              <p className="text-[9.5px] text-cc-muted">Admin</p>
            </div>
          </div>
        </aside>

        {/* Workspace */}
        <div className="min-w-0 flex-1 p-3.5">
          <div className="flex items-start justify-between gap-3 border-b border-cc-border pb-3">
            <div className="min-w-0">
              <Label>Current Call</Label>
              <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                Inbound · Qualification
                <span className="ml-2 font-normal text-cc-muted">AI voice agent handling</span>
              </p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <MiniButton>
                <Mic className="size-3" /> Mute
              </MiniButton>
              <div className="flex items-center gap-1">
                <Label>Lines</Label>
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={cn(
                      "grid size-5 place-items-center rounded-md border text-[10px]",
                      n === 3
                        ? "border-cc-violet/50 bg-cc-violet/20 text-foreground"
                        : "border-cc-border-soft text-cc-muted",
                    )}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-cc-border bg-cc-panel-2/70 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <PhoneCall className="size-4 text-cc-violet" />
                <div>
                  <Label>Agent Status</Label>
                  <p className="text-[13px] font-semibold text-foreground">Connecting</p>
                </div>
              </div>
              <OnTheAir />
              <MiniButton>
                <Pause className="size-3" /> Pause
              </MiniButton>
            </div>

            <div className="mt-3 grid gap-2">
              <div>
                <Label>Manual Dial</Label>
                <div className="mt-1 flex gap-2">
                  <div className="flex-1">
                    <FakeField placeholder="Phone number" />
                  </div>
                  <MiniButton tone="violet">
                    <PhoneCall className="size-3" /> Dial
                  </MiniButton>
                </div>
              </div>
              <div>
                <Label>Disposition</Label>
                <div className="mt-1 flex flex-wrap gap-2">
                  <div className="min-w-[110px] flex-1">
                    <FakeField placeholder="Select result" />
                  </div>
                  <div className="min-w-[120px] flex-1">
                    <FakeField placeholder="Notes" />
                  </div>
                  <MiniButton>
                    <Save className="size-3" /> Save
                  </MiniButton>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-cc-border-soft bg-cc-panel-2/60 p-3">
              <Label>Current Customer</Label>
              <p className="mt-1.5 text-[12px] text-cc-muted">Awaiting record match</p>
            </div>
            <div className="rounded-xl border border-cc-border-soft bg-cc-panel-2/60 p-3">
              <div className="flex items-center justify-between">
                <Label>Customer Journey</Label>
                <ChevronRight className="size-3.5 text-cc-muted" />
              </div>
              <div className="mt-1.5 flex items-center justify-between rounded-lg border border-cc-border-soft px-2 py-1.5 text-[11.5px] text-cc-text/85">
                New Lead <span className="text-cc-violet">→</span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cc-border pt-3">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-cc-muted">
              Dialer Status · <span className="text-cc-text/80">Standby</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <MiniButton tone="danger">End Call</MiniButton>
              <MiniButton tone="violet">
                <CalendarCheck className="size-3" /> Book
              </MiniButton>
              <MiniButton>View Calendar</MiniButton>
            </div>
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}
