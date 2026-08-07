import { useState } from "react";
import { Mail, MapPin, MessageSquare, Phone, UserRound } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { MetaRow, Panel, PanelHeader, StatusDot, ToolButton } from "./primitives";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

/**
 * Compact current-customer card. Sits immediately left of the map workspace so
 * the reading flow is navigation → customer → map → AI assistance.
 */
export function ContactPanel() {
  const { lead, leadState, sendSMS, sendEmail, selectedProperty, effectiveAddress, hasLead } =
    useDialer();
  const [profileOpen, setProfileOpen] = useState(false);

  const address = selectedProperty?.formattedAddress ?? effectiveAddress ?? lead.address;

  return (
    <Panel className="w-[246px] shrink-0">
      <PanelHeader title="Current Customer" icon={<UserRound className="size-3.5" />} />

      {!hasLead ? (
        <div className="flex min-h-0 flex-1 flex-col items-start gap-2 p-4">
          <span className="grid size-11 place-items-center rounded-xl border border-border bg-panel-raised text-muted-foreground">
            <UserRound className="size-4" />
          </span>
          <div className="font-display text-[14px] text-foreground">No lead loaded</div>
          <p className="text-[12px] leading-[1.6] text-muted-foreground">
            Waiting for VICIdial session. Customer records appear here once lead delivery from the
            active campaign is connected.
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-gold/25 bg-gold/[0.08] font-display text-[15px] font-medium text-gold shadow-raised">
              {lead.name
                .split(" ")
                .map((p) => p[0])
                .join("")}
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-[16px] font-medium tracking-[-0.01em] text-foreground">
                {lead.name}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <StatusDot tone="live" />
                <span className="truncate text-[11.5px] text-live">{leadState.stage}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <Line icon={<Phone className="size-3.5" />} value={lead.phone} />
            <Line icon={<Mail className="size-3.5" />} value={lead.email} />
            <Line icon={<MapPin className="size-3.5" />} value={address} />
          </div>

          <div className="border-t border-border/70 pt-3">
            <div className="flex items-baseline justify-between">
              <span className="label-caps">Lead score</span>
              <span className="font-numeric text-[12.5px] font-semibold text-cc-violet">
                {lead.score}
                <span className="text-cc-muted"> / 100</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full cc-gradient-violet transition-[width] duration-700 ease-[var(--ease-out-expo)]"
                style={{ width: `${Math.min(100, Math.max(0, lead.score))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <MiniMetric label="Attempt" value={`#${lead.attempt}`} tone="cyan" />
            <MiniMetric label="Rank" value={lead.rank} tone="violet" />
            <MiniMetric label="Source" value={lead.source} tone="green" />
            <MiniMetric label="Last" value={lead.lastContact} tone="amber" />
          </div>

          <dl className="border-t border-border/70 pt-1">
            <MetaRow label="Best time" value={lead.bestTime} />
          </dl>

          <div className="mt-auto grid gap-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <ToolButton onClick={() => sendSMS("Savings summary link delivered")}>
                <MessageSquare className="size-3.5" /> SMS
              </ToolButton>
              <ToolButton onClick={() => sendEmail("Westview savings breakdown")}>
                <Mail className="size-3.5" /> Email
              </ToolButton>
            </div>
            <ToolButton tone="gold" onClick={() => setProfileOpen(true)}>
              View Full Profile
            </ToolButton>
          </div>
        </div>
      )}

      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent side="right" className="w-full border-border bg-panel sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="font-display text-xl">{lead.name}</SheetTitle>
            <SheetDescription>{address}</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 overflow-y-auto p-5">
            <section className="rounded-xl border border-border panel-raised-surface p-4">
              <h3 className="label-caps mb-1.5 text-gold">Contact</h3>
              <dl>
                <MetaRow label="Primary" value={lead.phone} />
                <MetaRow label="Alternate" value={lead.altPhone} />
                <MetaRow label="Email" value={lead.email} />
                <MetaRow label="Timezone" value={lead.timezone} />
              </dl>
            </section>
            <section className="rounded-xl border border-border panel-raised-surface p-4">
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
            <section className="rounded-xl border border-border panel-raised-surface p-4">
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
    </Panel>
  );
}

function Line({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-[1px] shrink-0 text-gold/70">{icon}</span>
      <span className="min-w-0 flex-1 break-words text-[12px] leading-[1.5] text-foreground/90">
        {value}
      </span>
    </div>
  );
}

const MINI_TONE = {
  violet: "text-cc-violet",
  cyan: "text-cc-cyan",
  green: "text-cc-green",
  amber: "text-cc-amber",
} as const;

/** Compact read-only stat tile — visual density, no new behaviour. */
function MiniMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: keyof typeof MINI_TONE;
}) {
  return (
    <div className="cc-metric-card px-2 py-1.5">
      <div className="label-caps text-[9.5px]">{label}</div>
      <div
        className={`mt-0.5 truncate text-[11.5px] font-semibold ${MINI_TONE[tone]}`}
        title={value}
      >
        {value}
      </div>
    </div>
  );
}
