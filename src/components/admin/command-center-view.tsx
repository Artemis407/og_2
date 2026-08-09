import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ChartNoAxesColumn,
  CircleCheck,
  PhoneCall,
  TrendingUp,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { AgentStatusGrid } from "@/components/admin/agent-status-grid";
import type {
  ActivityEvent,
  CallOutcome,
  CallVolumePoint,
  CallVolumeStat,
  Kpi,
  OperationsSnapshot,
  PerformanceStat,
} from "@/services/operations/types";

const KPI_ACCENT: Record<Kpi["accent"], string> = {
  violet: "var(--cc-violet)",
  cyan: "var(--cc-cyan)",
  blue: "var(--cc-blue)",
  green: "var(--cc-green)",
  amber: "var(--cc-amber)",
  pink: "var(--cc-pink)",
};

function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {kpis.map((kpi) => (
        <div
          key={kpi.id}
          className="cc-panel relative overflow-hidden p-3.5"
          style={{ borderColor: `color-mix(in oklab, ${KPI_ACCENT[kpi.accent]} 22%, transparent)` }}
        >
          <span
            className="absolute inset-x-0 top-0 h-[2px]"
            style={{ background: KPI_ACCENT[kpi.accent] }}
          />
          <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-cc-text">
            {kpi.value}
          </p>
          <p className="mt-1.5 text-[11.5px] text-cc-muted">{kpi.label}</p>
          <p
            className="mt-1 text-[11px]"
            style={{ color: kpi.positive ? "var(--cc-green)" : "var(--cc-muted)" }}
          >
            {kpi.delta}
          </p>
        </div>
      ))}
    </div>
  );
}

const ACTIVITY_COLOR: Record<ActivityEvent["accent"], string> = {
  green: "var(--cc-green)",
  amber: "var(--cc-amber)",
  cyan: "var(--cc-cyan)",
  violet: "var(--cc-violet)",
  blue: "var(--cc-blue)",
};

function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  return (
    <section className="cc-panel p-4">
      <header className="mb-3 flex items-center gap-2">
        <Activity className="size-4 text-cc-cyan" />
        <h3 className="text-[13.5px] font-semibold text-cc-text">Live Activity Feed</h3>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-cc-muted">
          <span className="size-1.5 animate-pulse rounded-full bg-cc-green" /> live
        </span>
      </header>
      <ul className="space-y-2.5">
        {events.map((event) => (
          <li key={event.id} className="flex gap-2.5">
            <span
              className="mt-1.5 size-1.5 shrink-0 rounded-full"
              style={{ background: ACTIVITY_COLOR[event.accent] }}
            />
            <div className="min-w-0">
              <p className="text-[12.5px] leading-snug text-cc-text">
                <span className="font-medium">Agent {event.agent}</span> {event.action}{" "}
                <span style={{ color: ACTIVITY_COLOR[event.accent] }}>{event.highlight}</span>
              </p>
              <p className="text-[11px] text-cc-muted">{event.ago}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OutcomesDonut({ outcomes }: { outcomes: CallOutcome[] }) {
  const total = outcomes.reduce((sum, o) => sum + o.count, 0);
  let offset = 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="cc-panel p-4">
      <header className="mb-3 flex items-center gap-2">
        <CircleCheck className="size-4 text-cc-green" />
        <h3 className="text-[13.5px] font-semibold text-cc-text">Call Outcomes</h3>
      </header>

      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <svg viewBox="0 0 130 130" className="size-[126px] -rotate-90">
            {outcomes.map((o) => {
              const length = (o.count / total) * circumference;
              const dash = `${length} ${circumference - length}`;
              const el = (
                <circle
                  key={o.id}
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke={o.color}
                  strokeWidth="15"
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <p className="text-[19px] font-semibold leading-none text-cc-text">{total}</p>
              <p className="text-[10px] uppercase tracking-[0.12em] text-cc-muted">calls</p>
            </div>
          </div>
        </div>

        <ul className="min-w-0 flex-1 space-y-1.5">
          {outcomes.map((o) => (
            <li key={o.id} className="flex items-center gap-2 text-[12px]">
              <span className="size-2 shrink-0 rounded-sm" style={{ background: o.color }} />
              <span className="truncate text-cc-muted">{o.label}</span>
              <span className="ml-auto shrink-0 text-cc-text">{o.count}</span>
              <span className="w-8 shrink-0 text-right text-cc-muted">{o.percent}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PerformanceSummary({ stats }: { stats: PerformanceStat[] }) {
  return (
    <section className="cc-panel p-4">
      <header className="mb-3 flex items-center gap-2">
        <TrendingUp className="size-4 text-cc-violet" />
        <h3 className="text-[13.5px] font-semibold text-cc-text">Performance Summary</h3>
      </header>
      <ul className="space-y-2">
        {stats.map((stat) => (
          <li
            key={stat.id}
            className="flex items-center justify-between gap-3 border-b border-cc-border-soft pb-2 text-[12.5px] last:border-0 last:pb-0"
          >
            <span className="text-cc-muted">{stat.label}</span>
            <span className="font-medium text-cc-text">{stat.value}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const VOLUME_ACCENT: Record<CallVolumeStat["accent"], string> = {
  cyan: "var(--cc-cyan)",
  green: "var(--cc-green)",
  red: "#ef4444",
  violet: "var(--cc-violet)",
};

function CallVolumePanel({
  points,
  stats,
}: {
  points: CallVolumePoint[];
  stats: CallVolumeStat[];
}) {
  const max = Math.max(...points.map((p) => p.value)) * 1.15;
  const width = 720;
  const height = 150;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - (p.value / max) * height;
    return `${x},${y}`;
  });

  const line = `M ${coords.join(" L ")}`;
  const area = `${line} L ${width},${height} L 0,${height} Z`;

  return (
    <section className="cc-panel p-4">
      <header className="mb-3 flex flex-wrap items-center gap-3">
        <ChartNoAxesColumn className="size-4 text-cc-violet" />
        <h3 className="text-[13.5px] font-semibold text-cc-text">Real-Time Call Volume</h3>
        <div className="ml-auto flex flex-wrap gap-x-5 gap-y-1">
          {stats.map((stat) => (
            <span key={stat.id} className="text-[11.5px] text-cc-muted">
              {stat.label}{" "}
              <span className="font-medium" style={{ color: VOLUME_ACCENT[stat.accent] }}>
                {stat.value}
              </span>
            </span>
          ))}
        </div>
      </header>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-[150px] w-full"
        aria-label="Call volume over the day"
      >
        <defs>
          <linearGradient id="cc-vol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--cc-violet)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--cc-violet)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={width}
            y1={height * f}
            y2={height * f}
            stroke="var(--cc-border-soft)"
            strokeWidth="1"
          />
        ))}
        <path d={area} fill="url(#cc-vol)" />
        <path d={line} fill="none" stroke="var(--cc-violet)" strokeWidth="2" />
      </svg>

      <div className="mt-1.5 flex justify-between text-[10.5px] text-cc-muted">
        {points.map((p) => (
          <span key={p.label}>{p.label}</span>
        ))}
      </div>
    </section>
  );
}

export function CommandCenterView({ snapshot }: { snapshot: OperationsSnapshot }) {
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const update = () =>
      setClock(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  const talking = useMemo(
    () => snapshot.agents.filter((a) => a.status === "talking").length,
    [snapshot.agents],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-cc-violet/30 bg-cc-violet/12 px-3 py-1.5 text-[11.5px] text-cc-text">
          <PhoneCall className="size-3.5 text-cc-violet" /> {talking} agents on live calls
        </span>
        <span className={cn("text-[11.5px] text-cc-muted", !clock && "opacity-0")}>
          Local time {clock || "--:--:--"}
        </span>
      </div>

      <KpiStrip kpis={snapshot.kpis} />

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <AgentStatusGrid agents={snapshot.agents} />
        <div className="space-y-4">
          <ActivityFeed events={snapshot.activity} />
          <OutcomesDonut outcomes={snapshot.outcomes} />
          <PerformanceSummary stats={snapshot.performance} />
        </div>
      </div>

      <CallVolumePanel points={snapshot.callVolume} stats={snapshot.callVolumeStats} />
    </div>
  );
}
