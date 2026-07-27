import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/artemis/app-shell";
import { KpiStrip } from "@/components/artemis/kpi-strip";
import { ProjectCard } from "@/components/artemis/project-card";
import { WorkloadPanel } from "@/components/artemis/workload-panel";
import { PROJECTS } from "@/lib/artemis-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Project Console · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Live console for the Artemis Design Portal — project queue, designer workload, and operations telemetry for the swimming pool design process.",
      },
      { property: "og:title", content: "Project Console · Artemis Design Portal" },
      {
        property: "og:description",
        content:
          "Live console for the Artemis Design Portal — project queue, designer workload, and operations telemetry.",
      },
    ],
  }),
  component: ProjectConsole,
});

function ProjectConsole() {
  return (
    <AppShell title="Console" aside={<WorkloadPanel />}>
      <KpiStrip />

      <section className="space-y-4">
        <div className="flex items-end justify-between border-b border-border/50 pb-2">
          <h2 className="font-display text-lg uppercase tracking-wider">Priority Projects</h2>
          <span className="font-instrument text-[10px] text-muted-foreground">
            SORTED BY READINESS
          </span>
        </div>

        <div className="space-y-4">
          {PROJECTS.map((p, i) => (
            <ProjectCard key={p.id} project={p} delayMs={100 + i * 50} />
          ))}
        </div>
      </section>
    </AppShell>
  );
}
