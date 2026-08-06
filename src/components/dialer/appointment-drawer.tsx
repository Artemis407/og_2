import { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, MapPin, User } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { MetaRow, StatusDot } from "./primitives";

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function buildMonth(anchor: Date) {
  const first = startOfMonth(anchor);
  const offset = first.getDay();
  const days: (Date | null)[] = Array.from({ length: offset }, () => null);
  const total = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  for (let i = 1; i <= total; i += 1) {
    days.push(new Date(anchor.getFullYear(), anchor.getMonth(), i));
  }
  return days;
}

function buildWeek(anchor: Date) {
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - anchor.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function AppointmentDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { lead, territoryRep, slots, scheduleAppointment } = useDialer();
  const today = useMemo(() => new Date(), []);
  const [anchor, setAnchor] = useState(today);
  const [view, setView] = useState<"month" | "week">("month");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ dateLabel: string; time: string } | null>(null);

  const days = view === "month" ? buildMonth(anchor) : buildWeek(anchor);

  const shift = (dir: 1 | -1) => {
    const next = new Date(anchor);
    if (view === "month") next.setMonth(anchor.getMonth() + dir);
    else next.setDate(anchor.getDate() + dir * 7);
    setAnchor(next);
  };

  const dateLabel = (d: Date) =>
    d.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

  const confirm = () => {
    if (!selectedDay || !selectedSlot) return;
    scheduleAppointment({
      dateISO: selectedDay.toISOString(),
      dateLabel: dateLabel(selectedDay),
      time: selectedSlot,
      rep: territoryRep.name,
    });
    setConfirmed({ dateLabel: dateLabel(selectedDay), time: selectedSlot });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          setConfirmed(null);
          setSelectedSlot(null);
        }
      }}
    >
      <SheetContent side="right" className="w-full border-border bg-panel sm:max-w-2xl">
        <SheetHeader className="border-b border-border pb-4">
          <div className="label-caps text-gold">Schedule appointment</div>
          <SheetTitle className="font-display text-xl">On-site assessment</SheetTitle>
          <SheetDescription>
            {lead.name} · {lead.address}
          </SheetDescription>
        </SheetHeader>

        {confirmed ? (
          <div className="p-5">
            <div className="rounded-sm border border-live/45 bg-live/10 p-5 text-center">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-live/20 text-live">
                <Check className="size-5" />
              </span>
              <h3 className="mt-3 font-display text-lg text-foreground">Appointment confirmed</h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {confirmed.dateLabel} at {confirmed.time} with {territoryRep.name}
              </p>
            </div>
            <dl className="mt-4 rounded-sm border border-border bg-panel-raised p-3">
              <MetaRow label="Customer" value={lead.name} />
              <MetaRow label="Phone" value={lead.phone} />
              <MetaRow label="Email" value={lead.email} />
              <MetaRow label="Address" value={lead.address} />
              <MetaRow label="Territory rep" value={`${territoryRep.name} · ${territoryRep.phone}`} />
              <MetaRow label="Notifications" value="SMS + email sent (simulated)" />
            </dl>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                className="border-border"
                onClick={() => {
                  setConfirmed(null);
                  setSelectedSlot(null);
                }}
              >
                Book another
              </Button>
              <Button
                className="bg-gold text-primary-foreground hover:bg-gold-soft"
                onClick={() => onOpenChange(false)}
              >
                Back to cockpit
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 md:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-gold" />
                  <span className="font-display text-[15px] text-foreground">
                    {anchor.toLocaleDateString([], { month: "long", year: "numeric" })}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setView(view === "month" ? "week" : "month")}
                    className="rounded-sm border border-border bg-panel-raised px-2 py-1 font-instrument text-[10px] uppercase tracking-[0.12em] text-muted-foreground hover:text-gold"
                  >
                    {view === "month" ? "Week view" : "Month view"}
                  </button>
                  <button
                    type="button"
                    aria-label="Previous"
                    onClick={() => shift(-1)}
                    className="grid size-7 place-items-center rounded-sm border border-border bg-panel-raised text-muted-foreground hover:text-gold"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next"
                    onClick={() => shift(1)}
                    className="grid size-7 place-items-center rounded-sm border border-border bg-panel-raised text-muted-foreground hover:text-gold"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                  <div key={i} className="label-caps text-center">
                    {d}
                  </div>
                ))}
                {days.map((d, i) => {
                  if (!d) return <div key={`e-${i}`} />;
                  const past = d < new Date(today.toDateString());
                  const selected = selectedDay?.toDateString() === d.toDateString();
                  return (
                    <button
                      key={d.toISOString()}
                      type="button"
                      disabled={past}
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedDay(d);
                        setSelectedSlot(null);
                      }}
                      className={cn(
                        "aspect-square rounded-sm border text-[12px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        past
                          ? "border-transparent text-muted-foreground/40"
                          : selected
                            ? "border-gold/70 bg-gold/15 text-gold"
                            : "border-border bg-panel-raised text-foreground hover:border-gold/40",
                      )}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <div className="label-caps mb-2 flex items-center gap-1.5">
                  <Clock className="size-3" /> Available slots
                </div>
                {selectedDay ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    {slots.map((s, idx) => {
                      const unavailable = idx % 4 === 1;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={unavailable}
                          aria-pressed={selectedSlot === s}
                          onClick={() => setSelectedSlot(s)}
                          className={cn(
                            "rounded-sm border py-2 font-instrument text-[11px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            unavailable
                              ? "border-border/60 text-muted-foreground/40 line-through"
                              : selectedSlot === s
                                ? "border-live/60 bg-live/12 text-live"
                                : "border-border bg-panel-raised text-foreground hover:border-gold/40 hover:text-gold",
                          )}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[12px] text-muted-foreground">
                    Select a day to load the territory rep's availability.
                  </p>
                )}
              </div>
            </div>

            <aside className="space-y-3">
              <div className="rounded-sm border border-border bg-panel-raised p-3">
                <div className="label-caps mb-1.5 flex items-center gap-1.5">
                  <User className="size-3" /> Territory rep
                </div>
                <div className="text-[13px] text-foreground">{territoryRep.name}</div>
                <div className="text-[11.5px] text-muted-foreground">{territoryRep.role}</div>
                <div className="mt-2 flex items-center gap-1.5">
                  <StatusDot tone="live" />
                  <span className="font-instrument text-[10px] uppercase tracking-[0.12em] text-live">
                    Accepting bookings
                  </span>
                </div>
              </div>

              <div className="rounded-sm border border-border bg-panel-raised p-3">
                <div className="label-caps mb-1.5 flex items-center gap-1.5">
                  <MapPin className="size-3" /> Customer
                </div>
                <dl>
                  <MetaRow label="Name" value={lead.name} />
                  <MetaRow label="Phone" value={lead.phone} />
                  <MetaRow label="Email" value={lead.email} />
                  <MetaRow label="Address" value={lead.address} />
                </dl>
              </div>

              <div className="rounded-sm border border-border bg-panel-raised p-3">
                <div className="label-caps mb-1.5">Selected</div>
                <div className="text-[13px] text-foreground">
                  {selectedDay ? dateLabel(selectedDay) : "No date"}
                  {selectedSlot ? ` · ${selectedSlot}` : ""}
                </div>
                <Button
                  disabled={!selectedDay || !selectedSlot}
                  onClick={confirm}
                  className="mt-3 w-full bg-gold text-primary-foreground hover:bg-gold-soft"
                >
                  Confirm appointment
                </Button>
              </div>
            </aside>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
