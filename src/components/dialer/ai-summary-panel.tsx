import { useState } from "react";
import { BrainCircuit } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { CollapsiblePanel, MetaRow } from "./primitives";
import { LiveBadge } from "./timeline-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

export function AiSummaryPanel() {
  const { aiSummary, demoMode, setDemoMode, isLive, leadState, demoDataEnabled } = useDialer();
  const [open, setOpen] = useState(false);
  const live = demoDataEnabled && demoMode === "live";

  return (
    <CollapsiblePanel
      storageKey="summary"
      className="w-[300px] shrink-0"
      title="AI Summary"
      icon={<BrainCircuit className="size-3.5" />}
      right={
        <span className="flex items-center gap-1.5">
          <LiveBadge active={isLive} />
          {demoDataEnabled ? (
            <button
              type="button"
              onClick={() => setDemoMode(live ? "neutral" : "live")}
              className="text-[10.5px] font-medium text-gold/90 hover:text-gold"
            >
              {live ? "Neutral" : "Live Example"}
            </button>
          ) : null}
        </span>
      }
    >

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!live ? (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            No call summary available yet. Sentiment, interests, objections, and next-step
            generation require a live VICIdial call; AI summarisation is not connected yet.
          </p>
        ) : (
          <dl className="space-y-1">
            <MetaRow label="Sentiment" value={aiSummary.sentiment} />
            <div className="py-1">
              <span className="label-caps">Interests</span>
              <ul className="mt-1 space-y-0.5">
                {aiSummary.interests.map((i) => (
                  <li key={i} className="text-[12px] text-foreground">
                    · {i}
                  </li>
                ))}
              </ul>
            </div>
            <div className="py-1">
              <span className="label-caps">Objections</span>
              <ul className="mt-1 space-y-0.5">
                {aiSummary.objections.map((o) => (
                  <li key={o} className="text-[12px] text-foreground">
                    · {o}
                  </li>
                ))}
              </ul>
            </div>
            <MetaRow label="Next Step" value={aiSummary.nextStep} />
            <MetaRow label="Best Time" value={aiSummary.bestTime} />
          </dl>
        )}
      </div>

      <footer className="shrink-0 border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-[11px] font-medium text-gold/90 hover:text-gold"
        >
          View full summary
        </button>
      </footer>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[86vh] border-border bg-panel sm:max-w-2xl">
          <DialogHeader>
            <div className="label-caps text-gold">AI call summary</div>
            <DialogTitle className="font-display text-xl">Conversation intelligence</DialogTitle>
            <DialogDescription>
              Generated from the simulated transcript for this prototype.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[58vh] pr-3">
            <div className="space-y-3">
              <Block title="Overview">{aiSummary.overview}</Block>
              <Block title="Customer needs">
                <ul className="space-y-1">
                  {aiSummary.needs.map((n) => (
                    <li key={n}>· {n}</li>
                  ))}
                </ul>
              </Block>
              <Block title="Objections raised">
                <ul className="space-y-1">
                  {aiSummary.objections.map((n) => (
                    <li key={n}>· {n}</li>
                  ))}
                </ul>
              </Block>
              <Block title="Recommended action">{aiSummary.recommendedAction}</Block>
              <Block title="Follow-up plan">
                <ul className="space-y-1">
                  {aiSummary.followUpPlan.map((n) => (
                    <li key={n}>· {n}</li>
                  ))}
                </ul>
              </Block>
              <Block title="Appointment outcome">
                {leadState.appointment
                  ? `Booked ${leadState.appointment.dateLabel} at ${leadState.appointment.time} with ${leadState.appointment.rep}. ${aiSummary.appointmentOutcome}`
                  : aiSummary.appointmentOutcome}
              </Block>
              <Block title="Suggested message">{aiSummary.suggestedMessage}</Block>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button
              onClick={() => setOpen(false)}
              className="bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              Close summary
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CollapsiblePanel>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-panel-raised p-3">
      <h3 className="label-caps mb-1.5 text-gold">{title}</h3>
      <div className="text-[12.5px] leading-relaxed text-foreground">{children}</div>
    </section>
  );
}
