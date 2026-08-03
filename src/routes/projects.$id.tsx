import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { AppShell } from "@/components/artemis/app-shell";
import { STATUS_LABELS } from "@/lib/artemis-data";
import {
  getProject, claimProject, completeProject, sendProposal,
  acceptProposal, requestMoreInfo, getMe,
} from "@/lib/artemis.functions";
import { api, type PermitRow } from "@/lib/api-client";
import { STAGE_LABELS, BUCKET_CLASS, PERMIT_TYPES, PERMIT_TYPE_LABELS } from "@/lib/permits-labels";

export const Route = createFileRoute("/projects/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Project ${params.id.slice(0, 8)} · Artemis` },
      { name: "description", content: "Project workspace — event timeline, claim status, and role-aware workflow actions." },
    ],
  }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const meFn = useServerFn(getMe);
  const getFn = useServerFn(getProject);
  const claimFn = useServerFn(claimProject);
  const completeFn = useServerFn(completeProject);
  const sendFn = useServerFn(sendProposal);
  const acceptFn = useServerFn(acceptProposal);
  const infoFn = useServerFn(requestMoreInfo);

  const meQ = useQuery({ queryKey: ["me"], queryFn: () => meFn(), retry: false });
  const q = useQuery({
    queryKey: ["project", id],
    queryFn: async () => (await getFn({ data: { id } })),
    enabled: !!meQ.data?.actor.userId,
  });

  const [amount, setAmount] = useState("");
  const invalidate = () => qc.invalidateQueries({ queryKey: ["project", id] });

  const claim = useMutation({ mutationFn: () => claimFn({ data: { id } }), onSuccess: invalidate, onError: (e) => window.alert((e as Error).message) });
  const complete = useMutation({ mutationFn: () => completeFn({ data: { id } }), onSuccess: invalidate });
  const send = useMutation({
    mutationFn: (amt: number) => sendFn({ data: { projectId: id, amount: amt } }),
    onSuccess: () => { setAmount(""); invalidate(); },
    onError: (e) => window.alert((e as Error).message),
  });
  const accept = useMutation({
    mutationFn: (proposalId: string) => acceptFn({ data: { proposalId } }),
    onSuccess: invalidate,
  });

  if (!meQ.isLoading && !meQ.data?.actor.userId) {
    return (
      <AppShell title="Project">
        <div className="animate-reveal space-y-4">
          <h1 className="font-display text-2xl">Sign in required</h1>
          <Link to="/auth" className="text-accent underline">Sign in</Link>
        </div>
      </AppShell>
    );
  }

  if (q.isLoading || !q.data) {
    return <AppShell title="Project"><div className="p-8 text-sm text-muted-foreground">Loading…</div></AppShell>;
  }

  const project = q.data.project as { id: string; number: string; title: string; address: string | null;
    project_type: string | null; complexity: string | null; priority: string; status: string;
    readiness_score: number; files_count: number; due_date: string | null; claimed_by: string | null;
    request_id: string | null;
    homeowner: { name: string; email: string } | null;
  };
  const events = q.data.events as Array<{ id: string; type: string; actor_label: string | null; payload: Record<string, unknown>; created_at: string }>;

  const role = meQ.data?.actor.role;
  const isMe = project.claimed_by === meQ.data?.actor.userId;
  const canClaim = role && ["designer", "admin"].includes(role) && project.status === "waiting_for_designer";
  const canComplete = role && ["designer", "admin"].includes(role) && project.status === "in_progress" && (isMe || role === "admin");
  const canPropose = role && ["sales", "admin"].includes(role) && project.status === "design_complete";
  const canAccept = role && ["sales", "admin"].includes(role) && project.status === "proposal_sent";
  const canRequestInfo = role && ["designer", "admin"].includes(role) && project.status === "waiting_for_designer" && !!project.request_id;

  return (
    <AppShell title="Project">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="animate-reveal space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              <span>{project.number}</span><span>·</span>
              <span className="text-accent">{(STATUS_LABELS as Record<string, string>)[project.status] ?? project.status}</span>
              {project.claimed_by ? (<><span>·</span><span>Claimed</span></>) : null}
            </div>
            <h1 className="font-display text-3xl tracking-tight">{project.title}</h1>
            <p className="text-sm text-muted-foreground">{project.address}</p>
          </div>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
            {[
              { l: "Customer", v: project.homeowner?.name ?? "—" },
              { l: "Type", v: project.project_type ?? "—" },
              { l: "Complexity", v: project.complexity ?? "—" },
              { l: "Deadline", v: project.due_date ?? "—" },
              { l: "Files", v: String(project.files_count) },
              { l: "Priority", v: project.priority },
              { l: "Readiness", v: `${project.readiness_score}/100` },
              { l: "Status", v: (STATUS_LABELS as Record<string, string>)[project.status] ?? project.status },
            ].map((c) => (
              <div key={c.l} className="bg-surface p-4">
                <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">{c.l}</div>
                <div className="mt-1 text-sm text-foreground">{c.v}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
            <div className="mb-4 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              Workflow actions · {role ?? "no role"}
            </div>
            <div className="flex flex-wrap gap-3">
              {canClaim && (
                <button onClick={() => claim.mutate()} disabled={claim.isPending}
                  className="rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50">
                  Claim
                </button>
              )}
              {canComplete && (
                <button onClick={() => complete.mutate()} disabled={complete.isPending}
                  className="rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-50">
                  Mark design complete
                </button>
              )}
              {canPropose && (
                <div className="flex items-center gap-2">
                  <input type="number" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
                    className="w-32 rounded-sm border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent" />
                  <button onClick={() => {
                    const a = parseFloat(amount);
                    if (!a || a <= 0) return window.alert("Enter a valid amount.");
                    send.mutate(a);
                  }} disabled={send.isPending}
                    className="rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50">
                    Send proposal
                  </button>
                </div>
              )}
              {canAccept && (
                <button onClick={() => {
                  const proposalId = window.prompt("Paste proposal id (from timeline payload).");
                  if (proposalId) accept.mutate(proposalId);
                }} className="rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90">
                  Mark accepted
                </button>
              )}
              {canRequestInfo && project.request_id && (
                <button onClick={() => {
                  const n = window.prompt("What info is needed from the homeowner?");
                  if (n) infoFn({ data: { requestId: project.request_id!, note: n } }).then(invalidate);
                }} className="rounded-sm border border-border bg-transparent px-4 py-2 text-sm text-foreground hover:bg-surface-raised">
                  Request more info
                </button>
              )}
              {!canClaim && !canComplete && !canPropose && !canAccept && !canRequestInfo && (
                <span className="text-[12px] text-muted-foreground">No actions available for this role at this stage.</span>
              )}
            </div>
          </div>

          <PermitsPanel projectId={project.id} />

          <Link to="/console" className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground">
            ← Back to console
          </Link>
        </div>

        <aside className="animate-reveal h-fit space-y-4 rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
          <h3 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">Event Timeline</h3>
          <ol className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className="border-l border-border pl-3">
                <div className="font-instrument text-[10px] uppercase tracking-widest text-accent">{e.type}</div>
                <div className="text-[12px] text-foreground">{e.actor_label ?? "System"}</div>
                <div className="text-[11px] text-muted-foreground">
                  {new Date(e.created_at).toLocaleString()}
                </div>
                {Object.keys(e.payload ?? {}).length > 0 && (
                  <pre className="mt-1 max-h-32 overflow-auto rounded bg-surface-raised p-2 text-[10px] text-muted-foreground">
                    {JSON.stringify(e.payload, null, 2)}
                  </pre>
                )}
              </li>
            ))}
            {events.length === 0 && (
              <li className="text-[11px] text-muted-foreground">No events yet.</li>
            )}
          </ol>
        </aside>
      </div>
    </AppShell>
  );
}

function PermitsPanel({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["permits", "byProject", projectId],
    queryFn: () => api.permits.list({ project_id: projectId }) as Promise<PermitRow[]>,
  });
  const [showForm, setShowForm] = useState(false);
  const [permitType, setPermitType] = useState<string>("pool");
  const [permitNumber, setPermitNumber] = useState("");

  const create = useMutation({
    mutationFn: () => api.permits.create({
      project_id: projectId,
      permit_type: permitType as never,
      permit_number: permitNumber || undefined,
    }),
    onSuccess: () => {
      setShowForm(false); setPermitNumber("");
      qc.invalidateQueries({ queryKey: ["permits", "byProject", projectId] });
    },
    onError: (e) => window.alert((e as Error).message),
  });

  return (
    <div className="space-y-3 rounded-lg bg-surface p-6 architectural-shadow">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Permits</div>
          <div className="text-[11px] text-muted-foreground">Every permit filed against this project.</div>
        </div>
        <button onClick={() => setShowForm((s) => !s)}
          className="rounded-sm border border-border px-3 py-1 text-[11px] hover:bg-surface-raised">
          {showForm ? "Cancel" : "+ New permit"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
          className="flex flex-wrap items-end gap-2 rounded border border-border p-3">
          <label className="flex flex-col text-[11px]">
            <span className="font-instrument uppercase tracking-widest text-muted-foreground">Type</span>
            <select value={permitType} onChange={(e) => setPermitType(e.target.value)}
              className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
              {PERMIT_TYPES.map((t) => <option key={t} value={t}>{PERMIT_TYPE_LABELS[t]}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-[11px]">
            <span className="font-instrument uppercase tracking-widest text-muted-foreground">Permit number (optional)</span>
            <input value={permitNumber} onChange={(e) => setPermitNumber(e.target.value)}
              className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
          </label>
          <button className="rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground">Create</button>
        </form>
      )}

      <div className="overflow-hidden rounded border border-border">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-surface-raised font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Number</th><th className="px-3 py-2">Jurisdiction</th><th className="px-3 py-2">Stage</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(q.data ?? []).map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2">{PERMIT_TYPE_LABELS[p.permit_type] ?? p.permit_type}</td>
                <td className="px-3 py-2">{p.permit_number ?? "—"}</td>
                <td className="px-3 py-2">{p.jurisdiction?.name ?? "Unassigned"}</td>
                <td className="px-3 py-2">
                  <span className={`inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[p.status_bucket] ?? BUCKET_CLASS.gray}`}>
                    {STAGE_LABELS[p.stage] ?? p.stage}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  <Link to="/permits/$id" params={{ id: p.id }} className="text-accent hover:underline">Open →</Link>
                </td>
              </tr>
            ))}
            {q.isSuccess && (q.data?.length ?? 0) === 0 && (
              <tr><td colSpan={5} className="px-3 py-4 text-center text-muted-foreground">No permits filed yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
