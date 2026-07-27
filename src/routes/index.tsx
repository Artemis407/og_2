import { createFileRoute, Link } from "@tanstack/react-router";

import { AppShell } from "@/components/artemis/app-shell";
import { KpiStrip } from "@/components/artemis/kpi-strip";
import { ProjectCard } from "@/components/artemis/project-card";
import { WorkloadPanel } from "@/components/artemis/workload-panel";
import { select, useArtemis } from "@/lib/artemis-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Project Console · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Live console for the Artemis Design Portal — project queue, designer workload, and event timeline for the swimming pool design process.",
      },
      { property: "og:title", content: "Project Console · Artemis Design Portal" },
      {
        property: "og:description",
        content:
          "Live console for the Artemis Design Portal — project queue, designer workload, and event timeline.",
      },
    ],
  }),
  component: ProjectConsole,
});

function ProjectConsole() {
  const projects = useArtemis(select.projects);
  const role = useArtemis(select.role);

  const sorted = [...projects].sort((a, b) => {
    // Waiting first, then by readiness desc
    const rank = (s: string) =>
      s === "waiting_for_designer" ? 0 : s === "in_progress" ? 1 : 2;
    const d = rank(a.status) - rank(b.status);
    return d !== 0 ? d : b.readinessScore - a.readinessScore;
  });

  return (
    <AppShell title="Console" aside={<WorkloadPanel />}>
      <KpiStrip />

      <section className="space-y-4">
        <div className="flex items-end justify-between border-b border-border/50 pb-2">
          <h2 className="font-display text-lg uppercase tracking-wider">
            {role === "sales" ? "Sales Pipeline" : "Priority Projects"}
          </h2>
          <div className="flex items-center gap-4">
            <span className="font-instrument text-[10px] text-muted-foreground">
              SORTED BY READINESS
            </span>
            <Link
              to="/request"
              className="rounded-sm border border-accent/40 bg-accent/10 px-3 py-1.5 font-instrument text-[10px] uppercase tracking-widest text-accent hover:bg-accent/20"
            >
              New Design Request
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          {sorted.map((p, i) => (
            <ProjectCard key={p.id} project={p} delayMs={100 + i * 40} />
          ))}
        </div>
      </section>
    </AppShell>
  );
}
