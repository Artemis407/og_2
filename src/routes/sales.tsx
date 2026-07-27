import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { AppShell } from "@/components/artemis/app-shell";
import { STATUS_LABELS } from "@/lib/artemis-data";
import { listProjects, getMe } from "@/lib/artemis.functions";

export const Route = createFileRoute("/sales")({
  head: () => ({
    meta: [
      { title: "Sales Pipeline · Artemis" },
      { name: "description", content: "Track completed designs, outstanding proposals, and closed-won projects in the Artemis sales pipeline." },
    ],
  }),
  component: SalesPipeline,
});

const columns = [
  { key: "design_complete", label: "Ready for proposal" },
  { key: "proposal_sent", label: "Proposal sent" },
  { key: "accepted", label: "Accepted" },
  { key: "closed", label: "Closed won" },
] as const;

function SalesPipeline() {
  const meFn = useServerFn(getMe);
  const listFn = useServerFn(listProjects);
  const meQ = useQuery({ queryKey: ["me"], queryFn: () => meFn(), retry: false });
  const q = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await listFn()).data,
    enabled: !!meQ.data?.actor.userId,
  });

  const projects = q.data ?? [];

  return (
    <AppShell title="Sales">
      <section className="animate-reveal space-y-6">
        <div>
          <span className="font-instrument text-[10px] uppercase tracking-widest text-accent">Pipeline</span>
          <h1 className="font-display text-3xl tracking-tight">Sales Pipeline</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Completed designs land here for pricing and proposal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {columns.map((col) => {
            const items = projects.filter((p) => p.status === col.key);
            return (
              <div key={col.key} className="space-y-3 rounded-lg bg-surface p-4 ring-1 ring-white/5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">{col.label}</h2>
                  <span className="font-instrument text-[10px] text-accent">{String(items.length).padStart(2, "0")}</span>
                </div>
                {items.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">Empty</p>
                ) : (
                  items.map((p) => (
                    <Link key={p.id} to="/projects/$id" params={{ id: p.id }}
                      className="block space-y-1 rounded border border-border bg-background/40 p-3 hover:bg-surface-raised">
                      <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">{p.number}</div>
                      <div className="text-sm font-medium">{p.title}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {p.homeowner?.name ?? "—"} · {(STATUS_LABELS as Record<string, string>)[p.status] ?? p.status}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
