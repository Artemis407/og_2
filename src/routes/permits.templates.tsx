import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";
import { PERMIT_TYPES, PERMIT_TYPE_LABELS } from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/templates")({
  head: () => ({
    meta: [
      { title: "Permit Templates · Artemis" },
      { name: "description", content: "Per-jurisdiction permit templates: required inspections, fee checkpoints, and typical timelines." },
      { property: "og:title", content: "Permit Templates · Artemis" },
      { property: "og:description", content: "Configure exactly how each municipality handles permits." },
    ],
  }),
  component: Templates,
});

function Templates() {
  const qc = useQueryClient();
  const jurisdictions = useQuery({ queryKey: ["jurisdictions"], queryFn: () => api.jurisdictions.list() });
  const [jurisdictionId, setJurisdictionId] = useState<string>("");
  const templates = useQuery({
    queryKey: ["templates", jurisdictionId],
    queryFn: () => api.jurisdictions.listTemplates(jurisdictionId || undefined),
  });

  const [form, setForm] = useState({
    jurisdiction_id: "", permit_type: "pool", name: "",
    typical_review_days: 21, typical_total_days: 45,
    inspection_sequence: "[]", fee_checkpoints: "[]",
  });

  const create = useMutation({
    mutationFn: () => {
      let seq: unknown, fees: unknown;
      try { seq = JSON.parse(form.inspection_sequence || "[]"); } catch { throw new Error("Inspection sequence must be JSON"); }
      try { fees = JSON.parse(form.fee_checkpoints || "[]"); } catch { throw new Error("Fee checkpoints must be JSON"); }
      return api.jurisdictions.createTemplate({
        jurisdiction_id: form.jurisdiction_id,
        permit_type: form.permit_type as never,
        name: form.name,
        typical_review_days: form.typical_review_days,
        typical_total_days: form.typical_total_days,
        inspection_sequence: seq,
        fee_checkpoints: fees,
      } as never);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates"] }),
    onError: (e) => window.alert((e as Error).message),
  });

  return (
    <AppShell title="Permit Templates">
      <div className="animate-reveal grid grid-cols-1 gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Templates</div>
              <h1 className="font-display text-3xl">Jurisdiction playbooks</h1>
            </div>
            <select value={jurisdictionId} onChange={(e) => setJurisdictionId(e.target.value)}
              className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
              <option value="">All jurisdictions</option>
              {(jurisdictions.data ?? []).map((j: { id: string; name: string }) => (
                <option key={j.id} value={j.id}>{j.name}</option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Jurisdiction</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Review days</th>
                  <th className="px-4 py-3">Total days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface/50">
                {(templates.data ?? []).map((t) => {
                  const tt = t as unknown as {
                    id: string; name: string; permit_type: string;
                    typical_review_days: number | null; typical_total_days: number | null;
                    jurisdiction?: { name: string } | null;
                  };
                  return (
                  <tr key={tt.id}>
                    <td className="px-4 py-3">{tt.name}</td>
                    <td className="px-4 py-3">{tt.jurisdiction?.name ?? "—"}</td>
                    <td className="px-4 py-3">{PERMIT_TYPE_LABELS[tt.permit_type] ?? tt.permit_type}</td>
                    <td className="px-4 py-3">{tt.typical_review_days ?? "—"}</td>
                    <td className="px-4 py-3">{tt.typical_total_days ?? "—"}</td>
                  </tr>
                  );
                })}
                {templates.isSuccess && (templates.data?.length ?? 0) === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No templates yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); if (form.jurisdiction_id && form.name) create.mutate(); }}
          className="h-fit space-y-3 rounded-lg border border-border bg-surface/40 p-5">
          <h3 className="font-display text-lg">New template</h3>
          <label className="block">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Jurisdiction</span>
            <select value={form.jurisdiction_id} onChange={(e) => setForm({ ...form, jurisdiction_id: e.target.value })}
              className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
              <option value="">Select…</option>
              {(jurisdictions.data ?? []).map((j: { id: string; name: string }) => (
                <option key={j.id} value={j.id}>{j.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Permit type</span>
            <select value={form.permit_type} onChange={(e) => setForm({ ...form, permit_type: e.target.value })}
              className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
              {PERMIT_TYPES.map((t) => <option key={t} value={t}>{PERMIT_TYPE_LABELS[t]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Review days</span>
              <input type="number" value={form.typical_review_days}
                onChange={(e) => setForm({ ...form, typical_review_days: parseInt(e.target.value) || 0 })}
                className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
            </label>
            <label className="block">
              <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Total days</span>
              <input type="number" value={form.typical_total_days}
                onChange={(e) => setForm({ ...form, typical_total_days: parseInt(e.target.value) || 0 })}
                className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px]" />
            </label>
          </div>
          <label className="block">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              Inspection sequence (JSON: [{`{"type":"Steel","required":true}`}])
            </span>
            <textarea rows={3} value={form.inspection_sequence}
              onChange={(e) => setForm({ ...form, inspection_sequence: e.target.value })}
              className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 font-mono text-[11px]" />
          </label>
          <label className="block">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              Fee checkpoints (JSON: [{`{"fee_type":"application","phase":"pre_submission","amount":250}`}])
            </span>
            <textarea rows={3} value={form.fee_checkpoints}
              onChange={(e) => setForm({ ...form, fee_checkpoints: e.target.value })}
              className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 font-mono text-[11px]" />
          </label>
          <button type="submit" disabled={!form.jurisdiction_id || !form.name || create.isPending}
            className="w-full rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground disabled:opacity-50">
            {create.isPending ? "Saving…" : "Create template"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
