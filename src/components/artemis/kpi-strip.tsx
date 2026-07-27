import { KPI } from "@/lib/artemis-data";

interface KpiCell {
  label: string;
  value: string;
  note: string;
  tone?: "default" | "accent";
}

const cells: KpiCell[] = [
  {
    label: "Waiting for Designer",
    value: String(KPI.waiting).padStart(2, "0"),
    note: KPI.waitingDelta,
    tone: "accent",
  },
  {
    label: "In Progress",
    value: String(KPI.inProgress).padStart(2, "0"),
    note: KPI.progressNote,
  },
  {
    label: "Design Complete",
    value: String(KPI.completed).padStart(2, "0"),
    note: KPI.completedNote,
  },
  {
    label: "Turnaround",
    value: `${KPI.turnaroundHours}h`,
    note: KPI.turnaroundNote,
    tone: "accent",
  },
];

export function KpiStrip() {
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
