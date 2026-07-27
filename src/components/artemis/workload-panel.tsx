import { ACTIVITY, DESIGNERS } from "@/lib/artemis-data";

export function WorkloadPanel() {
  return (
    <>
      <div className="border-b border-border p-6">
        <h2 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">
          Designer Workload
        </h2>
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        {DESIGNERS.map((d) => {
          const pct = Math.round((d.activeSlots / d.totalSlots) * 100);
          const critical = d.status === "at_capacity";
          return (
            <div key={d.id} className={`space-y-3 ${critical ? "opacity-70" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="font-medium">{d.name}</span>
                <span
                  className={`font-instrument text-[11px] ${
                    critical ? "text-destructive" : "text-accent"
                  }`}
                >
                  {d.activeSlots}/{d.totalSlots} Slots
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                <div
                  className={`h-full rounded-full ${
                    critical ? "bg-destructive" : "bg-accent"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex gap-2 text-[10px] text-muted-foreground">
                {d.specialties.map((s) => (
                  <span key={s} className="rounded bg-white/5 px-1.5 py-0.5">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          );
        })}

        <div className="pt-2">
          <div className="space-y-2 rounded-lg border border-accent/20 bg-accent/5 p-4">
            <span className="text-[10px] font-bold uppercase text-accent">Capacity Alert</span>
            <p className="text-xs leading-relaxed text-foreground/80">
              Overall designer capacity is at 88%. Recommend onboarding one freelance
              contractor for the surge queue.
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-4">
          <h3 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">
            Activity Feed
          </h3>
          <div className="ml-1 space-y-4 border-l-2 border-border pl-4">
            {ACTIVITY.map((e) => (
              <div key={e.id} className="relative">
                <div
                  className={`absolute -left-[21px] top-1 size-2 rounded-full ${
                    e.type === "proposal_sent" || e.type === "completed"
                      ? "bg-accent"
                      : "bg-muted-foreground/50"
                  }`}
                />
                <p className="text-[11px] leading-normal">{e.message}</p>
                <p className="text-[10px] text-muted-foreground">{e.timestamp}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
