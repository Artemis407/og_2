import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";
import { DASHBOARD_CARDS, STAGE_LABELS, BUCKET_CLASS } from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/")({
  head: () => ({
    meta: [
      { title: "Permit Dashboard · Artemis" },
      { name: "description", content: "Real-time overview of every permit across every project — bucketed by status, ranked by action priority." },
      { property: "og:title", content: "Permit Dashboard · Artemis" },
      { property: "og:description", content: "Every permit at a glance. Immediate action items ranked automatically." },
    ],
  }),
  component: PermitDashboard,
});

function PermitDashboard() {
  const q = useQuery({ queryKey: ["permits", "dashboard"], queryFn: () => api.permits.dashboard() });

  return (
    <AppShell title="Permit Intelligence">
      <div className="animate-reveal space-y-8">
        <div className="space-y-2">
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            Permit intelligence · overview
          </div>
          <h1 className="font-display text-3xl tracking-tight">Where does every permit stand today?</h1>
          <p className="text-sm text-muted-foreground">
            Fifteen buckets, one truth. Priorities update as jurisdictions respond and inspections are recorded.
          </p>
        </div>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {DASHBOARD_CARDS.map((c) => {
            const value = (q.data?.counts as Record<string, number> | undefined)?.[c.key] ?? 0;
            return (
              <Link
                key={c.key}
                to="/permits/all"
                search={{ bucket: c.tone } as never}
                className={`rounded-lg p-4 architectural-shadow transition-colors hover:brightness-125 ${BUCKET_CLASS[c.tone] ?? BUCKET_CLASS.gray}`}
              >
                <div className="font-instrument text-[10px] uppercase tracking-widest opacity-80">{c.label}</div>
                <div className="mt-2 font-display text-3xl">{value}</div>
              </Link>
            );
          })}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl">Today’s permit priorities</h2>
          <p className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            Ranked by urgency — action required, corrections, fees due, and stale stages surface first.
          </p>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Jurisdiction</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Days</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface/50">
                {(q.data?.actionQueue ?? []).map((r) => (
                  <tr key={r.permit_id}>
                    <td className="px-4 py-3">
                      <div className="text-foreground">{r.project_number} — {r.homeowner_name}</div>
                      <div className="text-muted-foreground">{r.address}</div>
                    </td>
                    <td className="px-4 py-3">{r.jurisdiction}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[r.status_bucket] ?? BUCKET_CLASS.gray}`}>
                        {STAGE_LABELS[r.stage] ?? r.stage}
                      </span>
                    </td>
                    <td className="px-4 py-3">{r.action}</td>
                    <td className="px-4 py-3">{r.days_in_stage}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to="/permits/$id" params={{ id: r.permit_id }} className="text-accent hover:underline">
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
                {q.isSuccess && (q.data?.actionQueue.length ?? 0) === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Everything green. No action required.</td></tr>
                )}
                {q.isLoading && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading queue…</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
