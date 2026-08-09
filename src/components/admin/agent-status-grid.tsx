import { useEffect, useMemo, useState } from "react";
import { Bot, PhoneCall, Sparkles, TrendingUp, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  AGENT_STATUS_META,
  formatDuration,
  type AgentLiveState,
  type AgentStatusKey,
} from "@/services/operations/types";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const LIVE: AgentStatusKey[] = ["talking", "listening", "wrapup", "connecting"];

function Waveform({ values, color, active }: { values: number[]; color: string; active: boolean }) {
  return (
    <div className="flex h-4 min-w-0 flex-1 items-end gap-[2px] overflow-hidden" aria-hidden="true">
      {values.slice(0, 9).map((v, i) => (
        <span
          key={i}
          className={cn("w-[2px] rounded-full", active && "cc-wave-bar")}
          style={{
            height: `${Math.max(12, v * 100)}%`,
            background: color,
            opacity: active ? 0.9 : 0.35,
            animationDelay: `${i * 70}ms`,
          }}
        />
      ))}
    </div>
  );
}

function AgentTile({
  agent,
  seconds,
  onSelect,
}: {
  agent: AgentLiveState;
  seconds: number;
  onSelect: () => void;
}) {
  const meta = AGENT_STATUS_META[agent.status];
  const live = LIVE.includes(agent.status);

  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`agent-tile-${agent.number}`}
      className="group relative flex h-full flex-col gap-1.5 rounded-[11px] border p-2.5 text-left transition-all hover:-translate-y-px"
      style={{
        borderColor: `color-mix(in oklab, ${meta.color} 30%, transparent)`,
        background: `color-mix(in oklab, ${meta.color} 7%, var(--cc-panel))`,
      }}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={cn("size-1.5 shrink-0 rounded-full", live && "animate-pulse")}
          style={{ background: meta.color }}
        />
        <span className="shrink-0 font-mono text-[10px] text-cc-muted">{agent.number}</span>
        <span className="truncate text-[11.5px] font-semibold text-cc-text">{agent.name}</span>
      </div>

      <span className="truncate text-[9.5px] uppercase tracking-[0.08em]" style={{ color: meta.color }}>
        {meta.label}
      </span>

      <span className="truncate text-[10.5px] text-cc-muted">
        {agent.current_contact_name ?? "Awaiting next contact"}
      </span>

      <div className="mt-auto flex items-center gap-1.5">
        <Waveform values={agent.waveform_activity} color={meta.color} active={live} />
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-cc-muted">
          {formatDuration(seconds)}
        </span>
      </div>
    </button>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-cc-border-soft py-2 last:border-0">
      <span className="text-[11.5px] text-cc-muted">{label}</span>
      <span className="text-right text-[12.5px] text-cc-text">{value}</span>
    </div>
  );
}

function AgentDetail({
  agent,
  seconds,
  onClose,
}: {
  agent: AgentLiveState | null;
  seconds: number;
  onClose: () => void;
}) {
  const meta = agent ? AGENT_STATUS_META[agent.status] : null;

  return (
    <Sheet open={!!agent} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="cc-root w-full overflow-y-auto border-cc-border-soft bg-cc-bg text-cc-text sm:max-w-md">
        {agent && meta ? (
          <>
            <SheetHeader className="pr-8">
              <SheetTitle className="flex items-center gap-2 text-cc-text">
                <Bot className="size-4 text-cc-violet" /> Agent {agent.number} · {agent.name}
              </SheetTitle>
              <SheetDescription className="text-cc-muted">
                <span style={{ color: meta.color }}>{meta.label}</span> · {agent.team} team ·{" "}
                {agent.campaign_name}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 px-4 pb-8">
              <div className="cc-inset p-3">
                <Waveform values={agent.waveform_activity} color={meta.color} active />
                <p className="mt-2 font-mono text-[18px] text-cc-text">{formatDuration(seconds)}</p>
                <p className="text-[11.5px] text-cc-muted">Current call duration</p>
              </div>

              <div>
                <p className="cc-label mb-1">Contact</p>
                <DetailRow label="Name" value={agent.current_contact_name ?? "—"} />
                <DetailRow label="Phone" value={agent.phone ?? "—"} />
                <DetailRow label="Campaign" value={agent.campaign_name ?? "—"} />
                <DetailRow label="Dial attempt" value={agent.dial_attempt ? String(agent.dial_attempt) : "—"} />
              </div>

              <div>
                <p className="cc-label mb-1">AI analysis</p>
                <DetailRow label="Sentiment" value={agent.sentiment ?? "—"} />
                <DetailRow
                  label="Confidence"
                  value={agent.confidence ? `${Math.round(agent.confidence * 100)}%` : "—"}
                />
                <DetailRow label="Detected intent" value={agent.intent ?? "—"} />
                <DetailRow label="Objection" value={agent.objection ?? "None detected"} />
                <DetailRow label="Recommended next action" value={agent.next_action ?? "—"} />
                <DetailRow label="Model / voice" value={`${agent.ai_model} · ${agent.voice}`} />
                {agent.failure_reason ? (
                  <DetailRow label="Failure reason" value={agent.failure_reason} />
                ) : null}
              </div>

              <div>
                <p className="cc-label mb-2">Live transcript</p>
                <div className="space-y-2">
                  {agent.transcript_preview.map((line, i) => (
                    <div
                      key={i}
                      className={cn(
                        "rounded-[10px] border px-3 py-2 text-[12px] leading-relaxed",
                        line.speaker === "agent"
                          ? "border-cc-violet/25 bg-cc-violet/8 text-cc-text"
                          : "border-cc-border-soft bg-cc-panel-2 text-cc-muted",
                      )}
                    >
                      <span className="mb-0.5 block text-[10px] uppercase tracking-[0.12em] text-cc-muted">
                        {line.speaker === "agent" ? agent.name : agent.current_contact_name ?? "Contact"}
                      </span>
                      {line.text}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="cc-label mb-1">Performance</p>
                <DetailRow label="Appointments set today" value={String(agent.appointments_set)} />
                <DetailRow label="Conversion rate" value={`${agent.conversion_rate}%`} />
                <DetailRow label="Last disposition" value={agent.disposition ?? "—"} />
              </div>

              <div>
                <p className="cc-label mb-2">Recent calls</p>
                <div className="space-y-1.5">
                  {agent.recent_calls.map((call, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-3 py-2 text-[12px]"
                    >
                      <span className="truncate text-cc-text">{call.contact}</span>
                      <span className="shrink-0 text-cc-muted">{call.outcome}</span>
                      <span className="shrink-0 font-mono text-cc-muted">{call.duration}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const FILTERS: { id: "all" | AgentStatusKey; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talking", label: "Talking" },
  { id: "listening", label: "Listening" },
  { id: "ready", label: "Ready" },
  { id: "wrapup", label: "Wrap-up" },
  { id: "dialing", label: "Dialing" },
  { id: "escalated", label: "Escalated" },
];

export function AgentStatusGrid({ agents }: { agents: AgentLiveState[] }) {
  const [filter, setFilter] = useState<"all" | AgentStatusKey>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  // Live call timers — the board must feel like it is moving.
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const visible = useMemo(
    () => (filter === "all" ? agents : agents.filter((a) => a.status === filter)),
    [agents, filter],
  );

  const counts = useMemo(() => {
    const map = new Map<AgentStatusKey, number>();
    for (const a of agents) map.set(a.status, (map.get(a.status) ?? 0) + 1);
    return map;
  }, [agents]);

  const seconds = (agent: AgentLiveState) =>
    agent.duration_seconds === 0 ? 0 : agent.duration_seconds + tick;

  const selectedAgent = agents.find((a) => a.id === selected) ?? null;

  return (
    <section className="cc-panel p-4">
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[14px] font-semibold text-cc-text">
            <Sparkles className="size-4 text-cc-violet" /> AI Agent Status
          </h2>
          <p className="text-[11.5px] text-cc-muted">
            {agents.length} agents · {counts.get("talking") ?? 0} talking ·{" "}
            {counts.get("ready") ?? 0} ready · live updates every second
          </p>
        </div>

        <div className="ml-auto flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                filter === f.id
                  ? "border-cc-violet/40 bg-cc-violet/16 text-cc-text"
                  : "border-cc-border-soft text-cc-muted hover:text-cc-text",
              )}
            >
              {f.label}
              {f.id !== "all" ? ` ${counts.get(f.id) ?? 0}` : ""}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-10">
        {visible.map((agent) => (
          <AgentTile
            key={agent.id}
            agent={agent}
            seconds={seconds(agent)}
            onSelect={() => setSelected(agent.id)}
          />
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-cc-muted">No agents in this state.</p>
      ) : null}

      <AgentDetail
        agent={selectedAgent}
        seconds={selectedAgent ? seconds(selectedAgent) : 0}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}

export { PhoneCall, TrendingUp, X };
