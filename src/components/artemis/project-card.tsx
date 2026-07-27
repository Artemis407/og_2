import { Link, useNavigate } from "@tanstack/react-router";
import type { Project } from "@/lib/artemis-data";
import { STATUS_LABELS } from "@/lib/artemis-data";
import { artemis, select, useArtemis } from "@/lib/artemis-store";

interface ProjectCardProps {
  project: Project;
  delayMs?: number;
}

const scoreTone = (score: number) => {
  if (score >= 85) return "text-accent";
  if (score >= 70) return "text-foreground";
  return "text-status-critical";
};

export function ProjectCard({ project, delayMs = 0 }: ProjectCardProps) {
  const navigate = useNavigate();
  const role = useArtemis(select.role);
  const currentDesigner = useArtemis(select.currentDesigner);
  const isReady = project.readinessScore >= 85;
  const isClaimable =
    project.status === "waiting_for_designer" && role === "designer";

  const handleClaim = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const res = artemis.claimProject(project.id, currentDesigner.id);
    if (!res.ok) {
      window.alert(res.reason);
      return;
    }
    navigate({ to: "/projects/$id", params: { id: project.id } });
  };

  return (
    <Link
      to="/projects/$id"
      params={{ id: project.id }}
      className="animate-reveal group flex items-center gap-8 rounded-lg bg-surface p-5 ring-1 ring-white/5 transition-all duration-300 hover:bg-surface-raised architectural-shadow"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-3">
          <span
            className={`font-instrument rounded px-1.5 py-0.5 text-[11px] tracking-tighter ${
              isReady
                ? "bg-accent/10 text-accent"
                : "bg-white/5 text-muted-foreground"
            }`}
          >
            {isReady ? "READY" : "QUEUED"}
          </span>
          <h3 className="truncate text-base font-medium">{project.title}</h3>
        </div>
        <p className="text-[12px] text-muted-foreground">
          <span className="font-instrument text-[10px] uppercase tracking-wider">
            {project.number}
          </span>
          <span className="mx-2">·</span>
          Customer: {project.customerName}
          <span className="mx-2">·</span>
          <span className="italic text-foreground/70">{project.projectType}</span>
        </p>
        <div className="flex gap-4 pt-2 text-[10px] uppercase tracking-tighter text-muted-foreground">
          <span>{project.filesCount} files</span>
          <span>·</span>
          <span>{project.complexity}</span>
          <span>·</span>
          <span>{STATUS_LABELS[project.status]}</span>
          {project.claimedBy ? (
            <>
              <span>·</span>
              <span>{project.claimedBy}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-12">
        <div className="flex flex-col items-center">
          <span className="text-[10px] uppercase tracking-tighter text-muted-foreground">
            Score
          </span>
          <span className={`font-instrument text-lg ${scoreTone(project.readinessScore)}`}>
            {project.readinessScore}
            <span className="text-xs text-muted-foreground/30">/100</span>
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-tighter text-muted-foreground">
            Deadline
          </span>
          <span className="text-[12px] font-medium">{project.dueDate}</span>
        </div>
        {isClaimable ? (
          <button
            onClick={handleClaim}
            className="cursor-pointer rounded-sm bg-foreground px-5 py-2.5 font-semibold text-background transition-all hover:bg-accent hover:text-accent-foreground"
          >
            Claim Project
          </button>
        ) : (
          <span className="rounded-sm border border-white/10 bg-white/5 px-5 py-2.5 font-medium text-foreground/70">
            View
          </span>
        )}
      </div>
    </Link>
  );
}
