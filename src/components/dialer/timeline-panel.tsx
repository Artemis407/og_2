import { useState } from "react";
import { CalendarCheck, Mail, MessageSquare, Phone, Tag } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { Panel, PanelHeader, StatusDot } from "./primitives";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { TimelineEvent } from "@/lib/dialer/data";

const KIND_ICON = {
  call: Phone,
  sms: MessageSquare,
  email: Mail,
  disposition: Tag,
  appointment: CalendarCheck,
  note: Tag,
} as const;

export function TimelinePanel() {
  const [allOpen, setAllOpen] = useState(false);
  const { lead, leadState } = useDialer();

  return (
    <Panel className="min-w-0 flex-1">
      <PanelHeader
        title="Customer Timeline"
        right={
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="font-instrument text-[10px] uppercase tracking-[0.07em] text-gold hover:underline"
          >
            View All Activity
          </button>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <TimelineList />
      </div>

      <Sheet open={allOpen} onOpenChange={setAllOpen}>
        <SheetContent side="right" className="w-full border-border bg-panel sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <div className="label-caps text-gold">Activity</div>
            <SheetTitle className="font-display text-xl">{lead.name}</SheetTitle>
            <SheetDescription>
              {leadState.timeline.length} recorded events for this lead.
            </SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto p-5">
            <TimelineList expanded />
          </div>
        </SheetContent>
      </Sheet>
    </Panel>
  );
}

export function TimelineList({ expanded = false }: { expanded?: boolean }) {
  const { leadState, callStatus } = useDialer();
  const [detail, setDetail] = useState<TimelineEvent | null>(null);
  const events = leadState.timeline;

  if (events.length === 0) {
    return (
      <p className="text-[13px] leading-[1.65] text-muted-foreground">
        No activity recorded yet.{" "}
        {callStatus === "idle"
          ? "Start dialing, send a message, or set a disposition and events will appear here."
          : "Events will appear as the call progresses."}
      </p>
    );
  }

  return (
    <>
      <ol className={cn("space-y-2", expanded && "space-y-2.5")}>
        {events.map((e) => {
          const Icon = KIND_ICON[e.kind] ?? Tag;
          return (
            <li
              key={e.id}
              className="group/event hover-lift flex animate-fade-up items-start gap-3 rounded-xl border border-border panel-raised-surface p-3 hover:border-gold/20"
            >
              <span
                className={cn(
                  "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border",
                  e.kind === "disposition"
                    ? "border-gold/35 bg-gold/10 text-gold"
                    : e.kind === "appointment"
                      ? "border-gold/25 bg-gold/[0.07] text-gold-soft"
                      : "border-live/30 bg-live/10 text-live",
                )}
              >
                <Icon className="size-3.5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-medium text-foreground">{e.title}</span>
                  <button
                    type="button"
                    onClick={() => setDetail(e)}
                    className="shrink-0 font-instrument text-[9.5px] uppercase tracking-[0.07em] text-gold opacity-0 transition-opacity hover:underline focus-visible:opacity-100 group-hover/event:opacity-100 md:opacity-60"
                  >
                    View
                  </button>
                </div>
                <p className="mt-0.5 truncate text-[12px] leading-relaxed text-muted-foreground">
                  {e.detail}
                </p>
                <span className="mt-1 block font-numeric text-[10px] text-muted-foreground/70">
                  {e.at}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="border-border bg-panel sm:max-w-md">
          <DialogHeader>
            <div className="label-caps text-gold">Timeline event</div>
            <DialogTitle className="font-display text-lg">{detail?.title}</DialogTitle>
            <DialogDescription>{detail?.at}</DialogDescription>
          </DialogHeader>
          <p className="rounded-lg border border-border bg-panel-raised p-3 text-[12.5px] leading-relaxed text-foreground">
            {detail?.detail}
          </p>
          <DialogFooter>
            <Button
              onClick={() => setDetail(null)}
              className="bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function LiveBadge({ active }: { active: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <StatusDot tone={active ? "live" : "idle"} />
      <span
        className={cn(
          "font-instrument text-[9px] uppercase tracking-[0.08em]",
          active ? "text-live" : "text-muted-foreground",
        )}
      >
        {active ? "Live" : "Idle"}
      </span>
    </span>
  );
}
