import {
  formatDuration,
  type ActivityEvent,
  type AgentLiveState,
  type AgentStatusKey,
  type AgentTeam,
  type CallOutcome,
  type CallVolumePoint,
  type CallVolumeStat,
  type Kpi,
  type OperationsEvent,
  type OperationsService,
  type OperationsSnapshot,
  type PerformanceStat,
  type SystemStatus,
} from "./types";

/** Approved placeholder roster — do not rename. */
const AGENT_NAMES = [
  "Orion", "Nova", "Echo", "Sage", "Atlas", "Zen", "Kai", "Lyra", "Blaze", "Vox",
  "Phoenix", "Aurora", "Comet", "Storm", "Titan", "Jade", "Orbit", "Halo", "Pulse", "Rider",
  "Scout", "River", "Arrow", "Moon", "Star", "Bolt", "Wynn", "Frost", "Canyon", "Reef",
  "Vale", "Hawk", "Drift", "Sky", "Onyx", "Blue", "Cove", "Ember", "Dusk", "Flint",
  "Ridge", "Ash", "Wave", "Cloud", "Sterling", "Brook", "Solar", "Jet", "Valeo", "Zenith",
];

/**
 * Seeded distribution: 22 talking, 8 listening, 6 ready, 5 wrap-up, 4 dialing,
 * 2 ringing, 1 connecting, 1 paused, 1 human escalation.
 */
const STATUS_PLAN: AgentStatusKey[] = [
  ...Array<AgentStatusKey>(22).fill("talking"),
  ...Array<AgentStatusKey>(8).fill("listening"),
  ...Array<AgentStatusKey>(6).fill("ready"),
  ...Array<AgentStatusKey>(5).fill("wrapup"),
  ...Array<AgentStatusKey>(4).fill("dialing"),
  ...Array<AgentStatusKey>(2).fill("ringing"),
  "connecting",
  "paused",
  "escalated",
];

// Deterministic shuffle so the grid looks alive but renders identically on
// server and client (no hydration mismatch).
const STATUS_ORDER: AgentStatusKey[] = (() => {
  const out = [...STATUS_PLAN];
  let seed = 20260809;
  for (let i = out.length - 1; i > 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
})();

const DURATIONS = [
  161, 94, 192, 15, 248, 28, 117, 225, 31, 153, 241, 76, 202, 167, 118, 189, 105,
  140, 82, 211, 122, 258, 96, 184, 147, 111, 198, 133, 61, 175,
];

const CONTACTS = [
  "Jennifer Davis", "Michael Brown", "Robert Wilson", "Amanda Martinez", "Karen Whitfield",
  "Daniel Cho", "Priya Raman", "Marcus Webb", "Elena Duarte", "Thomas Grant",
  "Sofia Lindqvist", "Andre Bellamy", "Rachel Nunez", "Owen Fitzgerald", "Nadia Haddad",
  "Grace Okafor", "Victor Salazar", "Holly Bennett", "Ian McAllister", "Tara Vaughn",
];

const CAMPAIGNS = [
  { id: "3101", name: "Pool Remodel — FL" },
  { id: "3102", name: "New Build — TX" },
  { id: "3103", name: "Service Renewal" },
  { id: "3104", name: "Reactivation" },
];

const TEAMS: AgentTeam[] = ["Sales", "Inbound", "Outbound", "Follow-Up", "Scheduling"];

const INTENTS = ["Pricing", "Scheduling", "Financing", "Design options", "Timeline", "Warranty"];
const OBJECTIONS = ["Budget", "Spouse approval", "Timing", "Competitor quote", null];
const DISPOSITIONS = ["Interested", "Qualified", "Appointment", "Follow Up", "Not Interested"];
const NEXT_ACTIONS = [
  "Book design consultation",
  "Send financing options",
  "Schedule callback tomorrow 10 AM",
  "Route to human closer",
  "Send 3D concept package",
];

function waveform(seed: number, status: AgentStatusKey): number[] {
  const base = status === "talking" ? 0.75 : status === "listening" ? 0.5 : 0.22;
  return Array.from({ length: 14 }, (_, i) => {
    const n = Math.abs(Math.sin(seed * 1.7 + i * 0.9));
    return Math.round((base * 0.45 + n * base * 0.75) * 100) / 100;
  });
}

const ACTIVE_STATUSES: AgentStatusKey[] = ["talking", "listening", "wrapup", "connecting"];

function buildAgents(): AgentLiveState[] {
  return AGENT_NAMES.map((name, index) => {
    const status = STATUS_ORDER[index] ?? "ready";
    const onCall = ACTIVE_STATUSES.includes(status);
    const contact =
      status === "ready" || status === "paused"
        ? null
        : CONTACTS[(index * 3) % CONTACTS.length];
    const campaign = CAMPAIGNS[index % CAMPAIGNS.length];
    const duration =
      status === "ready" || status === "paused"
        ? 0
        : status === "ringing"
          ? 8 + (index % 12)
          : status === "connecting"
            ? 3
            : (DURATIONS[index % DURATIONS.length] ?? 90);

    return {
      id: `agent-${String(index + 1).padStart(2, "0")}`,
      number: String(index + 1).padStart(2, "0"),
      name,
      status,
      current_contact_id: contact ? `contact-${index + 1}` : null,
      current_contact_name: contact,
      phone: contact ? `(407) 55${index % 10}-01${String(10 + (index % 80)).slice(0, 2)}` : null,
      campaign_id: campaign.id,
      campaign_name: campaign.name,
      team: TEAMS[index % TEAMS.length],
      call_id: onCall ? `call-${9000 + index}` : null,
      call_started_at: onCall ? new Date(Date.now() - duration * 1000).toISOString() : null,
      duration_seconds: duration,
      sentiment: onCall ? (index % 5 === 0 ? "negative" : index % 3 === 0 ? "neutral" : "positive") : null,
      confidence: onCall ? 0.72 + ((index % 25) / 100) : null,
      disposition: DISPOSITIONS[index % DISPOSITIONS.length],
      intent: onCall ? INTENTS[index % INTENTS.length] : null,
      next_action: NEXT_ACTIONS[index % NEXT_ACTIONS.length],
      objection: OBJECTIONS[index % OBJECTIONS.length],
      waveform_activity: waveform(index + 1, status),
      last_event_at: new Date(Date.now() - (index % 7) * 1000).toISOString(),
      ai_model: index % 4 === 0 ? "artemis-voice-2.1" : "artemis-voice-2.0",
      voice: ["Aria", "Sterling", "Juno", "Calder"][index % 4],
      dial_attempt: status === "dialing" ? 1 + (index % 3) : null,
      failure_reason: status === "failed" ? "Carrier rejected — invalid destination" : null,
      transcript_preview: [
        { speaker: "agent", text: "I can walk you through the design package options right now." },
        { speaker: "contact", text: "What would something like that run us?" },
        { speaker: "agent", text: "Most builds in your area land between $68k and $92k." },
      ],
      recent_calls: [
        { contact: "Karen Whitfield", outcome: "Appointment", duration: "04:12" },
        { contact: "Andre Bellamy", outcome: "Follow Up", duration: "02:38" },
        { contact: "Holly Bennett", outcome: "Interested", duration: "03:05" },
      ],
      appointments_set: 2 + (index % 7),
      conversion_rate: Math.round((11 + (index % 9)) * 10) / 10,
    } satisfies AgentLiveState;
  });
}

const KPIS: Kpi[] = [
  { id: "agents", value: "50", label: "AI Agents Active", delta: "+5 vs last hour", accent: "violet", positive: true },
  { id: "live", value: "312", label: "Live Calls", delta: "+28 vs last hour", accent: "cyan", positive: true },
  { id: "today", value: "689", label: "Calls Today", delta: "+54 vs yesterday", accent: "blue", positive: true },
  { id: "appts", value: "142", label: "Appointments Set", delta: "+18 vs yesterday", accent: "green", positive: true },
  { id: "revenue", value: "$74,382", label: "Revenue Today", delta: "+67% vs yesterday", accent: "amber", positive: true },
  { id: "quality", value: "93%", label: "Avg. Call Quality", delta: "Excellent", accent: "pink", positive: true },
];

const ACTIVITY: ActivityEvent[] = [
  { id: "a1", agent: "Echo", action: "booked appointment", highlight: "with Jennifer Davis", ago: "Just now", accent: "green" },
  { id: "a2", agent: "Orion", action: "marked call as", highlight: "Interested - High Priority", ago: "1m ago", accent: "amber" },
  { id: "a3", agent: "Nova", action: "qualified lead", highlight: "Michael Brown", ago: "2m ago", accent: "cyan" },
  { id: "a4", agent: "Sage", action: "started call with", highlight: "Robert Wilson", ago: "2m ago", accent: "violet" },
  { id: "a5", agent: "Atlas", action: "call connected", highlight: "Amanda Martinez", ago: "3m ago", accent: "blue" },
];

const OUTCOMES: CallOutcome[] = [
  { id: "interested", label: "Interested", count: 214, percent: 31, color: "var(--cc-green)" },
  { id: "qualified", label: "Qualified", count: 156, percent: 23, color: "var(--cc-blue)" },
  { id: "appointment", label: "Appointment", count: 98, percent: 14, color: "var(--cc-violet)" },
  { id: "followup", label: "Follow Up", count: 74, percent: 11, color: "var(--cc-amber)" },
  { id: "not-interested", label: "Not Interested", count: 147, percent: 21, color: "#6b7280" },
];

const PERFORMANCE: PerformanceStat[] = [
  { id: "total", label: "Total Talk Time", value: "16h 42m" },
  { id: "avg", label: "Avg. Talk Time", value: "3m 14s" },
  { id: "contact", label: "Contact Rate", value: "29.3%" },
  { id: "appt", label: "Appointment Rate", value: "14.6%" },
  { id: "quality", label: "Quality Score", value: "93%" },
];

const CALL_VOLUME: CallVolumePoint[] = [
  { label: "8 AM", value: 34 },
  { label: "9 AM", value: 68 },
  { label: "10 AM", value: 121 },
  { label: "11 AM", value: 164 },
  { label: "12 PM", value: 138 },
  { label: "1 PM", value: 186 },
  { label: "2 PM", value: 246 },
  { label: "3 PM", value: 312 },
  { label: "4 PM", value: 288 },
  { label: "5 PM", value: 214 },
  { label: "6 PM", value: 142 },
];

const CALL_VOLUME_STATS: CallVolumeStat[] = [
  { id: "progress", label: "Calls in Progress", value: "312", accent: "cyan" },
  { id: "completed", label: "Calls Completed Today", value: "689", accent: "green" },
  { id: "abandoned", label: "Calls Abandoned", value: "23", accent: "red" },
  { id: "answer", label: "Live Answer Rate", value: "94%", accent: "violet" },
];

const SYSTEM: SystemStatus = {
  status: "All Systems Operational",
  credits: { used: 2848, total: 3000 },
  integrations: { connected: 4, available: 3 },
  lastSync: "3:23 PM",
  version: "2.1.0",
};

/**
 * Mock implementation of the operations transport. Replace with
 * VICIdialOperationsService / ArtemisRealtimeService — the UI is unaffected.
 */
export class MockOperationsService implements OperationsService {
  private readonly agents = buildAgents();

  async getSnapshot(): Promise<OperationsSnapshot> {
    return {
      agents: this.agents,
      kpis: KPIS,
      activity: ACTIVITY,
      outcomes: OUTCOMES,
      performance: PERFORMANCE,
      callVolume: CALL_VOLUME,
      callVolumeStats: CALL_VOLUME_STATS,
      system: SYSTEM,
    };
  }

  async getAgent(id: string): Promise<AgentLiveState | null> {
    return this.agents.find((a) => a.id === id) ?? null;
  }

  /** Mock transport: ticks call timers so the board looks live. */
  subscribe(handler: (event: OperationsEvent) => void): () => void {
    if (typeof window === "undefined") return () => {};
    const id = window.setInterval(() => {
      handler({
        id: `evt-${Date.now()}`,
        name: "agent.talking",
        at: new Date().toISOString(),
        payload: {},
      });
    }, 1000);
    return () => window.clearInterval(id);
  }
}

export const operationsService: OperationsService = new MockOperationsService();
export { formatDuration };
