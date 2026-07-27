import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/artemis/app-shell";
import { artemis, select, useArtemis } from "@/lib/artemis-store";

export const Route = createFileRoute("/designers")({
  head: () => ({
    meta: [
      { title: "Designer Roster · Artemis" },
      {
        name: "description",
        content:
          "Roster of designers, active workload, and the one-active-project rule that governs claims.",
      },
      { property: "og:title", content: "Designer Roster · Artemis" },
      {
        property: "og:description",
        content:
          "Roster of designers with active workload and the one-active-project rule.",
      },
    ],
  }),
  component: DesignersPage,
});

function DesignersPage() {
  const designers = useArtemis(select.designers);
  const projects = useArtemis(select.projects);
  const current = useArtemis(select.currentDesigner);

  return (
    <AppShell title="Designers">
      <section className="animate-reveal space-y-6">
        <div>
          <span className="font-instrument text-[10px] uppercase tracking-widest text-accent">
            Roster
          </span>
          <h1 className="font-display text-3xl tracking-tight">Designer Roster</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Pick the designer you're acting as. The one-active-project rule prevents a
            second claim until the current project is marked complete.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {designers.map((d) => {
            const active = projects.find(
              (p) => p.claimedBy === d.name && p.status === "in_progress",
            );
            const isCurrent = current.id === d.id;
            return (
              <div
                key={d.id}
                className={`space-y-3 rounded-lg bg-surface p-5 ring-1 transition-colors ${
                  isCurrent ? "ring-accent/60" : "ring-white/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-medium">{d.name}</div>
                    <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                      {d.role}
                    </div>
                  </div>
                  <button
                    onClick={() => artemis.setCurrentDesigner(d.id)}
                    className={`rounded-sm px-3 py-1.5 font-instrument text-[10px] uppercase tracking-widest ${
                      isCurrent
                        ? "bg-accent/15 text-accent"
                        : "border border-border text-foreground hover:bg-surface-raised"
                    }`}
                  >
                    {isCurrent ? "Acting as" : "Act as"}
                  </button>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {d.activeSlots}/{d.totalSlots} slots · {d.status.replace("_", " ")}
                </div>
                <div className="flex flex-wrap gap-2">
                  {d.specialties.map((s) => (
                    <span
                      key={s}
                      className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="border-t border-border pt-3 text-[12px]">
                  <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                    Active
                  </span>
                  <div className="mt-1">
                    {active ? (
                      <span className="text-foreground">
                        {active.number} — {active.title}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">None</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
