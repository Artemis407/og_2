/**
 * Artemis operations domain contracts.
 *
 * These are the ONLY types the admin UI knows about. A real
 * VICIdialOperationsService / AsteriskOperationsService / ArtemisRealtimeService
 * can be swapped in behind `OperationsService` without touching any component.
 */

export type AgentStatusKey =
  | "talking"
  | "listening"
  | "ready"
  | "wrapup"
  | "dialing"
  | "ringing"
  | "connecting"
  | "paused"
  | "failed"
  | "escalated";

export type AgentTeam = "Sales" | "Inbound" | "Outbound" | "Follow-Up" | "Scheduling";

export type AgentLiveState = {
  id: string;
  number: string;
  name: string;
  status: AgentStatusKey;
  current_contact_id: string | null;
  current_contact_name: string | null;
  phone: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  team: AgentTeam;
  call_id: string | null;
  call_started_at: string | null;
  duration_seconds: number;
  sentiment: "positive" | "neutral" | "negative" | null;
  confidence: number | null;
  disposition: string | null;
  intent: string | null;
  next_action: string | null;
  objection: string | null;
  waveform_activity: number[];
  last_event_at: string;
  /* Detail-drawer enrichment */
  ai_model: string;
  voice: string;
  dial_attempt: number | null;
  failure_reason: string | null;
  transcript_preview: { speaker: "agent" | "contact"; text: string }[];
  recent_calls: { contact: string; outcome: string; duration: string }[];
  appointments_set: number;
  conversion_rate: number;
};

export type Kpi = {
  id: string;
  value: string;
  label: string;
  delta: string;
  accent: "violet" | "cyan" | "blue" | "green" | "amber" | "pink";
  positive?: boolean;
};

export type ActivityEvent = {
  id: string;
  agent: string;
  action: string;
  highlight: string;
  ago: string;
  accent: "green" | "amber" | "cyan" | "violet" | "blue";
};

export type CallOutcome = {
  id: string;
  label: string;
  count: number;
  percent: number;
  color: string;
};

export type PerformanceStat = { id: string; label: string; value: string };

export type CallVolumePoint = { label: string; value: number };

export type CallVolumeStat = {
  id: string;
  label: string;
  value: string;
  accent: "cyan" | "green" | "red" | "violet";
};

export type SystemStatus = {
  status: string;
  credits: { used: number; total: number };
  integrations: { connected: number; available: number };
  lastSync: string;
  version: string;
};

/** Typed realtime event envelope the transport layer will emit. */
export type OperationsEventName =
  | "agent.ready"
  | "agent.dialing"
  | "agent.ringing"
  | "agent.connected"
  | "agent.talking"
  | "agent.listening"
  | "agent.wrapup"
  | "agent.paused"
  | "agent.failed"
  | "agent.escalated"
  | "call.created"
  | "call.ringing"
  | "call.answered"
  | "call.completed"
  | "call.failed"
  | "appointment.booked"
  | "lead.qualified"
  | "lead.interested"
  | "lead.disqualified";

export type OperationsEvent<T = unknown> = {
  id: string;
  name: OperationsEventName;
  at: string;
  agent_id?: string;
  call_id?: string;
  payload: T;
};

export type OperationsSnapshot = {
  agents: AgentLiveState[];
  kpis: Kpi[];
  activity: ActivityEvent[];
  outcomes: CallOutcome[];
  performance: PerformanceStat[];
  callVolume: CallVolumePoint[];
  callVolumeStats: CallVolumeStat[];
  system: SystemStatus;
};

export interface OperationsService {
  getSnapshot(): Promise<OperationsSnapshot>;
  getAgent(id: string): Promise<AgentLiveState | null>;
  subscribe(handler: (event: OperationsEvent) => void): () => void;
}

export const AGENT_STATUS_META: Record<
  AgentStatusKey,
  { label: string; color: string; tone: string }
> = {
  talking: { label: "Talking", color: "var(--cc-green)", tone: "green" },
  listening: { label: "Listening", color: "var(--cc-amber)", tone: "amber" },
  ready: { label: "Ready", color: "var(--cc-cyan)", tone: "cyan" },
  wrapup: { label: "Wrap-up", color: "var(--cc-amber)", tone: "amber" },
  dialing: { label: "Dialing", color: "var(--cc-violet)", tone: "violet" },
  ringing: { label: "Ringing", color: "var(--cc-blue)", tone: "blue" },
  connecting: { label: "Connecting", color: "var(--cc-indigo)", tone: "indigo" },
  paused: { label: "Paused", color: "var(--cc-muted)", tone: "muted" },
  failed: { label: "Call Failed", color: "#ef4444", tone: "red" },
  escalated: { label: "Human Escalation", color: "var(--cc-pink)", tone: "pink" },
};

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
