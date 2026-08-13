import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Calendar,
  CalendarPlus,
  ChartNoAxesColumn,
  Check,
  CircleDollarSign,
  Database,
  FileText,
  Headset,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Star,
  Target,
  TrendingUp,
  TriangleAlert,
  UserPlus,
  Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useCommand } from "@/lib/command/store";
import {
  CLONE_TRAITS,
  formatCurrency,
  formatMetric,
  sparklinePath,
  type Metric,
} from "@/lib/command/data";
import { ensureMapsKey, geocodeAddress, type SelectedProperty } from "@/lib/dialer/google-maps";
import { defaultZoomForLocation } from "@/lib/dialer/map-location";
import { PropertyMap } from "@/components/dialer/property-map";
import { StreetViewPanel } from "@/components/dialer/street-view-panel";
import { AddressAutocomplete } from "@/components/dialer/address-autocomplete";

const COMMAND_CENTER_DEFAULT_LOCATION: SelectedProperty = Object.freeze({
  placeId: null,
  formattedAddress: "United States",
  lat: 39.8283,
  lng: -98.5795,
  city: "",
  state: "",
  zip: "",
});
const COMMAND_CENTER_DEFAULT_ZOOM = 4;

const ACCENT_VAR: Record<string, string> = {
  violet: "var(--cc-violet)",
  blue: "var(--cc-blue)",
  cyan: "var(--cc-cyan)",
  teal: "var(--cc-teal)",
  green: "var(--cc-green)",
  amber: "var(--cc-amber)",
  pink: "var(--cc-pink)",
  indigo: "var(--cc-indigo)",
};

export function PanelTitle({
  children,
  icon,
  action,
  onAction,
  accent = "violet",
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  action?: string;
  onAction?: () => void;
  accent?: keyof typeof ACCENT_VAR;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {icon ? <span style={{ color: ACCENT_VAR[accent] }}>{icon}</span> : null}
        <span className="cc-label" style={{ color: ACCENT_VAR[accent] }}>
          {children}
        </span>
      </div>
      {action ? (
        <button
          type="button"
          onClick={onAction}
          className="text-[12px] font-medium text-cc-blue transition-opacity hover:opacity-80 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
        >
          {action}
        </button>
      ) : null}
    </div>
  );
}

/* ── Current Focus ─────────────────────────────────────────────────────── */

export function CurrentFocusPanel() {
  const { metrics, progress, runAction } = useCommand();
  const byId = (id: string) => metrics.find((m) => m.id === id);

  const stats = [
    { label: "Conversations", value: formatMetric(byId("conversations")?.value ?? 0, "number") },
    { label: "Appointments", value: formatMetric(byId("appointments")?.value ?? 0, "number") },
    { label: "Revenue Today", value: formatMetric(byId("revenue")?.value ?? 0, "currency") },
    { label: "Top Performer Match", value: "87%" },
  ];

  return (
    <section className="cc-panel relative overflow-hidden p-6">
      <PanelTitle accent="violet">Current Focus</PanelTitle>

      <div className="mt-4 flex items-start gap-6">
        <div className="min-w-0 flex-1">
          <h2 className="text-[28px] font-semibold leading-tight text-cc-text">
            Close More Deals. Scale Faster.
          </h2>
          <p className="mt-3 max-w-[440px] text-[13.5px] leading-relaxed text-cc-muted">
            Generate high-quality conversations, book more appointments, and close high-ticket deals
            with AI working 24/7.
          </p>

          <div className="mt-6 max-w-[440px]">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-cc-muted">Today&apos;s Progress</span>
              <span className="text-cc-text">{progress}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${progress}%`,
                  background:
                    "linear-gradient(90deg, var(--cc-violet), var(--cc-indigo), var(--cc-cyan))",
                }}
              />
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-4 gap-4 border-t border-cc-border-soft pt-5">
            {stats.map((s) => (
              <div key={s.label} className="border-r border-cc-border-soft pr-4 last:border-r-0">
                <dd className="text-[22px] font-semibold tabular-nums text-cc-text">{s.value}</dd>
                <dt className="mt-1 text-[11.5px] text-cc-muted">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        <button
          type="button"
          onClick={() => runAction("Artemis core engaged", "AI orchestration running across all agents.")}
          aria-label="Artemis AI core"
          className="relative grid size-[150px] shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
        >
          <span
            className="cc-animate-orb absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 10%, var(--cc-violet) 45%, var(--cc-cyan) 70%, transparent 92%)",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px))",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 7px), #000 calc(100% - 6px))",
            }}
          />
          <span className="absolute inset-3 rounded-full bg-cc-violet/10 blur-xl" />
          <svg viewBox="0 0 40 40" className="relative size-14" aria-hidden="true">
            <path
              d="M20 8 L31 32 L20 25.5 L9 32 Z"
              fill="none"
              stroke="var(--cc-text)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M20 16 L20 25.5" stroke="var(--cc-text)" strokeWidth="1.4" />
          </svg>
        </button>
      </div>
    </section>
  );
}

/* ── AI Recommendations ────────────────────────────────────────────────── */

const REC_ICONS = { target: Target, trend: TrendingUp, calendar: Calendar };

export function RecommendationsPanel() {
  const { recommendations, runAction } = useCommand();
  return (
    <section className="cc-panel flex flex-col p-5">
      <PanelTitle accent="cyan">AI Recommendations</PanelTitle>
      <div className="mt-4 flex-1 space-y-2.5">
        {recommendations.map((r) => {
          const Icon = REC_ICONS[r.icon];
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => runAction(r.action, r.body)}
              className="cc-inset flex w-full items-start gap-3 p-3 text-left transition-colors hover:border-cc-violet/40 hover:bg-white/[0.04] outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-[9px]"
                style={{
                  color: ACCENT_VAR[r.accent],
                  background: `color-mix(in oklab, ${ACCENT_VAR[r.accent]} 16%, transparent)`,
                }}
              >
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-cc-text">{r.title}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-cc-muted">{r.body}</span>
              </span>
              <span className="shrink-0 text-[11.5px] text-cc-muted">{r.ago}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => runAction("All recommendations", "Opening the full AI recommendation feed.")}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-[10px] border border-cc-border bg-cc-panel-2 py-2.5 text-[12.5px] font-medium text-cc-text transition-colors hover:border-cc-violet/40 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
      >
        View All Recommendations <ArrowRight className="size-4 text-cc-violet" />
      </button>
    </section>
  );
}

/* ── Today's Schedule ──────────────────────────────────────────────────── */

export function SchedulePanel() {
  const { schedule, runAction } = useCommand();
  return (
    <section className="cc-panel p-5">
      <PanelTitle
        accent="cyan"
        icon={<Calendar className="size-4" />}
        action="View Calendar"
        onAction={() => runAction("Calendar opened", "Today, tomorrow and week view.")}
      >
        Today&apos;s Schedule
      </PanelTitle>

      <ul className="mt-4 space-y-2.5">
        {schedule.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => runAction(s.title, `${s.time} · ${s.meta}`)}
              className="flex w-full items-center gap-3 rounded-[10px] px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.04] outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
            >
              <span className="w-[62px] shrink-0 text-[11.5px] tabular-nums text-cc-muted">
                {s.time}
              </span>
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ background: ACCENT_VAR[s.dot], boxShadow: `0 0 8px ${ACCENT_VAR[s.dot]}` }}
              />
              <span className="min-w-0 flex-1 truncate text-[13px] text-cc-text">{s.title}</span>
              <span className="shrink-0 text-[11.5px] text-cc-muted">{s.meta}</span>
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => runAction("Full calendar", "All scheduled Artemis activity.")}
        className="mt-4 w-full rounded-[10px] border border-cc-violet/35 bg-cc-violet/10 py-2.5 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/20 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
      >
        Open Full Calendar
      </button>
    </section>
  );
}

/* ── KPI metrics ───────────────────────────────────────────────────────── */

function MetricCard({ metric }: { metric: Metric }) {
  const { runAction } = useCommand();
  const color = ACCENT_VAR[metric.accent];
  return (
    <button
      type="button"
      onClick={() => runAction(metric.label, `Live value ${formatMetric(metric.value, metric.format)}`)}
      className="cc-panel group relative overflow-hidden p-4 text-left transition-transform duration-200 hover:-translate-y-0.5"
      style={{ borderColor: `color-mix(in oklab, ${color} 30%, transparent)` }}
    >
      <div className="cc-label" style={{ color }}>
        {metric.label}
      </div>
      <div className="mt-2 text-[26px] font-semibold tabular-nums leading-none text-cc-text">
        {formatMetric(metric.value, metric.format)}
      </div>
      <div className="mt-1.5 text-[11.5px]" style={{ color: ACCENT_VAR.green }}>
        +{metric.delta}% <span className="text-cc-muted">vs yesterday</span>
      </div>
      <svg viewBox="0 0 120 34" className="mt-3 h-[34px] w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`cc-fill-${metric.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={`${sparklinePath(metric.series)} L120,34 L0,34 Z`}
          fill={`url(#cc-fill-${metric.id})`}
        />
        <path d={sparklinePath(metric.series)} fill="none" stroke={color} strokeWidth="1.6" />
      </svg>
    </button>
  );
}

export function MetricStrip() {
  const { metrics } = useCommand();
  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      {metrics.map((m) => (
        <MetricCard key={m.id} metric={m} />
      ))}
    </section>
  );
}

/* ── AI Agents in Action ───────────────────────────────────────────────── */

const AGENT_ICONS = {
  headset: Headset,
  chat: MessageSquare,
  mail: Mail,
  calendar: Calendar,
  star: Star,
  database: Database,
  chart: ChartNoAxesColumn,
};

export function AgentsPanel() {
  const { agents, runAction } = useCommand();
  return (
    <section className="cc-panel p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="cc-label text-cc-violet">AI Agents in Action</div>
          <p className="mt-1 text-[12px] text-cc-muted">
            {agents.filter((a) => a.active).length} agents actively working for you
          </p>
        </div>
        <button
          type="button"
          onClick={() => runAction("All AI agents", "Configure, pause or clone any agent.")}
          className="rounded-[10px] border border-cc-border bg-cc-panel-2 px-3 py-2 text-[12px] font-medium text-cc-text transition-colors hover:border-cc-violet/40"
        >
          View All Agents
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {agents.map((a) => {
          const Icon = AGENT_ICONS[a.icon];
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => runAction(`${a.name} details`, `${a.primary} · ${a.secondary}`)}
              className="cc-inset p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-cc-violet/40 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-[10px] bg-cc-violet/14 text-cc-violet">
                  <Icon className="size-[18px]" />
                </span>
                <Zap className="size-3.5 text-cc-cyan" />
              </div>
              <div className="mt-2.5 text-[12.5px] font-medium leading-tight text-cc-text">
                {a.name}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-cc-green">
                <span className="cc-animate-dot size-1.5 rounded-full bg-cc-green" />
                {a.active ? "Active" : "Idle"}
              </div>
              <div className="mt-2 text-[11.5px] text-cc-muted">{a.primary}</div>
              <div className="text-[11.5px]" style={{ color: ACCENT_VAR[a.secondaryAccent] }}>
                {a.secondary}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ── Recent Activity ───────────────────────────────────────────────────── */

const TAG_STYLE: Record<string, string> = {
  Appointment: "var(--cc-violet)",
  Lead: "var(--cc-blue)",
  SMS: "var(--cc-cyan)",
  Review: "var(--cc-amber)",
  Pipeline: "var(--cc-pink)",
};

export function ActivityPanel() {
  const { activity, runAction } = useCommand();
  return (
    <section className="cc-panel flex flex-col p-5">
      <PanelTitle accent="violet">Recent Activity</PanelTitle>
      <ul className="mt-4 flex-1 space-y-2">
        {activity.slice(0, 5).map((a) => (
          <li
            key={a.id}
            className="flex items-center gap-2.5 rounded-[10px] px-1 py-1.5 transition-colors hover:bg-white/[0.03]"
          >
            <span className="w-[58px] shrink-0 text-[11px] tabular-nums text-cc-muted">{a.time}</span>
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-cc-text">{a.text}</span>
            <span
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium"
              style={{
                color: TAG_STYLE[a.tag],
                background: `color-mix(in oklab, ${TAG_STYLE[a.tag]} 15%, transparent)`,
              }}
            >
              {a.tag}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => runAction("Activity feed", "Complete workspace audit trail.")}
        className="mt-3 w-full rounded-[10px] border border-cc-border bg-cc-panel-2 py-2.5 text-[12.5px] font-medium text-cc-text transition-colors hover:border-cc-violet/40"
      >
        View All Activity
      </button>
    </section>
  );
}

/* ── Pipeline Overview ─────────────────────────────────────────────────── */

export function PipelinePanel() {
  const { pipeline, runAction } = useCommand();
  const total = pipeline.reduce((sum, s) => sum + s.value, 0);
  return (
    <section className="cc-panel flex flex-col p-5">
      <PanelTitle accent="cyan">Pipeline Overview</PanelTitle>
      <div className="mt-4 flex-1 space-y-2">
        {pipeline.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => runAction(s.name, `${s.count} deals · ${formatCurrency(s.value)}`)}
            className="flex w-full items-center gap-3 rounded-[10px] px-1 py-1 text-left transition-colors hover:bg-white/[0.03] outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
          >
            <span className="flex h-7 w-[34%] items-center">
              <span
                className="h-full rounded-[4px]"
                style={{
                  width: `${s.width}%`,
                  background: `linear-gradient(90deg, ${s.accent}, color-mix(in oklab, ${s.accent} 55%, transparent))`,
                  boxShadow: `0 0 14px color-mix(in oklab, ${s.accent} 40%, transparent)`,
                }}
              />
            </span>
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-cc-text">{s.name}</span>
            <span className="w-8 text-right text-[12.5px] tabular-nums text-cc-muted">{s.count}</span>
            <span className="w-[74px] text-right text-[12.5px] tabular-nums text-cc-text">
              {formatCurrency(s.value)}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-cc-border-soft pt-3">
        <span className="text-[12.5px] text-cc-muted">Total Pipeline Value</span>
        <span className="text-[13.5px] font-semibold tabular-nums text-cc-text">
          {formatCurrency(total)}
        </span>
      </div>
    </section>
  );
}

/* ── Top Performer Clone ───────────────────────────────────────────────── */

export function ClonePanel() {
  const { runAction } = useCommand();
  const score = 87;
  const circumference = 2 * Math.PI * 34;
  return (
    <section className="cc-panel flex flex-col p-5">
      <PanelTitle accent="violet">Top Performer Clone</PanelTitle>
      <div className="mt-4 flex flex-1 items-start gap-4">
        <div className="relative grid size-[92px] shrink-0 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="var(--cc-violet)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - score / 100)}
            />
          </svg>
          <div className="relative text-center">
            <div className="text-[19px] font-semibold leading-none text-cc-text">{score}%</div>
            <div className="mt-0.5 text-[10px] text-cc-muted">Match Score</div>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[12px] leading-relaxed text-cc-muted">
            Your AI has analyzed your top performer and created a digital clone that&apos;s booking 87%
            like them.
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {CLONE_TRAITS.map((t) => (
              <li key={t} className="flex items-center justify-between text-[12px] text-cc-text">
                <span className="flex items-center gap-2">
                  <BadgeCheck className="size-3.5 text-cc-green" /> {t}
                </span>
                <Check className="size-3.5 text-cc-green" />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={() => runAction("Clone details", "Playbooks, scripts and match breakdown.")}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-[10px] border border-cc-border bg-cc-panel-2 py-2.5 text-[12.5px] font-medium text-cc-text transition-colors hover:border-cc-violet/40"
      >
        View Clone Details <ArrowRight className="size-4 text-cc-violet" />
      </button>
    </section>
  );
}

/* ── AI Alerts ─────────────────────────────────────────────────────────── */

const SEVERITY = {
  high: { color: "var(--cc-pink)", Icon: TriangleAlert },
  warn: { color: "var(--cc-amber)", Icon: TriangleAlert },
  info: { color: "var(--cc-green)", Icon: Star },
};

export function AlertsPanel() {
  const { alerts, runAction } = useCommand();
  return (
    <section className="cc-panel p-5">
      <PanelTitle
        accent="violet"
        action="View All"
        onAction={() => runAction("All alerts", "Full AI alert history.")}
      >
        AI Alerts
      </PanelTitle>
      <ul className="mt-4 space-y-2.5">
        {alerts.map((a) => {
          const { color, Icon } = SEVERITY[a.severity];
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => runAction(a.title, a.body)}
                className="flex w-full items-start gap-3 rounded-[10px] px-1 py-1.5 text-left transition-colors hover:bg-white/[0.04] outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-[9px]"
                  style={{ color, background: `color-mix(in oklab, ${color} 15%, transparent)` }}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium text-cc-text">{a.title}</span>
                  <span className="block text-[11.5px] leading-snug text-cc-muted">{a.body}</span>
                </span>
                <span className="shrink-0 text-[11px] text-cc-muted">{a.ago}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Quick Actions ─────────────────────────────────────────────────────── */

export function QuickActionsPanel({ onSelect }: { onSelect: (id: string) => void }) {
  const { runAction } = useCommand();

  const actions = [
    { label: "Email", Icon: Mail, accent: "blue", run: () => onSelect("email") },
    { label: "Start Call", Icon: Phone, accent: "cyan", run: () => runAction("Call started", "Power dialer session initiated.") },
    { label: "Send SMS", Icon: MessageSquare, accent: "violet", run: () => runAction("SMS composer", "Message queued for send.") },
    { label: "Create Opportunity", Icon: CircleDollarSign, accent: "green", run: () => runAction("Opportunity created", "Added to New Leads stage.") },
    { label: "Add Contact", Icon: UserPlus, accent: "blue", run: () => runAction("Contact created", "Synced to CRM by the CRM Agent.") },
    { label: "Build Campaign", Icon: CalendarPlus, accent: "pink", run: () => onSelect("marketing") },
    { label: "AI Training", Icon: Bot, accent: "amber", run: () => runAction("AI training started", "Fine-tuning on your latest calls.") },
    { label: "Generate Proposal", Icon: FileText, accent: "teal", run: () => runAction("Proposal generated", "Draft ready for review.") },
    { label: "Run Automation", Icon: Zap, accent: "indigo", run: () => onSelect("automation") },
    { label: "Schedule Meeting", Icon: Calendar, accent: "cyan", run: () => onSelect("calendar") },
  ] as const;

  return (
    <section className="cc-panel p-5">
      <PanelTitle accent="violet" icon={<Zap className="size-4" />}>
        Quick Actions
      </PanelTitle>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={a.run}
            className="cc-inset flex flex-col items-center gap-2 px-2 py-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-cc-violet/40 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
          >
            <a.Icon className="size-[18px]" style={{ color: ACCENT_VAR[a.accent] }} />
            <span className="text-[11.5px] leading-tight text-cc-text">{a.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ── Property Intelligence (address-driven) ────────────────────────────── */

export function PropertyIntelligencePanel({
  address,
}: {
  address?: string;
}) {
  const { runAction } = useCommand();
  const [mode, setMode] = useState<"satellite" | "map" | "street">("satellite");
  const [key, setKey] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  const [location, setLocation] = useState(COMMAND_CENTER_DEFAULT_LOCATION);
  const [zoom, setZoom] = useState(COMMAND_CENTER_DEFAULT_ZOOM);
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    let live = true;
    ensureMapsKey()
      .then((runtimeKey) => live && setKey(runtimeKey))
      .catch(() => live && setKey(null))
      .finally(() => live && setResolved(true));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    setMapFailed(false);
    if (!address) {
      setLocation(COMMAND_CENTER_DEFAULT_LOCATION);
      setZoom(COMMAND_CENTER_DEFAULT_ZOOM);
      return;
    }
    let live = true;
    geocodeAddress(address)
      .then((result) => {
        if (live && result) {
          setLocation(result);
          setZoom(defaultZoomForLocation(result));
        }
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, [address]);

  return (
    <section className="cc-panel overflow-hidden p-5">
      <PanelTitle
        accent="teal"
        icon={<MapPin className="size-4" />}
        action="Permit History"
        onAction={() => runAction("Permit history", `Records pulled for ${location.formattedAddress}`)}
      >
        Property Intelligence
      </PanelTitle>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <AddressAutocomplete
          value={location.formattedAddress}
          onSelect={(next) => {
            setLocation(next);
            setZoom(defaultZoomForLocation(next));
            setMode("satellite");
            setMapFailed(false);
          }}
          className="min-w-[240px] flex-1"
        />
        <div className="flex shrink-0 gap-1.5">
          {(["satellite", "map", "street"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11.5px] capitalize transition-colors",
                mode === m
                  ? "bg-cc-violet/20 text-cc-text"
                  : "bg-cc-panel-2 text-cc-muted hover:text-cc-text",
              )}
            >
              {m === "street" ? "Street View" : m}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 h-[230px] overflow-hidden rounded-[12px] border border-cc-border-soft bg-cc-panel-2">
        {key && !mapFailed ? (
          mode === "street" ? (
            <StreetViewPanel
              lat={location.lat}
              lng={location.lng}
              label={location.formattedAddress}
              onBackToSatellite={() => setMode("satellite")}
            />
          ) : (
            <PropertyMap
              lat={location.lat}
              lng={location.lng}
              zoom={zoom}
              satellite={mode === "satellite"}
              label={location.formattedAddress}
              onZoomChange={setZoom}
              onError={() => setMapFailed(true)}
            />
          )
        ) : (
          <div className="grid size-full place-items-center px-6 text-center">
            <p className="text-[12.5px] text-cc-muted">
              {mapFailed
                ? "Google Maps could not render this property. Verify the approved Maps JavaScript API configuration."
                : resolved
                ? "Google Maps connection required to render parcel, satellite and Street View imagery."
                : "Retrieving property intelligence…"}
            </p>
          </div>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-4 gap-3">
        {[
          ["Parcel", "27-2231-0450"],
          ["Lot Size", "0.34 acres"],
          ["Year Built", "2014"],
          ["Est. Value", "$1.24M"],
        ].map(([label, value]) => (
          <div key={label} className="cc-inset px-3 py-2">
            <dt className="text-[10.5px] uppercase tracking-[0.1em] text-cc-muted">{label}</dt>
            <dd className="mt-0.5 text-[12.5px] text-cc-text">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ── Bottom status bar ─────────────────────────────────────────────────── */

export function CommandStatusBar({ onSelect }: { onSelect: (id: string) => void }) {
  const { credits, lastSync, runAction } = useCommand();
  const pct = Math.round((credits.used / credits.total) * 100);

  return (
    <footer className="flex h-[66px] shrink-0 items-center gap-8 border-t border-cc-border bg-cc-bg-2 px-6">
      <div className="flex items-center gap-2.5">
        <span className="cc-animate-dot size-2 rounded-full bg-cc-green" />
        <span>
          <span className="block text-[12px] font-medium text-cc-text">System Status</span>
          <span className="block text-[11.5px] text-cc-green">All Systems Operational</span>
        </span>
      </div>

      <div className="flex items-center gap-2.5 border-l border-cc-border pl-8">
        <Zap className="size-4 text-cc-violet" />
        <span className="min-w-[150px]">
          <span className="block text-[12px] font-medium text-cc-text">AI Credits</span>
          <span className="block text-[11.5px] tabular-nums text-cc-muted">
            {credits.used.toLocaleString()} / {credits.total.toLocaleString()} used
          </span>
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/8">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: "linear-gradient(90deg, var(--cc-violet), var(--cc-amber))",
              }}
            />
          </span>
        </span>
      </div>

      <button
        type="button"
        onClick={() => onSelect("integrations")}
        className="flex items-center gap-2.5 border-l border-cc-border pl-8 text-left"
      >
        <span>
          <span className="block text-[12px] font-medium text-cc-text">Active Integrations</span>
          <span className="block text-[11.5px] text-cc-muted">4 connected · 3 available</span>
        </span>
      </button>

      <div className="flex items-center gap-2.5 border-l border-cc-border pl-8">
        <Database className="size-4 text-cc-cyan" />
        <span>
          <span className="block text-[12px] font-medium text-cc-text">Data Sync</span>
          <span className="block text-[11.5px] text-cc-muted">Last sync: {lastSync}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={() => runAction("Release notes", "Artemis 2.1.0 — Command Center launch.")}
        className="ml-auto text-right"
      >
        <span className="block text-[12px] font-medium text-cc-text">Artemis Version 2.1.0</span>
        <span className="block text-[11.5px] text-cc-violet">What&apos;s New?</span>
      </button>
    </footer>
  );
}
