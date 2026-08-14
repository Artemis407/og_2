import { Loader2, PlugZap, ShieldAlert } from "lucide-react";

import { useVicidialLoginCapabilities } from "@/lib/vicidial/use-vicidial-session";

/**
 * Progressive VICIdial readiness strip for the existing Artemis login card.
 * Renders nothing intrusive: it reports what Artemis has already determined
 * (server binding) and which fields real sign-in will collect once the live
 * schema is confirmed. No credentials are collected while readiness is pending.
 */
export function VicidialLoginStatus() {
  const { data, isLoading } = useVicidialLoginCapabilities();

  if (isLoading) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-panel-raised/60 px-3 py-2 text-[11.5px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin text-artemis-violet/70" />
        Checking telephony link…
      </div>
    );
  }

  if (!data) return null;

  const ready = data.readiness === "ready";
  const configured = data.readiness !== "not_configured";

  return (
    <div className="mt-4 rounded-lg border border-border bg-panel-raised/60 px-3 py-2.5">
      <div className="flex items-center gap-2">
        {configured ? (
          <PlugZap className={ready ? "size-3.5 text-live" : "size-3.5 text-artemis-violet"} />
        ) : (
          <ShieldAlert className="size-3.5 text-muted-foreground" />
        )}
        <span className="font-instrument text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
          Telephony link
        </span>
      </div>

      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{data.message}</p>

      {data.resolved.length > 0 && (
        <ul className="mt-2 space-y-1">
          {data.resolved.map((item) => (
            <li key={item.key} className="text-[11px] text-foreground/80">
              <span className="text-artemis-violet-bright">Auto-resolved:</span> {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
