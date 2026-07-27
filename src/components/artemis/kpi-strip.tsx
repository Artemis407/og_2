import { select, useArtemis } from "@/lib/artemis-store";

export function KpiStrip() {
  const k = useArtemis(select.kpis);
  const cells: { label: string; value: string; note: string; tone?: "accent" }[] = [
    {
      label: "Waiting for Designer",
      value: String(k.waiting).padStart(2, "0"),
      note: "Live queue",
      tone: "accent",
    },
    {
      label: "In Progress",
      value: String(k.inProgress).padStart(2, "0"),
      note: "One active per designer",
    },
    {
      label: "Design Complete",
      value: String(k.completed).padStart(2, "0"),
      note: "Ready for sales",
    },
    {
      label: "Proposals Out",
      value: String(k.proposals).padStart(2, "0"),
      note: "Awaiting decision",
      tone: "accent",
    },
  ];
  return (
    <section className="animate-reveal grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
      {cells.map((c) => (
        <div key={c.label} className="space-y-1 bg-surface p-5">
          <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            {c.label}
          </span>
          <div className="font-display text-2xl">{c.value}</div>
          <div
            className={`font-instrument text-[10px] ${
              c.tone === "accent" ? "text-accent" : "text-muted-foreground"
            }`}
          >
            {c.note}
          </div>
        </div>
      ))}
    </section>
  );
}
