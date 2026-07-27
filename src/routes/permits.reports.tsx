import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";
import { DASHBOARD_CARDS, BUCKET_CLASS } from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/reports")({
  head: () => ({
    meta: [
      { title: "Permit Reports · Artemis" },
      { name: "description", content: "Aggregate reporting for the permit portfolio. AI-generated briefs coming in Phase 2." },
      { property: "og:title", content: "Permit Reports · Artemis" },
      { property: "og:description", content: "Portfolio-wide permit reporting and analytics." },
    ],
  }),
  component: PermitReports,
});

function PermitReports() {
  const q = useQuery({ queryKey: ["permits", "dashboard"], queryFn: () => api.permits.dashboard() });
  const counts = (q.data?.counts ?? {}) as Record<string, number>;

  return (
    <AppShell title="Permit Reports">
      <div className="animate-reveal space-y-6">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Reports</div>
          <h1 className="font-display text-3xl">Portfolio permit health</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live counts across every jurisdiction. AI-generated daily briefs and project summaries land in Phase 2.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {DASHBOARD_CARDS.map((c) => (
            <div key={c.key} className={`rounded-lg p-4 architectural-shadow ${BUCKET_CLASS[c.tone] ?? BUCKET_CLASS.gray}`}>
              <div className="font-instrument text-[10px] uppercase tracking-widest opacity-80">{c.label}</div>
              <div className="mt-2 font-display text-3xl">{counts[c.key] ?? 0}</div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
