import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";

import { AppShell } from "@/components/artemis/app-shell";
import { scoreReadiness, type DesignRequestDraft } from "@/lib/readiness";
import { submitDesignRequest } from "@/lib/artemis.functions";

export const Route = createFileRoute("/request")({
  head: () => ({
    meta: [
      { title: "New Design Request · Artemis" },
      { name: "description", content: "Homeowner intake with real-time completeness scoring for a swimming pool design request." },
      { property: "og:title", content: "New Design Request · Artemis" },
      { property: "og:description", content: "Homeowner intake with real-time completeness scoring." },
    ],
  }),
  component: NewRequestPage,
});

const EMPTY: DesignRequestDraft = {
  customerName: "", customerEmail: "", address: "",
  projectType: "", complexity: "", budgetRange: "",
  desiredDate: "", description: "", fileNames: [],
};

const projectTypes = ["Natural Stone Accents", "Integrated Spa", "Minimal Reflecting Pool", "Infinity Edge", "Lap Pool", "Renovation"];
const budgets = ["$50-100k", "$100-250k", "$250-500k", "$500k+"];

function ScoreDial({ score }: { score: number }) {
  const tone = score >= 85 ? "text-accent" : score >= 60 ? "text-foreground" : "text-status-critical";
  return (
    <div className="flex items-baseline gap-1">
      <span className={`font-display text-4xl ${tone}`}>{score}</span>
      <span className="font-instrument text-xs text-muted-foreground">/100</span>
    </div>
  );
}

function NewRequestPage() {
  const nav = useNavigate();
  const [draft, setDraft] = useState<DesignRequestDraft>(EMPTY);
  const readiness = useMemo(() => scoreReadiness(draft), [draft]);
  const submitFn = useServerFn(submitDesignRequest);

  const submit = useMutation({
    mutationFn: () =>
      submitFn({
        data: {
          customerName: draft.customerName,
          customerEmail: draft.customerEmail,
          address: draft.address,
          projectType: draft.projectType,
          complexity: draft.complexity,
          budgetRange: draft.budgetRange,
          desiredDate: draft.desiredDate,
          description: draft.description,
          fileNames: draft.fileNames,
          readinessScore: readiness.score,
        },
      }),
    onSuccess: (res) => nav({ to: "/projects/$id", params: { id: res.project_id } }),
    onError: (e) => window.alert((e as Error).message),
  });

  const update = <K extends keyof DesignRequestDraft>(k: K, v: DesignRequestDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const addFile = () => {
    const name = window.prompt("Reference file name (mock upload)");
    if (name) update("fileNames", [...draft.fileNames, name]);
  };

  const inputCls = "w-full rounded-sm border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-accent";

  return (
    <AppShell title="Intake">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <section className="animate-reveal space-y-6">
          <div>
            <span className="font-instrument text-[10px] uppercase tracking-widest text-accent">Homeowner Intake</span>
            <h1 className="font-display text-3xl tracking-tight">New Design Request</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Fill in as much detail as you can. Artemis scores completeness in real time —
              higher-readiness requests are routed to the designer queue first.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Full name</span>
              <input className={inputCls} value={draft.customerName} onChange={(e) => update("customerName", e.target.value)} maxLength={100} />
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Email</span>
              <input type="email" className={inputCls} value={draft.customerEmail} onChange={(e) => update("customerEmail", e.target.value)} maxLength={255} />
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Site address</span>
              <input className={inputCls} value={draft.address} onChange={(e) => update("address", e.target.value)} maxLength={200} />
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Project type</span>
              <select className={inputCls} value={draft.projectType} onChange={(e) => update("projectType", e.target.value)}>
                <option value="">Select…</option>
                {projectTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Complexity</span>
              <select className={inputCls} value={draft.complexity} onChange={(e) => update("complexity", e.target.value as DesignRequestDraft["complexity"])}>
                <option value="">Select…</option>
                <option value="Simple">Simple</option>
                <option value="Standard">Standard</option>
                <option value="Complex">Complex</option>
              </select>
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Budget range</span>
              <select className={inputCls} value={draft.budgetRange} onChange={(e) => update("budgetRange", e.target.value)}>
                <option value="">Select…</option>
                {budgets.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Target date</span>
              <input type="date" className={inputCls} value={draft.desiredDate} onChange={(e) => update("desiredDate", e.target.value)} />
            </label>
            <label className="block space-y-1.5"><span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Reference files</span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={addFile} className="rounded-sm border border-border bg-surface px-3 py-2 text-xs text-foreground hover:bg-surface-raised">
                  + Add file (mock)
                </button>
                <span className="text-[11px] text-muted-foreground">{draft.fileNames.length} attached</span>
              </div>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Describe the vision</span>
            <textarea className={`${inputCls} min-h-32 resize-y`} value={draft.description}
              onChange={(e) => update("description", e.target.value)} maxLength={2000}
              placeholder="Site orientation, existing features, materials, style references, must-haves…" />
          </label>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (readiness.score < 40) return window.alert("Please add more detail before submitting (score below 40).");
                if (!draft.customerName || !draft.customerEmail) return window.alert("Name and email are required.");
                submit.mutate();
              }}
              disabled={submit.isPending}
              className="rounded-sm bg-foreground px-6 py-2.5 text-sm font-semibold text-background transition-all hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
            >
              {submit.isPending ? "Submitting…" : "Submit request"}
            </button>
            <button onClick={() => setDraft(EMPTY)} className="rounded-sm border border-border bg-transparent px-4 py-2.5 text-sm text-foreground hover:bg-surface-raised">
              Reset
            </button>
          </div>
        </section>

        <aside className="animate-reveal h-fit space-y-4 rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
          <div>
            <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">Readiness Score</div>
            <ScoreDial score={readiness.score} />
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
            <div className={`h-full ${readiness.score >= 85 ? "bg-accent" : readiness.score >= 60 ? "bg-foreground/70" : "bg-status-critical"}`}
              style={{ width: `${readiness.score}%` }} />
          </div>
          <ul className="space-y-2 pt-2">
            {readiness.factors.map((f) => (
              <li key={f.label} className="flex items-center justify-between text-[12px]">
                <span className="text-foreground/85">{f.label}</span>
                <span className={`font-instrument text-[11px] ${f.ok ? "text-accent" : "text-muted-foreground"}`}>
                  {f.earned}/{f.max}
                </span>
              </li>
            ))}
          </ul>
          {readiness.missing.length ? (
            <div className="rounded border border-status-critical/30 bg-status-critical/5 p-3 text-[11px] text-foreground/80">
              Missing for full readiness: {readiness.missing.join(", ")}.
            </div>
          ) : (
            <div className="rounded border border-accent/30 bg-accent/5 p-3 text-[11px] text-accent">
              Fully ready — this request will go to the top of the designer queue.
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
