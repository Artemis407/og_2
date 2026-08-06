import { useState } from "react";
import {
  CalendarPlus,
  Check,
  Mail,
  MessageSquare,
  Phone,
  Pencil,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";

import { JOURNEY_STAGES } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { cn } from "@/lib/utils";
import { DemoTag, MetaRow, Panel, PanelHeader, StatusDot, ToolButton } from "./primitives";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AppointmentDrawer } from "./appointment-drawer";

export function RightRail() {
  const {
    lead,
    leadState,
    sendSMS,
    sendEmail,
    addNote,
    updateNote,
    deleteNote,
    openComingSoon,
  } = useDialer();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [apptOpen, setApptOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const stageIndex = JOURNEY_STAGES.indexOf(leadState.stage);

  return (
    <div className="flex w-[292px] shrink-0 flex-col gap-2.5 overflow-y-auto">
      {/* Contact card */}
      <Panel>
        <PanelHeader
          title="Contact"
          icon={<UserRound className="size-3.5" />}
          right={<DemoTag>Demo</DemoTag>}
        />
        <div className="p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-sm border border-gold/30 bg-gold/10 font-instrument text-[13px] text-gold">
              {lead.name
                .split(" ")
                .map((p) => p[0])
                .join("")}
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-[15px] text-foreground">{lead.name}</div>
              <div className="truncate text-[11.5px] text-muted-foreground">
                {lead.city}, {lead.state} · Score {lead.score}
              </div>
            </div>
          </div>

          <dl className="mt-3 border-t border-border pt-2">
            <MetaRow label="Phone" value={lead.phone} />
            <MetaRow label="Alt" value={lead.altPhone} />
            <MetaRow label="Email" value={lead.email} />
            <MetaRow label="List" value={lead.list} />
            <MetaRow label="Source" value={lead.source} />
            <MetaRow label="Best time" value={lead.bestTime} />
          </dl>

          <div className="mt-2 flex flex-wrap gap-1">
            {lead.tags.map((t) => (
              <span
                key={t}
                className="rounded-sm border border-border bg-panel-raised px-1.5 py-0.5 font-instrument text-[9px] uppercase tracking-[0.1em] text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <ToolButton onClick={() => sendSMS("Savings summary link delivered")}>
              <MessageSquare className="size-3.5" /> SMS
            </ToolButton>
            <ToolButton onClick={() => sendEmail("Westview savings breakdown")}>
              <Mail className="size-3.5" /> Email
            </ToolButton>
            <ToolButton className="col-span-2" tone="gold" onClick={() => setProfileOpen(true)}>
              View Full Profile
            </ToolButton>
          </div>
        </div>
      </Panel>

      {/* Journey */}
      <Panel>
        <PanelHeader title="Customer Journey" />
        <ol className="p-3">
          {JOURNEY_STAGES.map((stage, i) => {
            const done = i < stageIndex;
            const current = i === stageIndex;
            return (
              <li key={stage} className="flex items-start gap-2.5">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border text-[10px]",
                      done
                        ? "border-live/60 bg-live/15 text-live"
                        : current
                          ? "border-gold/70 bg-gold/15 text-gold"
                          : "border-border bg-panel-raised text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="size-3" /> : i + 1}
                  </span>
                  {i < JOURNEY_STAGES.length - 1 ? (
                    <span
                      className={cn("my-0.5 h-5 w-px", done ? "bg-live/40" : "bg-border")}
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
                <div className="pb-0.5">
                  <div
                    className={cn(
                      "text-[12.5px]",
                      current ? "text-gold" : done ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {stage}
                  </div>
                  {current ? (
                    <div className="flex items-center gap-1.5">
                      <StatusDot tone="live" />
                      <span className="label-caps text-live">Current stage</span>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </Panel>

      {/* Appointment */}
      <Panel>
        <PanelHeader title="Appointment" />
        <div className="p-3">
          {leadState.appointment ? (
            <div className="rounded-sm border border-live/40 bg-live/8 p-2.5">
              <div className="label-caps text-live">Scheduled</div>
              <div className="mt-1 text-[13px] text-foreground">
                {leadState.appointment.dateLabel}
              </div>
              <div className="text-[12px] text-muted-foreground">
                {leadState.appointment.time} · {leadState.appointment.rep}
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-muted-foreground">
              No appointment on file. Book an on-site assessment while intent is high.
            </p>
          )}
          <div className="mt-2.5 grid gap-1.5">
            <ToolButton tone="gold" onClick={() => setApptOpen(true)}>
              <CalendarPlus className="size-3.5" /> Schedule Appointment
            </ToolButton>
            <ToolButton
              onClick={() =>
                openComingSoon(
                  "Team Calendar",
                  "The full multi-rep calendar shell is on the roadmap. Booking an appointment for the active lead works today.",
                )
              }
            >
              View Calendar
            </ToolButton>
          </div>
        </div>
      </Panel>

      {/* Notes */}
      <Panel className="min-h-[190px]">
        <PanelHeader
          title="Notes"
          right={
            <button
              type="button"
              onClick={() => setNotesOpen(true)}
              className="font-instrument text-[10px] uppercase tracking-[0.12em] text-gold hover:underline"
            >
              View All Notes
            </button>
          }
        />
        <div className="flex min-h-0 flex-1 flex-col p-3">
          <div className="flex gap-1.5">
            <label className="sr-only" htmlFor="note-draft">
              New note
            </label>
            <input
              id="note-draft"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a note…"
              className="flex-1 rounded-sm border border-border bg-panel-raised px-2 py-1.5 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <ToolButton
              tone="gold"
              disabled={!draft.trim()}
              onClick={() => {
                addNote(draft.trim());
                setDraft("");
              }}
            >
              <Plus className="size-3.5" />
              <span className="sr-only">Add note</span>
            </ToolButton>
          </div>

          <ul className="mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
            {leadState.notes.length === 0 ? (
              <li className="text-[12px] text-muted-foreground">No notes yet for this lead.</li>
            ) : (
              leadState.notes.slice(0, 4).map((n) => (
                <li key={n.id} className="rounded-sm border border-border bg-panel-raised p-2">
                  {editingId === n.id ? (
                    <div className="space-y-1.5">
                      <textarea
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        rows={3}
                        className="w-full rounded-sm border border-border bg-panel px-2 py-1.5 text-[12px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <div className="flex gap-1.5">
                        <ToolButton
                          tone="gold"
                          onClick={() => {
                            updateNote(n.id, editDraft);
                            setEditingId(null);
                          }}
                        >
                          Save
                        </ToolButton>
                        <ToolButton onClick={() => setEditingId(null)}>Cancel</ToolButton>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-[12px] leading-relaxed text-foreground">{n.body}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="label-caps">{n.at}</span>
                        <span className="flex gap-1">
                          <button
                            type="button"
                            aria-label="Edit note"
                            onClick={() => {
                              setEditingId(n.id);
                              setEditDraft(n.body);
                            }}
                            className="text-muted-foreground hover:text-gold"
                          >
                            <Pencil className="size-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete note"
                            onClick={() => deleteNote(n.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </span>
                      </div>
                    </>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      </Panel>

      {/* Full profile drawer */}
      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent side="right" className="w-full border-border bg-panel sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <div className="label-caps text-gold">Lead profile</div>
            <SheetTitle className="font-display text-xl">{lead.name}</SheetTitle>
            <SheetDescription>{lead.address}</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 overflow-y-auto p-5">
            <section className="rounded-sm border border-border bg-panel-raised p-3">
              <h3 className="label-caps mb-1.5 text-gold">Contact</h3>
              <dl>
                <MetaRow label="Primary" value={lead.phone} />
                <MetaRow label="Alternate" value={lead.altPhone} />
                <MetaRow label="Email" value={lead.email} />
                <MetaRow label="Timezone" value={lead.timezone} />
              </dl>
            </section>
            <section className="rounded-sm border border-border bg-panel-raised p-3">
              <h3 className="label-caps mb-1.5 text-gold">Lead record</h3>
              <dl>
                <MetaRow label="List" value={lead.list} />
                <MetaRow label="Source" value={lead.source} />
                <MetaRow label="Owner" value={lead.owner} />
                <MetaRow label="Rank" value={lead.rank} />
                <MetaRow label="Attempt" value={`#${lead.attempt}`} />
                <MetaRow label="Last contact" value={lead.lastContact} />
                <MetaRow label="Stage" value={leadState.stage} />
                <MetaRow label="Disposition" value={leadState.disposition ?? "—"} />
              </dl>
            </section>
            <section className="rounded-sm border border-border bg-panel-raised p-3">
              <h3 className="label-caps mb-1.5 text-gold">Property</h3>
              <dl>
                <MetaRow label="Lot size" value={lead.property.lotSize} />
                <MetaRow label="Living area" value={lead.property.livingArea} />
                <MetaRow label="Year built" value={lead.property.yearBuilt} />
                <MetaRow label="Roof type" value={lead.property.roofType} />
                <MetaRow label="HOA" value={lead.property.hoa} />
                <MetaRow label="Estimated value" value={lead.property.estimatedValue} />
              </dl>
            </section>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                className="border-border"
                onClick={() => sendSMS("Follow-up text from profile drawer")}
              >
                <MessageSquare className="size-4" /> Text
              </Button>
              <Button
                className="bg-gold text-primary-foreground hover:bg-gold-soft"
                onClick={() => sendEmail("Follow-up email from profile drawer")}
              >
                <Mail className="size-4" /> Email
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* All notes drawer */}
      <Sheet open={notesOpen} onOpenChange={setNotesOpen}>
        <SheetContent side="right" className="w-full border-border bg-panel sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <div className="label-caps text-gold">Notes</div>
            <SheetTitle className="font-display text-xl">{lead.name}</SheetTitle>
            <SheetDescription>
              Notes persist in this browser for the prototype session.
            </SheetDescription>
          </SheetHeader>
          <ul className="space-y-2 overflow-y-auto p-5">
            {leadState.notes.length === 0 ? (
              <li className="text-[12.5px] text-muted-foreground">No notes recorded.</li>
            ) : (
              leadState.notes.map((n) => (
                <li key={n.id} className="rounded-sm border border-border bg-panel-raised p-3">
                  <p className="text-[13px] leading-relaxed text-foreground">{n.body}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="label-caps">
                      {n.author} · {n.at}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteNote(n.id)}
                      className="font-instrument text-[10px] uppercase tracking-[0.12em] text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </SheetContent>
      </Sheet>

      <AppointmentDrawer open={apptOpen} onOpenChange={setApptOpen} />
      <span className="sr-only">
        <Phone className="size-3" />
      </span>
    </div>
  );
}
