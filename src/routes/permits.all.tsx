import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/artemis/app-shell";
import { api, type PermitRow } from "@/lib/api-client";
import { STAGE_LABELS, BUCKET_CLASS, BUCKET_LABEL, PERMIT_TYPE_LABELS } from "@/lib/permits-labels";

type Search = { bucket?: string; stage?: string };

export const Route = createFileRoute("/permits/all")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    bucket: typeof s.bucket === "string" ? s.bucket : undefined,
    stage: typeof s.stage === "string" ? s.stage : undefined,
  }),
  head: () => ({
    meta: [
      { title: "All Permits · Artemis" },
      { name: "description", content: "Every permit across every project, filterable by status bucket and jurisdiction stage." },
      { property: "og:title", content: "All Permits · Artemis" },
      { property: "og:description", content: "Search, sort, and drill into every active permit." },
    ],
  }),
  component: AllPermits,
});

function AllPermits() {
  const search = Route.useSearch();
  const [bucket, setBucket] = useState<string | undefined>(search.bucket);

  const q = useQuery({
    queryKey: ["permits", "list", bucket],
    queryFn: () => api.permits.list({ bucket: bucket as never }),
  });

  return (
    <AppShell title="All Permits">
      <div className="animate-reveal space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">All permits</div>
            <h1 className="font-display text-3xl">Every permit, one view</h1>
          </div>
          <div className="flex gap-2">
            {["", "red", "orange", "yellow", "blue", "green", "gray"].map((b) => (
              <button
                key={b || "all"}
                onClick={() => setBucket(b || undefined)}
                className={`rounded-sm px-3 py-1.5 text-[11px] uppercase tracking-widest transition ${
                  (b || undefined) === bucket
                    ? "bg-foreground text-background"
                    : "border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {b ? BUCKET_LABEL[b] : "All"}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface/50">
              {(q.data as PermitRow[] | undefined ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <div className="text-foreground">{p.project?.number} — {p.homeowner?.name ?? "—"}</div>
                    <div className="text-muted-foreground">{p.property_address ?? p.homeowner?.address ?? ""}</div>
                  </td>
                  <td className="px-4 py-3">{PERMIT_TYPE_LABELS[p.permit_type] ?? p.permit_type}</td>
                  <td className="px-4 py-3">{p.jurisdiction?.name ?? "Unassigned"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[p.status_bucket] ?? BUCKET_CLASS.gray}`}>
                      {STAGE_LABELS[p.stage] ?? p.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.expiration_date ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to="/permits/$id" params={{ id: p.id }} className="text-accent hover:underline">Open →</Link>
                  </td>
                </tr>
              ))}
              {q.isSuccess && (q.data?.length ?? 0) === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No permits match this filter.</td></tr>
              )}
              {q.isLoading && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
