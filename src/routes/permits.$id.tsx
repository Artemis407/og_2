import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";
import {
  STAGE_LABELS, PERMIT_STAGES, BUCKET_CLASS, PERMIT_TYPE_LABELS,
} from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Permit ${params.id.slice(0, 8)} · Artemis` },
      { name: "description", content: "Permit workspace — stage pipeline, fees, inspections, corrections, and full event timeline." },
    ],
  }),
  component: PermitDetail,
});

function PermitDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["permit", id], queryFn: () => api.permits.get(id) });
  const jurisdictions = useQuery({ queryKey: ["jurisdictions"], queryFn: () => api.jurisdictions.list() });
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api.jurisdictions.listTemplates() });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["permit", id] });

  const stage = useMutation({
    mutationFn: (s: string) => api.permits.updateStage(id, s),
    onSuccess: invalidate, onError: (e) => window.alert((e as Error).message),
  });
  const assignJur = useMutation({
    mutationFn: (jid: string) => api.permits.assignJurisdiction(id, jid),
    onSuccess: invalidate,
  });
  const applyTpl = useMutation({
    mutationFn: (tid: string) => api.permits.applyTemplate(id, tid),
    onSuccess: invalidate,
  });
  const patch = useMutation({
    mutationFn: (p: Record<string, unknown>) => api.permits.update(id, p),
    onSuccess: invalidate,
  });
  const addFee = useMutation({
    mutationFn: (v: { fee_type: string; phase: string; amount: number; due_date?: string }) =>
      api.permits.addFee({ permit_id: id, ...v } as never),
    onSuccess: invalidate,
  });
  const markPaid = useMutation({
    mutationFn: (feeId: string) => api.permits.markFeePaid(feeId), onSuccess: invalidate,
  });
  const reqCorr = useMutation({
    mutationFn: (desc: string) => api.permits.requestCorrections(id, desc), onSuccess: invalidate,
  });
  const resubCorr = useMutation({
    mutationFn: (cid: string) => api.permits.resubmitCorrections(cid), onSuccess: invalidate,
  });

  if (q.isLoading || !q.data) return <AppShell title="Permit"><div className="p-8 text-muted-foreground">Loading…</div></AppShell>;

  type PermitDetailShape = {
    id: string; permit_number: string | null; permit_type: string; project_id: string;
    stage: string; status_bucket: string; jurisdiction_id: string | null;
    template_id: string | null; contractor: string | null; engineer: string | null;
    property_address: string | null; notes: string | null;
    submission_date: string | null; issue_date: string | null; expiration_date: string | null;
    stage_entered_at: string; last_update_source: string;
    needs_human_review: boolean;
    jurisdiction?: { name: string };
    fees: Array<{ id: string; fee_type: string; phase: string; amount: number; paid: boolean; due_date: string | null; paid_date: string | null }>;
    inspections: Array<{ id: string; sequence: number; inspection_type: string; scheduled_date: string | null; result: string }>;
    corrections: Array<{ id: string; description: string; requested_at: string; resubmitted_at: string | null }>;
    documents: Array<{ id: string; kind: string; original_name: string | null }>;
  };
  const permit = q.data.permit as PermitDetailShape;
  const events = q.data.events as Array<{ id: string; type: string; actor_label: string | null; payload: Record<string, unknown>; created_at: string }>;

  return (
    <AppShell title="Permit">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="animate-reveal space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              <span>Permit {permit.permit_number ?? "—"}</span><span>·</span>
              <span>{PERMIT_TYPE_LABELS[permit.permit_type] ?? permit.permit_type}</span>
              <span>·</span>
              <Link to="/projects/$id" params={{ id: permit.project_id }} className="hover:text-accent">
                Open project →
              </Link>
            </div>
            <h1 className="font-display text-3xl">{STAGE_LABELS[permit.stage] ?? permit.stage}</h1>
            <div className="flex items-center gap-3">
              <span className={`inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[permit.status_bucket] ?? BUCKET_CLASS.gray}`}>
                {permit.status_bucket}
              </span>
              <span className="text-[11px] text-muted-foreground">
                In stage since {new Date(permit.stage_entered_at).toLocaleDateString()} · last update via {permit.last_update_source}
              </span>
              {permit.needs_human_review && (
                <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] uppercase tracking-widest text-red-300">
                  Needs human review
                </span>
              )}
            </div>
          </div>

          {/* Overview grid */}
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
            {[
              { l: "Jurisdiction", v: permit.jurisdiction?.name ?? "Unassigned" },
              { l: "Contractor", v: permit.contractor ?? "—" },
              { l: "Engineer", v: permit.engineer ?? "—" },
              { l: "Property", v: permit.property_address ?? "—" },
              { l: "Submitted", v: permit.submission_date ?? "—" },
              { l: "Issued", v: permit.issue_date ?? "—" },
              { l: "Expires", v: permit.expiration_date ?? "—" },
              { l: "Permit #", v: permit.permit_number ?? "—" },
            ].map((c) => (
              <div key={c.l} className="bg-surface p-4">
                <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">{c.l}</div>
                <div className="mt-1 text-sm">{c.v}</div>
              </div>
            ))}
          </div>

          {/* Manual controls */}
          <div className="space-y-3 rounded-lg bg-surface p-6 architectural-shadow">
            <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Manual controls</div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-[12px]">
                Stage
                <select value={permit.stage} onChange={(e) => stage.mutate(e.target.value)}
                  className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
                  {PERMIT_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-[12px]">
                Jurisdiction
                <select value={permit.jurisdiction_id ?? ""} onChange={(e) => e.target.value && assignJur.mutate(e.target.value)}
                  className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
                  <option value="">—</option>
                  {(jurisdictions.data ?? []).map((j: { id: string; name: string }) => (
                    <option key={j.id} value={j.id}>{j.name}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-[12px]">
                Apply template
                <select defaultValue="" onChange={(e) => { if (e.target.value) applyTpl.mutate(e.target.value); e.target.value = ""; }}
                  className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
                  <option value="">Select…</option>
                  {(templates.data ?? []).filter((t: { permit_type: string; jurisdiction_id: string }) =>
                    t.permit_type === permit.permit_type && (!permit.jurisdiction_id || t.jurisdiction_id === permit.jurisdiction_id))
                    .map((t: { id: string; name: string }) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <input type="date" defaultValue={permit.expiration_date ?? ""}
                onBlur={(e) => e.target.value !== (permit.expiration_date ?? "") && patch.mutate({ expiration_date: e.target.value || null })}
                className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]"
                title="Expiration date" />
            </div>
          </div>

          {/* Fees */}
          <FeesSection permit={permit} onAdd={addFee.mutate} onMarkPaid={markPaid.mutate} />

          {/* Inspections */}
          <InspectionsSection permit={permit} onChange={invalidate} />

          {/* Corrections */}
          <div className="space-y-2 rounded-lg bg-surface p-6 architectural-shadow">
            <div className="flex items-center justify-between">
              <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Corrections</div>
              <button onClick={() => {
                const d = window.prompt("Describe the corrections requested by the jurisdiction:");
                if (d) reqCorr.mutate(d);
              }} className="rounded-sm border border-border px-3 py-1 text-[11px] hover:bg-surface-raised">
                Log corrections
              </button>
            </div>
            <ul className="space-y-2">
              {permit.corrections.map((c) => (
                <li key={c.id} className="rounded border border-border p-3 text-[12px]">
                  <div>{c.description}</div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Requested {new Date(c.requested_at).toLocaleDateString()}</span>
                    {c.resubmitted_at
                      ? <span>Resubmitted {new Date(c.resubmitted_at).toLocaleDateString()}</span>
                      : <button onClick={() => resubCorr.mutate(c.id)} className="text-accent hover:underline">Mark resubmitted</button>}
                  </div>
                </li>
              ))}
              {permit.corrections.length === 0 && <li className="text-[11px] text-muted-foreground">No corrections.</li>}
            </ul>
          </div>

          <Link to="/permits" className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground">
            ← Back to permit dashboard
          </Link>
        </div>

        <aside className="animate-reveal h-fit space-y-4 rounded-lg bg-surface p-6 architectural-shadow">
          <h3 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">Event Timeline</h3>
          <ol className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className="border-l border-border pl-3">
                <div className="font-instrument text-[10px] uppercase tracking-widest text-accent">{e.type}</div>
                <div className="text-[12px]">{e.actor_label ?? "System"}</div>
                <div className="text-[11px] text-muted-foreground">{new Date(e.created_at).toLocaleString()}</div>
                {Object.keys(e.payload ?? {}).length > 0 && (
                  <pre className="mt-1 max-h-32 overflow-auto rounded bg-surface-raised p-2 text-[10px] text-muted-foreground">
                    {JSON.stringify(e.payload, null, 2)}
                  </pre>
                )}
              </li>
            ))}
            {events.length === 0 && <li className="text-[11px] text-muted-foreground">No events yet.</li>}
          </ol>
        </aside>
      </div>
    </AppShell>
  );
}

function FeesSection({
  permit, onAdd, onMarkPaid,
}: {
  permit: { fees: Array<{ id: string; fee_type: string; phase: string; amount: number; paid: boolean; due_date: string | null; paid_date: string | null }> };
  onAdd: (v: { fee_type: string; phase: string; amount: number; due_date?: string }) => void;
  onMarkPaid: (id: string) => void;
}) {
  const [feeType, setFeeType] = useState("application");
  const [phase, setPhase] = useState("pre_submission");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const totals = permit.fees.reduce((a, f) => { a[f.paid ? "paid" : "outstanding"] += Number(f.amount); return a; }, { paid: 0, outstanding: 0 });

  return (
    <div className="space-y-3 rounded-lg bg-surface p-6 architectural-shadow">
      <div className="flex items-center justify-between">
        <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Fees</div>
        <div className="text-[11px] text-muted-foreground">
          Outstanding <span className="text-red-300">${totals.outstanding.toLocaleString()}</span>
          <span className="mx-2">·</span> Paid <span className="text-emerald-300">${totals.paid.toLocaleString()}</span>
        </div>
      </div>
      <div className="overflow-hidden rounded border border-border">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-surface-raised font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Phase</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Due</th><th className="px-3 py-2">Status</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {permit.fees.map((f) => (
              <tr key={f.id}>
                <td className="px-3 py-2">{f.fee_type}</td>
                <td className="px-3 py-2">{f.phase}</td>
                <td className="px-3 py-2">${Number(f.amount).toLocaleString()}</td>
                <td className="px-3 py-2">{f.due_date ?? "—"}</td>
                <td className="px-3 py-2">
                  {f.paid ? <span className="text-emerald-300">Paid {f.paid_date}</span> : <span className="text-red-300">Outstanding</span>}
                </td>
                <td className="px-3 py-2 text-right">
                  {!f.paid && <button onClick={() => onMarkPaid(f.id)} className="text-accent hover:underline">Mark paid</button>}
                </td>
              </tr>
            ))}
            {permit.fees.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-center text-muted-foreground">No fees on file.</td></tr>}
          </tbody>
        </table>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); const amt = parseFloat(amount); if (amt >= 0) onAdd({ fee_type: feeType, phase, amount: amt, due_date: due || undefined }); setAmount(""); setDue(""); }}
        className="flex flex-wrap items-end gap-2">
        <select value={feeType} onChange={(e) => setFeeType(e.target.value)}
          className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
          {["registration","engineering","application","plan_review","resubmittal","impact","issuance","renewal","inspection","other"]
            .map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={phase} onChange={(e) => setPhase(e.target.value)}
          className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
          {["pre_submission","during_review","pre_issuance","renewal_reinspection"].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount"
          className="w-32 rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)}
          className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
        <button className="rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground">Add fee</button>
      </form>
    </div>
  );
}

function InspectionsSection({
  permit, onChange,
}: {
  permit: { id: string; inspections: Array<{ id: string; sequence: number; inspection_type: string; scheduled_date: string | null; result: string }> };
  onChange: () => void;
}) {
  const add = useMutation({
    mutationFn: (v: { type: string; date?: string }) => api.permits.addInspection({
      permit_id: permit.id, inspection_type: v.type, scheduled_date: v.date, required: true,
    }),
    onSuccess: onChange,
  });
  const schedule = useMutation({
    mutationFn: (v: { id: string; date: string }) => api.permits.scheduleInspection(v.id, v.date),
    onSuccess: onChange,
  });
  const record = useMutation({
    mutationFn: (v: { id: string; result: "passed" | "failed"; notes?: string }) => api.permits.recordInspection({
      inspection_id: v.id, result: v.result,
      failure_notes: v.result === "failed" ? v.notes : undefined,
      correction_required: v.result === "failed",
    }),
    onSuccess: onChange,
  });
  const [newType, setNewType] = useState("");
  const [newDate, setNewDate] = useState("");

  return (
    <div className="space-y-3 rounded-lg bg-surface p-6 architectural-shadow">
      <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Inspections</div>
      <div className="overflow-hidden rounded border border-border">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-surface-raised font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Scheduled</th><th className="px-3 py-2">Result</th><th></th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {permit.inspections.sort((a, b) => a.sequence - b.sequence).map((i) => (
              <tr key={i.id}>
                <td className="px-3 py-2 text-muted-foreground">{i.sequence}</td>
                <td className="px-3 py-2">{i.inspection_type}</td>
                <td className="px-3 py-2">
                  <input type="date" defaultValue={i.scheduled_date ?? ""}
                    onBlur={(e) => e.target.value && e.target.value !== i.scheduled_date && schedule.mutate({ id: i.id, date: e.target.value })}
                    className="rounded-sm border border-border bg-surface px-2 py-1 text-[11px]" />
                </td>
                <td className="px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                    i.result === "passed" ? "bg-emerald-500/15 text-emerald-300" :
                    i.result === "failed" ? "bg-red-500/15 text-red-300" :
                    "bg-white/5 text-muted-foreground"
                  }`}>{i.result}</span>
                </td>
                <td className="px-3 py-2 text-right">
                  {i.result === "pending" && (
                    <div className="flex justify-end gap-1">
                      <button onClick={() => record.mutate({ id: i.id, result: "passed" })}
                        className="rounded-sm bg-emerald-500/20 px-2 py-1 text-[10px] text-emerald-200">Pass</button>
                      <button onClick={() => {
                        const notes = window.prompt("Failure notes?");
                        if (notes !== null) record.mutate({ id: i.id, result: "failed", notes });
                      }} className="rounded-sm bg-red-500/20 px-2 py-1 text-[10px] text-red-200">Fail</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {permit.inspections.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-center text-muted-foreground">No inspections. Apply a template or add manually.</td></tr>}
          </tbody>
        </table>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (newType) add.mutate({ type: newType, date: newDate || undefined }); setNewType(""); setNewDate(""); }}
        className="flex flex-wrap items-end gap-2">
        <input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="Inspection type"
          className="flex-1 rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
        <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
          className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
        <button className="rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground">Add inspection</button>
      </form>
    </div>
  );
}
