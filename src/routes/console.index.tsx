import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { AppShell } from "@/components/artemis/app-shell";
import { KpiStrip } from "@/components/artemis/kpi-strip";
import { ProjectCard } from "@/components/artemis/project-card";
import {
  listProjects, getQueue, claimProject, getMe,
} from "@/lib/artemis.functions";

export const Route = createFileRoute("/console/")({
  head: () => ({
    meta: [
      { title: "Console · Artemis Design Portal" },
      { name: "description", content: "Live operator console for pool design projects — designer queue, active work, sales pipeline." },
      { property: "og:title", content: "Artemis Console" },
      { property: "og:description", content: "Operator console — pool design workflow, API-first." },
    ],
  }),
  component: Console,
});

function Console() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const meFn = useServerFn(getMe);
  const projectsFn = useServerFn(listProjects);
  const queueFn = useServerFn(getQueue);
  const claimFn = useServerFn(claimProject);

  const meQ = useQuery({ queryKey: ["me"], queryFn: () => meFn(), retry: false });
  const isAuthed = !!meQ.data?.actor?.userId;

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await projectsFn()).data,
    enabled: isAuthed,
  });

  const queue = useQuery({
    queryKey: ["queue"],
    queryFn: async () => (await queueFn()).data,
    enabled: isAuthed,
  });

  const claim = useMutation({
    mutationFn: (id: string) => claimFn({ data: { id } }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["queue"] });
      nav({ to: "/projects/$id", params: { id } });
    },
    onError: (e) => window.alert((e as Error).message),
  });

  if (meQ.isLoading) {
    return <AppShell title="Console"><div className="p-8 text-sm text-muted-foreground">Loading…</div></AppShell>;
  }

  if (!isAuthed) {
    return (
      <AppShell title="Console">
        <div className="animate-reveal space-y-4 py-16 text-center">
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Authentication required</div>
          <h1 className="font-display text-3xl">Sign in to Artemis</h1>
          <p className="text-sm text-muted-foreground">Operator console requires a designer, sales, or admin account.</p>
          <div className="flex justify-center gap-3">
            <Link to="/auth" className="rounded-sm bg-foreground px-5 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground">
              Sign in
            </Link>
            <Link to="/request" className="rounded-sm border border-border px-5 py-2 text-sm text-foreground hover:bg-surface-raised">
              Submit request
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const projectList = projects.data ?? [];
  const queueList = queue.data ?? [];
  const kpis = {
    waiting: queueList.length,
    inProgress: projectList.filter((p) => p.status === "in_progress").length,
    completed: projectList.filter((p) => ["design_complete", "proposal_sent", "closed"].includes(p.status)).length,
    proposals: projectList.filter((p) => p.status === "proposal_sent").length,
  };

  return (
    <AppShell title="Console">
      <div className="animate-reveal space-y-8">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-accent">Live Operations</div>
          <h1 className="mt-1 font-display text-3xl tracking-tight">
            Welcome, {meQ.data?.actor.label}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Role: <span className="text-foreground">{meQ.data?.roles.join(", ") || "none assigned"}</span>
          </p>
        </div>

        <KpiStrip kpis={kpis} />

        <section className="space-y-3">
          <h2 className="font-display text-sm uppercase tracking-widest text-muted-foreground">
            Designer queue · {queueList.length}
          </h2>
          {queueList.length === 0 ? (
            <div className="rounded-lg bg-surface p-6 text-sm text-muted-foreground ring-1 ring-white/5">
              Queue is empty. New requests will appear here.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {queueList.map((p) => (
                <div key={p.id} className="rounded-lg bg-surface p-5 ring-1 ring-white/5 architectural-shadow">
                  <div className="flex items-center justify-between font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span>{p.number}</span>
                    <span className="text-accent">{p.readiness_score}/100</span>
                  </div>
                  <h3 className="mt-2 font-display text-base tracking-tight">{p.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{p.homeowner?.name} · {p.address}</p>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => claim.mutate(p.id)}
                      disabled={claim.isPending}
                      className="rounded-sm bg-foreground px-3 py-1.5 text-xs font-semibold text-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                    >
                      Claim
                    </button>
                    <Link
                      to="/projects/$id" params={{ id: p.id }}
                      className="rounded-sm border border-border px-3 py-1.5 text-xs text-foreground hover:bg-surface-raised"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-sm uppercase tracking-widest text-muted-foreground">
            All projects · {projectList.length}
          </h2>
          {projectList.length === 0 ? (
            <div className="rounded-lg bg-surface p-6 text-sm text-muted-foreground ring-1 ring-white/5">
              No projects yet. Submit a design request to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {projectList.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={{
                    id: p.id,
                    number: p.number,
                    title: p.title,
                    address: p.address ?? "",
                    customerName: p.homeowner?.name ?? "Homeowner",
                    customerEmail: p.homeowner?.email ?? "",
                    projectType: p.project_type ?? "—",
                    complexity: (p.complexity as never) ?? "Standard",
                    readinessScore: p.readiness_score,
                    filesCount: p.files_count,
                    dueDate: p.due_date ?? "TBD",
                    status: p.status as never,
                    priority: (p.priority as never) ?? "Normal",
                    createdAt: new Date(p.created_at).toLocaleDateString(),
                    claimedBy: p.claimed_by ?? undefined,
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
