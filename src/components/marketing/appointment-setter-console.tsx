import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  MessageSquare,
  PhoneCall,
  Save,
  UserPlus,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { GlassPanel } from "./primitives";

/**
 * Marketing demonstration of an Artemis AI appointment-setting workflow inside
 * the cockpit. Presentation-only, built from the same shared Artemis token
 * language as `VoiceAgentConsole` (violet `.cc-theme` accents, hairline
 * borders, dark glass). It renders no live dialer state, no VICIdial session
 * and no real customer data — every value below is illustrative.
 */

const NAV = [
  "Dashboard",
  "Leads",
  "Conversations",
  "Calendar",
  "Customers",
  "Analytics",
  "Settings",
];

const STAGES = ["New Lead", "Contacted", "Qualified", "Appointment Booked"] as const;

const QUALIFICATION: { label: string; value: string }[] = [
  { label: "Service requested", value: "Pool design consultation" },
  { label: "Location", value: "Service area — verified" },
  { label: "Timeline", value: "Next 60 days" },
  { label: "Budget range", value: "Meets criteria" },
  { label: "Decision maker", value: "Both owners available" },
];

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-cc-muted">
      {children}
    </p>
  );
}

function MiniButton({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "violet";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium",
        tone === "violet"
          ? "border-cc-violet/50 bg-cc-violet/20 text-foreground"
          : "border-cc-border-soft bg-cc-panel-2 text-cc-text/80",
      )}
    >
      {children}
    </span>
  );
}

export function AppointmentSetterConsole({ className }: { className?: string }) {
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
                  i === 1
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
              <Label>Current Prospect</Label>
              <p className="mt-1 truncate text-[13px] font-semibold text-foreground">
                Sample Lead · Web Form
                <span className="ml-2 font-normal text-cc-muted">Status: Qualified</span>
              </p>
            </div>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-cc-violet/45 bg-cc-violet/[0.14] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground sm:inline-flex">
              <MessageSquare className="size-3" /> Scheduling Appointment
            </span>
          </div>

          {/* Workflow status */}
          <div className="mt-3 rounded-xl border border-cc-border bg-cc-panel-2/70 p-3">
            <Label>Workflow Status</Label>
            <ol className="mt-2 flex flex-wrap items-center gap-1.5">
              {STAGES.map((stage, i) => (
                <li key={stage} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-lg border px-2 py-1 text-[11px]",
                      i === STAGES.length - 1
                        ? "border-cc-violet/50 bg-cc-violet/20 text-foreground"
                        : "border-cc-border-soft text-cc-muted",
                    )}
                  >
                    {stage}
                  </span>
                  {i < STAGES.length - 1 ? (
                    <span aria-hidden="true" className="text-cc-violet">
                      →
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-3 grid gap-2.5 lg:grid-cols-2">
            {/* Qualification */}
            <div className="rounded-xl border border-cc-border-soft bg-cc-panel-2/60 p-3">
              <Label>Qualification</Label>
              <ul className="mt-2 space-y-1.5">
                {QUALIFICATION.map((row) => (
                  <li key={row.label} className="flex items-start justify-between gap-3">
                    <span className="text-[11.5px] text-cc-muted">{row.label}</span>
                    <span className="flex items-center gap-1.5 text-right text-[11.5px] text-cc-text/85">
                      <CheckCircle2 className="mt-[1px] size-3 shrink-0 text-cc-violet" />
                      {row.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Appointment */}
            <div className="rounded-xl border border-cc-border-soft bg-cc-panel-2/60 p-3">
              <div className="flex items-center justify-between">
                <Label>Appointment</Label>
                <CalendarDays className="size-3.5 text-cc-muted" />
              </div>
              <div className="mt-2 space-y-1.5 text-[11.5px]">
                <div className="flex justify-between gap-3">
                  <span className="text-cc-muted">Date</span>
                  <span className="text-cc-text/85">Thu, Mar 14</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-cc-muted">Time</span>
                  <span className="text-cc-text/85">10:30 AM</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-cc-muted">Representative</span>
                  <span className="text-cc-text/85">Assigned — Design Team</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-cc-muted">Status</span>
                  <span className="flex items-center gap-1.5 text-foreground">
                    <CalendarCheck className="size-3 text-cc-violet" /> Confirmed
                  </span>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-5 gap-1" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "grid h-6 place-items-center rounded-md border text-[10px]",
                      i === 6
                        ? "border-cc-violet/50 bg-cc-violet/20 text-foreground"
                        : "border-cc-border-soft text-cc-muted",
                    )}
                  >
                    {10 + i}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cc-border pt-3">
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-cc-muted">
              Appointment Setter · <span className="text-cc-text/80">Active workflow</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <MiniButton>
                <PhoneCall className="size-3" /> Call
              </MiniButton>
              <MiniButton>
                <MessageSquare className="size-3" /> Message
              </MiniButton>
              <MiniButton tone="violet">
                <CalendarCheck className="size-3" /> Schedule
              </MiniButton>
              <MiniButton>Confirm</MiniButton>
              <MiniButton>
                <Save className="size-3" /> Save Notes
              </MiniButton>
              <MiniButton>
                <UserPlus className="size-3" /> Assign
              </MiniButton>
              <MiniButton>View Calendar</MiniButton>
            </div>
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}
