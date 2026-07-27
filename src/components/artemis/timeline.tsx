import type { ProjectEvent } from "@/lib/artemis-store";

const dotTone: Record<ProjectEvent["type"], string> = {
  created: "bg-muted-foreground/50",
  readiness_scored: "bg-muted-foreground/50",
  info_requested: "bg-status-critical",
  claimed: "bg-accent",
  unclaimed: "bg-muted-foreground/50",
  note_added: "bg-muted-foreground/50",
  completed: "bg-accent",
  proposal_sent: "bg-accent",
  proposal_accepted: "bg-accent",
  closed: "bg-accent",
};

const labels: Record<ProjectEvent["type"], string> = {
  created: "Created",
  readiness_scored: "Scored",
  info_requested: "Info requested",
  claimed: "Claimed",
  unclaimed: "Released",
  note_added: "Note",
  completed: "Completed",
  proposal_sent: "Proposal sent",
  proposal_accepted: "Accepted",
  closed: "Closed",
};

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function Timeline({ events }: { events: ProjectEvent[] }) {
  if (!events.length) {
    return (
      <p className="text-[12px] text-muted-foreground">No activity recorded yet.</p>
    );
  }
  return (
    <div className="ml-1 space-y-4 border-l-2 border-border pl-4">
      {events.map((e) => (
        <div key={e.id} className="relative">
          <div
            className={`absolute -left-[21px] top-1.5 size-2 rounded-full ${dotTone[e.type]}`}
          />
          <div className="flex items-baseline gap-2">
            <span className="font-instrument text-[10px] uppercase tracking-widest text-accent">
              {labels[e.type]}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {formatRelative(e.at)}
            </span>
          </div>
          <p className="text-[12px] leading-normal text-foreground/90">{e.message}</p>
          <p className="text-[10px] text-muted-foreground">{e.actor}</p>
        </div>
      ))}
    </div>
  );
}
