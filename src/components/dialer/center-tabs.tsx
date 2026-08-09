import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useDialer } from "@/lib/dialer/store";
import { PropertyWorkspace } from "./property-workspace";
import { DemoTag, MetaRow, Panel, PanelHeader, StatusDot, ToolButton } from "./primitives";
import { AppointmentDrawer } from "./appointment-drawer";
import { TimelineList } from "./timeline-panel";
import { cn } from "@/lib/utils";
import { PresentationWorkspace } from "./presentation-workspace";
import { CalendarWorkspace } from "./calendar-workspace";

const TABS = [
  "Property",
  "Street View",
  "Lead Details",
  "Conversation",
  "Appointment",
  "Proposal",
  "Documents",
  "Timeline",
  "Presentation",
  "Calendar",
] as const;

export function CenterWorkspace() {
  const { lead, leadState, transcript, addNote, openComingSoon } = useDialer();
  const [tab, setTab] = useState<string>("Property");
  const [apptOpen, setApptOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  return (
    <Panel className="min-w-0 flex-1">
      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
        <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-2.5">
          <TabsList className="h-auto min-w-0 flex-nowrap gap-1 overflow-x-auto bg-transparent p-0">
            {TABS.map((t) => (
              <TabsTrigger
                key={t}
                value={t}
                className={cn(
                  "press shrink-0 rounded-lg border border-transparent px-2.5 py-1.5 text-[12.5px] font-medium tracking-[-0.005em] text-muted-foreground transition-colors hover:bg-white/[0.03] hover:text-foreground",
                  "data-[state=active]:border-gold/35 data-[state=active]:bg-gold/[0.12] data-[state=active]:text-gold data-[state=active]:shadow-none",
                )}
              >
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
          <span className="hidden">
            <StatusDot tone="live" />
            <span className="label-caps text-live">Call stays active across tabs</span>
          </span>
        </div>

        <TabsContent value="Property" className="m-0 flex min-h-0 flex-1 flex-col">
          <PropertyWorkspace mode="property" />
        </TabsContent>

        <TabsContent value="Street View" className="m-0 flex min-h-0 flex-1 flex-col">
          <PropertyWorkspace mode="street" />
        </TabsContent>

        <TabsContent value="Lead Details" className="m-0 min-h-0 flex-1 overflow-y-auto p-4">
          <div className="grid gap-3 lg:grid-cols-3">
            <section className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel">
              <h3 className="label-caps mb-2 text-gold">Customer</h3>
              <dl>
                <MetaRow label="Name" value={lead.name} />
                <MetaRow label="Phone" value={lead.phone} />
                <MetaRow label="Alternate" value={lead.altPhone} />
                <MetaRow label="Email" value={lead.email} />
                <MetaRow label="Address" value={lead.address} />
                <MetaRow label="Timezone" value={lead.timezone} />
              </dl>
            </section>
            <section className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel">
              <h3 className="label-caps mb-2 text-gold">Lead record</h3>
              <dl>
                <MetaRow label="List" value={lead.list} />
                <MetaRow label="Source" value={lead.source} />
                <MetaRow label="Owner" value={lead.owner} />
                <MetaRow label="Score" value={`${lead.score} / 100`} />
                <MetaRow label="Rank" value={lead.rank} />
                <MetaRow label="Attempt" value={`#${lead.attempt}`} />
                <MetaRow label="Last contact" value={lead.lastContact} />
              </dl>
            </section>
            <section className="rounded-xl border border-border panel-raised-surface p-4 shadow-panel">
              <h3 className="label-caps mb-2 text-gold">Qualification</h3>
              <dl>
                <MetaRow label="Stage" value={leadState.stage} />
                <MetaRow label="Disposition" value={leadState.disposition ?? "—"} />
                <MetaRow label="Best time" value={lead.bestTime} />
                <MetaRow
                  label="Appointment"
                  value={
                    leadState.appointment
                      ? `${leadState.appointment.dateLabel} · ${leadState.appointment.time}`
                      : "None"
                  }
                />
              </dl>
              <div className="mt-2 flex flex-wrap gap-1">
                {lead.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg border border-border px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="Conversation" className="m-0 flex min-h-0 flex-1 flex-col p-3">
          <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1.4fr_1fr]">
            <section className="flex min-h-0 flex-col rounded-lg border border-border bg-panel-raised">
              <PanelHeader title="Call Transcript" right={<DemoTag />} />
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
                {transcript.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">
                    Transcript is empty. Start dialing to populate the conversation.
                  </p>
                ) : (
                  transcript.map((l) => (
                    <div key={l.id} className="animate-fade-up">
                      <div className="label-caps">
                        {l.speaker} · {l.at}
                      </div>
                      <p
                        className={cn(
                          "text-[12.5px] leading-relaxed",
                          l.highlighted ? "text-gold" : "text-foreground",
                        )}
                      >
                        {l.text}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
            <section className="flex min-h-0 flex-col rounded-lg border border-border bg-panel-raised">
              <PanelHeader title="Call Notes" />
              <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={4}
                  placeholder="Capture what the customer said…"
                  className="w-full rounded-lg border border-border bg-panel px-2.5 py-2 text-[12.5px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <ToolButton
                  tone="gold"
                  disabled={!noteDraft.trim()}
                  onClick={() => {
                    addNote(noteDraft.trim());
                    setNoteDraft("");
                  }}
                >
                  Save note
                </ToolButton>
                <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
                  {leadState.notes.map((n) => (
                    <li key={n.id} className="rounded-lg border border-border bg-panel p-2">
                      <p className="text-[12px] text-foreground">{n.body}</p>
                      <span className="label-caps">{n.at}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="Appointment" className="m-0 min-h-0 flex-1 overflow-y-auto p-4">
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="rounded-lg border border-border bg-panel-raised p-4">
              <h3 className="label-caps mb-2 text-gold">Appointment status</h3>
              {leadState.appointment ? (
                <div className="rounded-lg border border-live/40 bg-live/8 p-3">
                  <div className="font-display text-[16px] text-foreground">
                    {leadState.appointment.dateLabel}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground">
                    {leadState.appointment.time} · {leadState.appointment.rep}
                  </div>
                </div>
              ) : (
                <p className="text-[12.5px] text-muted-foreground">
                  Nothing booked yet. Open the scheduler to offer the territory rep's next windows.
                </p>
              )}
              <ToolButton tone="gold" className="mt-3" onClick={() => setApptOpen(true)}>
                Schedule Appointment
              </ToolButton>
            </section>
            <section className="rounded-lg border border-border bg-panel-raised p-4">
              <h3 className="label-caps mb-2 text-gold">Booking checklist</h3>
              <ul className="space-y-1.5 text-[12.5px] text-muted-foreground">
                <li>· Confirm homeowner is a decision maker</li>
                <li>· Verify service address and gate access</li>
                <li>· Set expectation: 30-minute on-site assessment</li>
                <li>· Confirm both owners can attend</li>
                <li>· Send SMS + email confirmation (automatic)</li>
              </ul>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="Proposal" className="m-0 flex min-h-0 flex-1 flex-col">
          <ComingSoonWorkspace
            title="Proposal Builder"
            body="Pricing tiers, financing options, and e-signature will live here. Until then, dispositions and appointments carry the deal forward."
            onOpen={() => openComingSoon("Proposal Builder")}
          />
        </TabsContent>

        <TabsContent value="Documents" className="m-0 flex min-h-0 flex-1 flex-col">
          <ComingSoonWorkspace
            title="Document Vault"
            body="Contracts, permits, utility bills, and signed agreements will be stored against the lead record."
            onOpen={() => openComingSoon("Document Vault")}
          />
        </TabsContent>

        <TabsContent value="Timeline" className="m-0 min-h-0 flex-1 overflow-y-auto p-4">
          <TimelineList expanded />
        </TabsContent>

        <TabsContent value="Presentation" className="m-0 flex min-h-0 flex-1 flex-col">
          <PresentationWorkspace />
        </TabsContent>

        <TabsContent value="Calendar" className="m-0 flex min-h-0 flex-1 flex-col">
          <CalendarWorkspace />
        </TabsContent>
      </Tabs>

      <AppointmentDrawer open={apptOpen} onOpenChange={setApptOpen} />
    </Panel>
  );
}

function ComingSoonWorkspace({
  title,
  body,
  onOpen,
}: {
  title: string;
  body: string;
  onOpen: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <div className="max-w-md rounded-lg border border-border bg-panel-raised p-6 text-center">
        <div className="label-caps text-gold">Coming soon</div>
        <h3 className="mt-2 font-display text-xl text-foreground">{title}</h3>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{body}</p>
        <ToolButton tone="gold" className="mt-4" onClick={onOpen}>
          See roadmap detail
        </ToolButton>
      </div>
    </div>
  );
}
