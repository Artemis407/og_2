import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/artemis/app-shell";
import { api, type PermitRow } from "@/lib/api-client";
import { BUCKET_CLASS } from "@/lib/permits-labels";

export const Route = createFileRoute("/permits/inspections")({
  head: () => ({
    meta: [
      { title: "Inspections · Artemis" },
      { name: "description", content: "Every inspection across every active permit — schedule, record results, and drive corrections." },
      { property: "og:title", content: "Inspections · Artemis" },
      { property: "og:description", content: "Track pool, electrical, and structural inspections across the portfolio." },
    ],
  }),
  component: Inspections,
});

function Inspections() {
  const qc = useQueryClient();
  const permits = useQuery({
    queryKey: ["permits", "issued"],
    queryFn: async () => {
      const list = (await api.permits.list({})) as PermitRow[];
      // Filter to permits with any pending or scheduled inspections shown in detail response.
      // Keep it broad: any issued/construction permit.
      return list.filter((p) => ["permit_issued", "construction_and_inspection_phase", "final_inspection_pending", "ready_for_close_out"].includes(p.stage));
    },
  });

  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <AppShell title="Inspections">
      <div className="animate-reveal space-y-6">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Inspections</div>
          <h1 className="font-display text-3xl">Field inspection tracker</h1>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]">
          <div className="rounded-lg border border-border bg-surface/40">
            <div className="border-b border-border px-4 py-3 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              Permits in the field
            </div>
            <ul className="divide-y divide-border">
              {(permits.data ?? []).map((p) => (
                <li key={p.id}>
                  <button onClick={() => setOpenId(p.id)}
                    className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-white/5 ${openId === p.id ? "bg-white/5" : ""}`}>
                    <div>
                      <div>{p.project?.number} — {p.homeowner?.name}</div>
                      <div className="text-muted-foreground text-[11px]">{p.property_address ?? p.homeowner?.address}</div>
                    </div>
                    <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${BUCKET_CLASS[p.status_bucket] ?? BUCKET_CLASS.gray}`}>
                      {p.status_bucket}
                    </span>
                  </button>
                </li>
              ))}
              {permits.isSuccess && (permits.data?.length ?? 0) === 0 && (
                <li className="px-4 py-6 text-muted-foreground text-[12px]">No permits currently in inspection phase.</li>
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-surface/40 p-6">
            {openId ? <InspectionDetail permitId={openId} onChange={() => qc.invalidateQueries({ queryKey: ["permit", openId] })} /> :
              <div className="text-muted-foreground text-[12px]">Select a permit to view and record inspections.</div>}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function InspectionDetail({ permitId, onChange }: { permitId: string; onChange: () => void }) {
  const q = useQuery({ queryKey: ["permit", permitId], queryFn: () => api.permits.get(permitId) });
  const [newType, setNewType] = useState("");
  const [newDate, setNewDate] = useState("");

  const add = useMutation({
    mutationFn: () => api.permits.addInspection({
      permit_id: permitId, inspection_type: newType, scheduled_date: newDate || undefined, required: true,
    }),
    onSuccess: () => { setNewType(""); setNewDate(""); q.refetch(); onChange(); },
  });

  const schedule = useMutation({
    mutationFn: (v: { id: string; date: string }) => api.permits.scheduleInspection(v.id, v.date),
    onSuccess: () => { q.refetch(); onChange(); },
  });

  const record = useMutation({
    mutationFn: (v: { id: string; result: "passed" | "failed" | "cancelled" | "waived"; notes?: string }) =>
      api.permits.recordInspection({
        inspection_id: v.id, result: v.result,
        failure_notes: v.result === "failed" ? v.notes : undefined,
        correction_required: v.result === "failed",
      }),
    onSuccess: () => { q.refetch(); onChange(); },
  });

  if (q.isLoading || !q.data) return <div className="text-muted-foreground text-[12px]">Loading permit…</div>;
  const permit = q.data.permit as { id: string; permit_number: string | null; project_id: string;
    inspections: Array<{ id: string; sequence: number; inspection_type: string; scheduled_date: string | null; result: string; failure_notes: string | null }> };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Permit {permit.permit_number ?? "—"}</div>
          <Link to="/permits/$id" params={{ id: permit.id }} className="font-display text-lg hover:text-accent">Open permit workspace →</Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Inspection</th>
              <th className="px-3 py-2">Scheduled</th>
              <th className="px-3 py-2">Result</th>
              <th className="px-3 py-2 text-right">Record</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface/50">
            {(permit.inspections ?? []).sort((a, b) => a.sequence - b.sequence).map((i) => (
              <tr key={i.id}>
                <td className="px-3 py-2 text-muted-foreground">{i.sequence}</td>
                <td className="px-3 py-2">{i.inspection_type}</td>
                <td className="px-3 py-2">
                  <input type="date" defaultValue={i.scheduled_date ?? ""}
                    onBlur={(e) => e.target.value && e.target.value !== i.scheduled_date && schedule.mutate({ id: i.id, date: e.target.value })}
                    className="rounded-sm border border-border bg-surface px-2 py-1 text-[11px] outline-none" />
                </td>
                <td className="px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                    i.result === "passed" ? "bg-emerald-500/15 text-emerald-300" :
                    i.result === "failed" ? "bg-red-500/15 text-red-300" :
                    "bg-white/5 text-muted-foreground"
                  }`}>{i.result}</span>
                  {i.failure_notes && <div className="mt-1 text-[10px] text-muted-foreground">{i.failure_notes}</div>}
                </td>
                <td className="px-3 py-2 text-right">
                  {i.result === "pending" && (
                    <div className="flex justify-end gap-1">
                      <button onClick={() => record.mutate({ id: i.id, result: "passed" })}
                        className="rounded-sm bg-emerald-500/20 px-2 py-1 text-[10px] text-emerald-200 hover:bg-emerald-500/30">Pass</button>
                      <button onClick={() => {
                        const notes = window.prompt("Failure notes?");
                        if (notes !== null) record.mutate({ id: i.id, result: "failed", notes });
                      }} className="rounded-sm bg-red-500/20 px-2 py-1 text-[10px] text-red-200 hover:bg-red-500/30">Fail</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {(permit.inspections?.length ?? 0) === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">No inspections yet. Apply a jurisdiction template or add manually.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (newType) add.mutate(); }}
        className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface/60 p-4">
        <div className="flex flex-1 flex-col">
          <label className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Add inspection</label>
          <input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="e.g. Steel / bonding"
            className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px] outline-none focus:border-accent" />
        </div>
        <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
          className="rounded-sm border border-border bg-surface px-3 py-2 text-[12px] outline-none" />
        <button disabled={!newType || add.isPending}
          className="rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground disabled:opacity-50">
          Add
        </button>
      </form>
    </div>
  );
}
