import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/artemis/app-shell";
import { Timeline } from "@/components/artemis/timeline";
import { STATUS_LABELS } from "@/lib/artemis-data";
import { artemis, select, useArtemis } from "@/lib/artemis-store";

export const Route = createFileRoute("/projects/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Project ${params.id} · Artemis` },
      {
        name: "description",
        content:
          "Project workspace — readiness, claim status, event timeline, and workflow actions across designer, sales, and admin roles.",
      },
      { property: "og:title", content: `Project ${params.id} · Artemis` },
      {
        property: "og:description",
        content:
          "Project workspace with event timeline and role-aware workflow actions.",
      },
    ],
  }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const project = useArtemis(select.project(id));
  const events = useArtemis(select.events(id));
  const proposal = useArtemis(select.proposal(id));
  const role = useArtemis(select.role);
  const currentDesigner = useArtemis(select.currentDesigner);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  if (!project) {
    return (
      <AppShell title="Not found">
        <div className="animate-reveal space-y-4">
          <h1 className="font-display text-3xl">Project not found</h1>
          <Link to="/" className="text-accent underline">
            Return to console
          </Link>
        </div>
      </AppShell>
    );
  }

  const actor =
    role === "designer"
      ? currentDesigner.name
      : role === "homeowner"
        ? project.customerName
        : role === "sales"
          ? "Sales"
          : "Admin";

  const canClaim = role === "designer" && project.status === "waiting_for_designer";
  const canComplete =
    role === "designer" &&
    project.status === "in_progress" &&
    project.claimedBy === currentDesigner.name;
  const canPropose = role === "sales" && project.status === "design_complete";
  const canAccept = role === "sales" && project.status === "proposal_sent";
  const canRequestInfo =
    (role === "designer" || role === "admin") &&
    project.status === "waiting_for_designer";

  const doClaim = () => {
    const res = artemis.claimProject(project.id, currentDesigner.id);
    if (!res.ok) window.alert(res.reason);
  };

  return (
    <AppShell title="Project">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        <div className="animate-reveal space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              <span>{project.number}</span>
              <span>·</span>
              <span className="text-accent">{STATUS_LABELS[project.status]}</span>
              {project.claimedBy ? (
                <>
                  <span>·</span>
                  <span>Assigned to {project.claimedBy}</span>
                </>
              ) : null}
            </div>
            <h1 className="font-display text-3xl tracking-tight">{project.title}</h1>
            <p className="text-sm text-muted-foreground">{project.address}</p>
          </div>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
            {[
              { l: "Customer", v: project.customerName },
              { l: "Type", v: project.projectType },
              { l: "Complexity", v: project.complexity },
              { l: "Deadline", v: project.dueDate },
              { l: "Files", v: String(project.filesCount) },
              { l: "Priority", v: project.priority },
              {
                l: "Readiness",
                v: `${project.readinessScore}/100`,
              },
              {
                l: "Proposal",
                v: proposal ? `$${proposal.amount.toLocaleString()}` : "—",
              },
            ].map((c) => (
              <div key={c.l} className="bg-surface p-4">
                <div className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
                  {c.l}
                </div>
                <div className="mt-1 text-sm text-foreground">{c.v}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
            <div className="mb-4 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
              Workflow actions · {role}
            </div>
            <div className="flex flex-wrap gap-3">
              {canClaim && (
                <button
                  onClick={doClaim}
                  className="rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground"
                >
                  Claim as {currentDesigner.name}
                </button>
              )}
              {canComplete && (
                <button
                  onClick={() => artemis.completeDesign(project.id, actor)}
                  className="rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
                >
                  Mark design complete
                </button>
              )}
              {canPropose && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-32 rounded-sm border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                  <button
                    onClick={() => {
                      const a = parseInt(amount, 10);
                      if (!a || a <= 0) return window.alert("Enter a valid amount.");
                      artemis.sendProposal(project.id, a, actor);
                      setAmount("");
                    }}
                    className="rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-accent hover:text-accent-foreground"
                  >
                    Send proposal
                  </button>
                </div>
              )}
              {canAccept && (
                <button
                  onClick={() => artemis.acceptProposal(project.id, actor)}
                  className="rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
                >
                  Mark accepted
                </button>
              )}
              {canRequestInfo && (
                <button
                  onClick={() => {
                    const n = window.prompt("What info is needed from the homeowner?");
                    if (n) artemis.requestMoreInfo(project.id, n, actor);
                  }}
                  className="rounded-sm border border-border bg-transparent px-4 py-2 text-sm text-foreground hover:bg-surface-raised"
                >
                  Request more info
                </button>
              )}
              {!canClaim && !canComplete && !canPropose && !canAccept && !canRequestInfo && (
                <span className="text-[12px] text-muted-foreground">
                  No actions available for this role at this stage.
                </span>
              )}
            </div>

            <div className="mt-6 flex gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add an internal note…"
                className="flex-1 rounded-sm border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                maxLength={500}
              />
              <button
                onClick={() => {
                  if (!note.trim()) return;
                  artemis.addNote(project.id, note.trim(), actor);
                  setNote("");
                }}
                className="rounded-sm border border-border bg-surface px-4 py-2 text-sm text-foreground hover:bg-surface-raised"
              >
                Log note
              </button>
            </div>
          </div>

          <div>
            <Link
              to="/"
              className="font-instrument text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                // Keep native link too, but demo route
                void e;
                void navigate;
              }}
            >
              ← Back to console
            </Link>
          </div>
        </div>

        <aside className="animate-reveal h-fit space-y-4 rounded-lg bg-surface p-6 ring-1 ring-white/5 architectural-shadow">
          <h3 className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">
            Event Timeline
          </h3>
          <Timeline events={events} />
        </aside>
      </div>
    </AppShell>
  );
}
