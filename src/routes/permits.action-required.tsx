import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";
import { STAGE_LABELS, BUCKET_CLASS } from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/action-required")({
  head: () => ({
    meta: [
      { title: "Action Required · Permits · Artemis" },
      { name: "description", content: "Every permit that needs a human decision, ranked by urgency." },
      { property: "og:title", content: "Action Required · Permits · Artemis" },
      { property: "og:description", content: "Prioritized queue of permits requiring immediate action." },
    ],
  }),
  component: ActionRequired,
});

function ActionRequired() {
  const q = useQuery({ queryKey: ["permits", "actionQueue"], queryFn: () => api.permits.actionQueue(100) });

  return (
    <AppShell title="Action Required">
      <div className="animate-reveal space-y-6">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Priority queue</div>
          <h1 className="font-display text-3xl">What needs a human today</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ranked by bucket, stage-age, corrections, fees, and expiration risk.</p>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface/50">
              {(q.data ?? []).map((r, i) => (
                <tr key={r.permit_id}>
                  <td className="px-4 py-3 font-instrument text-muted-foreground">#{i + 1}</td>
                  <td className="px-4 py-3">
                    <div>{r.project_number} — {r.homeowner_name}</div>
                    <div className="text-muted-foreground">{r.jurisdiction}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[r.status_bucket] ?? BUCKET_CLASS.gray}`}>
                      {STAGE_LABELS[r.stage] ?? r.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.action}</td>
                  <td className="px-4 py-3">{r.days_in_stage}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to="/permits/$id" params={{ id: r.permit_id }} className="text-accent hover:underline">Open →</Link>
                  </td>
                </tr>
              ))}
              {q.isSuccess && (q.data?.length ?? 0) === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nothing requires action. Nice.</td></tr>
              )}
              {q.isLoading && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
