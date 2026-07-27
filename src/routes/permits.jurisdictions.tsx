import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/artemis/app-shell";
import { api } from "@/lib/api-client";

export const Route = createFileRoute("/permits/jurisdictions")({
  head: () => ({
    meta: [
      { title: "Jurisdictions · Artemis" },
      { name: "description", content: "Configurable jurisdiction directory with portal URLs, contacts, and automation status." },
      { property: "og:title", content: "Jurisdictions · Artemis" },
      { property: "og:description", content: "Every municipality Artemis pulls permits through." },
    ],
  }),
  component: Jurisdictions,
});

function Jurisdictions() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["jurisdictions"], queryFn: () => api.jurisdictions.list() });
  const [form, setForm] = useState({
    name: "", region: "", portal_url: "", contact_name: "", contact_email: "", contact_phone: "", automation_available: false,
  });
  const create = useMutation({
    mutationFn: () => api.jurisdictions.create(form as never),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["jurisdictions"] });
      setForm({ name: "", region: "", portal_url: "", contact_name: "", contact_email: "", contact_phone: "", automation_available: false }); },
    onError: (e) => window.alert((e as Error).message),
  });

  return (
    <AppShell title="Jurisdictions">
      <div className="animate-reveal grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div>
            <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Jurisdictions</div>
            <h1 className="font-display text-3xl">Every municipality you file with</h1>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-surface font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Portal</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Automation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface/50">
                {(q.data ?? []).map((j: { id: string; name: string; region: string | null; portal_url: string | null; contact_name: string | null; contact_email: string | null; automation_available: boolean }) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3">{j.name}</td>
                    <td className="px-4 py-3">{j.region ?? "—"}</td>
                    <td className="px-4 py-3">
                      {j.portal_url ? <a href={j.portal_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">Open portal ↗</a> : "—"}
                    </td>
                    <td className="px-4 py-3">{j.contact_name ?? "—"}<div className="text-muted-foreground text-[11px]">{j.contact_email}</div></td>
                    <td className="px-4 py-3">
                      <span className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                        j.automation_available ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-muted-foreground"
                      }`}>{j.automation_available ? "Available" : "Manual"}</span>
                    </td>
                  </tr>
                ))}
                {q.isSuccess && (q.data?.length ?? 0) === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No jurisdictions yet. Add one on the right.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); if (form.name) create.mutate(); }}
          className="h-fit space-y-3 rounded-lg border border-border bg-surface/40 p-5">
          <h3 className="font-display text-lg">Add jurisdiction</h3>
          {[
            ["name", "Name"], ["region", "Region / county"], ["portal_url", "Portal URL"],
            ["contact_name", "Contact name"], ["contact_email", "Contact email"], ["contact_phone", "Contact phone"],
          ].map(([k, label]) => (
            <label key={k} className="block">
              <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
              <input value={(form as Record<string, unknown>)[k] as string ?? ""}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                className="mt-1 w-full rounded-sm border border-border bg-surface px-3 py-2 text-[12px] outline-none focus:border-accent" />
            </label>
          ))}
          <label className="flex items-center gap-2 text-[12px]">
            <input type="checkbox" checked={form.automation_available}
              onChange={(e) => setForm({ ...form, automation_available: e.target.checked })} />
            Automation available (portal or API)
          </label>
          <button type="submit" disabled={!form.name || create.isPending}
            className="w-full rounded-sm bg-accent px-4 py-2 text-[12px] font-semibold text-accent-foreground disabled:opacity-50">
            {create.isPending ? "Saving…" : "Save jurisdiction"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
