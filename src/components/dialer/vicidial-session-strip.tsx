import { Loader2, PhoneOff, ShieldCheck } from "lucide-react";

import { useVicidialSession } from "@/lib/vicidial/session-context";

/**
 * Compact authenticated-agent strip for the cockpit. Shows the real VICIdial
 * agent identity, telephony readiness, and why dialing is unavailable.
 */
export function VicidialSessionStrip() {
  const { bootstrap, isLoading } = useVicidialSession();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin text-gold/70" /> Loading agent session…
      </div>
    );
  }

  const session = bootstrap.session;
  if (!session) return null;

  const { operational } = bootstrap;
  const phone = session.phone;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-3.5 text-live" />
        <span className="text-[12px] font-medium text-foreground">
          {session.user.fullName ?? session.user.user}
        </span>
        <span className="font-instrument text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {session.user.user} · L{session.user.userLevel ?? "–"} ·{" "}
          {session.user.userGroupId ?? "no group"}
        </span>
      </div>

      <span className="text-[11px] text-muted-foreground">
        {phone
          ? `Extension ${phone.extension}${phone.protocol ? ` · ${phone.protocol}` : ""}`
          : "No phone association"}
      </span>

      {!operational.dialingAvailable && (
        <span className="flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/[0.07] px-2.5 py-0.5 text-[11px] text-gold">
          <PhoneOff className="size-3" />
          {operational.blockers.includes("no_active_campaign")
            ? "Dialing unavailable — no active campaign configured"
            : "Dialing unavailable"}
        </span>
      )}
    </div>
  );
}
