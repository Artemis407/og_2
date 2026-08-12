/**
 * Command Center (Administrator) data layer.
 * Additive: this module is used only by the Admin Command Center and never
 * touches the Agent cockpit data in src/lib/dialer/*.
 */

export type Trend = "up" | "down";

export type Metric = {
  id: string;
  label: string;
  value: number;
  format: "number" | "currency" | "percent";
  delta: number;
  trend: Trend;
  accent: "violet" | "blue" | "green" | "amber" | "pink";
  series: number[];
};

export type AgentStatus = {
  id: string;
  name: string;
  icon: "headset" | "chat" | "mail" | "calendar" | "star" | "database" | "chart";
  active: boolean;
  primary: string;
  secondary: string;
  secondaryAccent: "green" | "cyan" | "amber";
};

export type ScheduleItem = {
  id: string;
  time: string;
  title: string;
  meta: string;
  dot: "violet" | "cyan" | "green" | "amber" | "pink";
};

export type Recommendation = {
  id: string;
  title: string;
  body: string;
  ago: string;
  icon: "target" | "trend" | "calendar";
  accent: "green" | "pink" | "cyan";
  action: string;
};

export type Alert = {
  id: string;
  title: string;
  body: string;
  ago: string;
  severity: "high" | "warn" | "info";
};

export type ActivityItem = {
  id: string;
  time: string;
  text: string;
  tag: "Appointment" | "Lead" | "SMS" | "Review" | "Pipeline";
};

export type PipelineStage = {
  id: string;
  name: string;
  count: number;
  value: number;
  width: number;
  accent: string;
};

export const ADMIN_USER = {
  name: "David Remington",
  role: "Admin",
  initials: "DR",
  workspace: "Artemis AI",
  version: "2.1.0",
};

export const NAV_SECTIONS = [
  { id: "command-center", label: "Command Center", icon: "home" },
  { id: "email", label: "Email", icon: "mail" },
  { id: "conversations", label: "Conversations", icon: "chat", badge: 42 },
  { id: "ai-agents", label: "AI Agents", icon: "bot" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "tasks", label: "Task Management", icon: "check-square" },
  { id: "opportunities", label: "Opportunities", icon: "handshake" },
  { id: "pipeline", label: "Pipeline", icon: "filter" },
  { id: "customers", label: "Customers", icon: "users" },
  { id: "reputation", label: "Reputation", icon: "star" },
  { id: "marketing", label: "Marketing", icon: "megaphone" },
  { id: "automation", label: "Automation", icon: "zap" },
  { id: "reporting", label: "Reporting", icon: "chart" },
  { id: "team", label: "Team", icon: "team" },
  { id: "settings", label: "Settings", icon: "settings" },
] as const;

export type NavSectionId = (typeof NAV_SECTIONS)[number]["id"];

export const SECONDARY_NAV = [
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "billing", label: "Billing", icon: "card" },
  { id: "integrations", label: "Integrations", icon: "plug" },
] as const;

export const INITIAL_METRICS: Metric[] = [
  {
    id: "conversations",
    label: "Conversations",
    value: 42,
    format: "number",
    delta: 38,
    trend: "up",
    accent: "violet",
    series: [8, 12, 10, 16, 14, 22, 19, 26, 24, 31, 29, 38, 42],
  },
  {
    id: "appointments",
    label: "Appointments",
    value: 3,
    format: "number",
    delta: 200,
    trend: "up",
    accent: "blue",
    series: [0, 1, 1, 0, 2, 1, 2, 3, 2, 3, 2, 3, 3],
  },
  {
    id: "revenue",
    label: "Revenue Today",
    value: 18750,
    format: "currency",
    delta: 56,
    trend: "up",
    accent: "green",
    series: [2, 4, 3, 7, 6, 9, 8, 12, 11, 14, 13, 17, 18.75],
  },
  {
    id: "pipeline",
    label: "Pipeline Value",
    value: 247500,
    format: "currency",
    delta: 56,
    trend: "up",
    accent: "amber",
    series: [120, 130, 128, 150, 148, 170, 165, 190, 186, 210, 220, 238, 247.5],
  },
  {
    id: "closed",
    label: "Closed Deals",
    value: 7,
    format: "number",
    delta: 40,
    trend: "up",
    accent: "pink",
    series: [1, 2, 2, 3, 2, 4, 3, 5, 4, 6, 5, 6, 7],
  },
];

export const AI_AGENTS: AgentStatus[] = [
  {
    id: "voice",
    name: "Voice Agent",
    icon: "headset",
    active: true,
    primary: "18 conversations",
    secondary: "92% success rate",
    secondaryAccent: "green",
  },
  {
    id: "chat",
    name: "Chat Agent",
    icon: "chat",
    active: true,
    primary: "12 conversations",
    secondary: "94% success rate",
    secondaryAccent: "cyan",
  },
  {
    id: "followup",
    name: "Follow Up Agent",
    icon: "mail",
    active: true,
    primary: "34 messages sent",
    secondary: "89% response rate",
    secondaryAccent: "green",
  },
  {
    id: "booking",
    name: "Booking Agent",
    icon: "calendar",
    active: true,
    primary: "3 appointments",
    secondary: "100% booked",
    secondaryAccent: "cyan",
  },
  {
    id: "review",
    name: "Review Agent",
    icon: "star",
    active: true,
    primary: "5 reviews generated",
    secondary: "4.9 avg rating",
    secondaryAccent: "amber",
  },
  {
    id: "crm",
    name: "CRM Agent",
    icon: "database",
    active: true,
    primary: "142 updates",
    secondary: "100% accuracy",
    secondaryAccent: "green",
  },
  {
    id: "analytics",
    name: "Analytics Agent",
    icon: "chart",
    active: true,
    primary: "24 insights",
    secondary: "100% accuracy",
    secondaryAccent: "cyan",
  },
];

export const SCHEDULE: ScheduleItem[] = [
  { id: "s1", time: "9:00 AM", title: "Team Standup", meta: "30 min", dot: "violet" },
  { id: "s2", time: "10:00 AM", title: "Discovery Call", meta: "Alex Johnson", dot: "cyan" },
  { id: "s3", time: "11:30 AM", title: "Demo Call", meta: "Pool Builders Inc.", dot: "green" },
  { id: "s4", time: "1:00 PM", title: "Strategy Session", meta: "Internal", dot: "amber" },
  { id: "s5", time: "2:30 PM", title: "Follow Up Calls", meta: "Block", dot: "pink" },
  { id: "s6", time: "4:00 PM", title: "Client Onboarding", meta: "New Customer", dot: "violet" },
];

export const RECOMMENDATIONS: Recommendation[] = [
  {
    id: "r1",
    title: "High intent lead detected",
    body: "Alex Johnson is interested in your premium package",
    ago: "2m ago",
    icon: "target",
    accent: "green",
    action: "Open lead",
  },
  {
    id: "r2",
    title: "Follow up opportunity",
    body: "3 leads haven't responded in 24h",
    ago: "15m ago",
    icon: "trend",
    accent: "pink",
    action: "Launch sequence",
  },
  {
    id: "r3",
    title: "Schedule optimization",
    body: "Move 2 calls to open slots this afternoon",
    ago: "25m ago",
    icon: "calendar",
    accent: "cyan",
    action: "Rebalance day",
  },
];

export const ALERTS: Alert[] = [
  {
    id: "a1",
    title: "High value opportunity",
    body: "$25,000 deal is at risk of going cold",
    ago: "5m ago",
    severity: "high",
  },
  {
    id: "a2",
    title: "Agent workload high",
    body: "Voice Agent is at 90% capacity",
    ago: "10m ago",
    severity: "warn",
  },
  {
    id: "a3",
    title: "New 5-star review",
    body: "Brandon M. left a review",
    ago: "1h ago",
    severity: "info",
  },
];

export const ACTIVITY: ActivityItem[] = [
  {
    id: "ac1",
    time: "11:42 AM",
    text: "AI Voice Agent booked an appointment with Alex Johnson",
    tag: "Appointment",
  },
  { id: "ac2", time: "11:28 AM", text: "New lead generated from Facebook Ads", tag: "Lead" },
  { id: "ac3", time: "11:15 AM", text: "Follow up SMS sent to 8 leads", tag: "SMS" },
  { id: "ac4", time: "10:59 AM", text: "New 5-star review received", tag: "Review" },
  { id: "ac5", time: "10:45 AM", text: "Pipeline stage updated: Pool Builders Inc.", tag: "Pipeline" },
];

export const PIPELINE: PipelineStage[] = [
  { id: "p1", name: "New Leads", count: 128, value: 256000, width: 100, accent: "var(--cc-violet)" },
  { id: "p2", name: "Qualified", count: 42, value: 126000, width: 82, accent: "var(--cc-indigo)" },
  { id: "p3", name: "Proposal Sent", count: 23, value: 69000, width: 62, accent: "var(--cc-blue)" },
  { id: "p4", name: "Negotiation", count: 11, value: 33000, width: 42, accent: "var(--cc-cyan)" },
  { id: "p5", name: "Closed Won", count: 7, value: 18750, width: 24, accent: "var(--cc-green)" },
];

export const CLONE_TRAITS = [
  "Communication Style",
  "Objection Handling",
  "Closing Techniques",
  "Pricing Strategy",
];

export const INTEGRATIONS = ["Google", "Facebook", "Stripe", "QuickBooks"];

export function formatMetric(value: number, format: Metric["format"]) {
  if (format === "currency") {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  if (format === "percent") return `${Math.round(value)}%`;
  return Math.round(value).toLocaleString("en-US");
}

export function formatCurrency(value: number) {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export function sparklinePath(series: number[], width = 120, height = 34) {
  if (series.length === 0) return "";
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const step = width / (series.length - 1 || 1);
  return series
    .map((v, i) => {
      const x = i * step;
      const y = height - ((v - min) / span) * (height - 4) - 2;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}
