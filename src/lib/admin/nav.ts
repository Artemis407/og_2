/**
 * Artemis Admin navigation tree.
 *
 * Single source of truth for the admin sidebar and for the module registry
 * that backs every `/admin/*` route. Adding a module here makes it appear in
 * navigation AND resolvable as a route — no other file needs to change.
 */

export type NavChild = {
  label: string;
  to: string;
  soon?: boolean;
};

export type NavItem = {
  id: string;
  label: string;
  icon: string;
  to: string;
  badge?: number;
  children?: NavChild[];
};

export const ADMIN_NAV: NavItem[] = [
  { id: "command-center", label: "Command Center", icon: "home", to: "/admin" },
  {
    id: "conversations",
    label: "Conversations",
    icon: "chat",
    to: "/admin/conversations",
    badge: 8,
    children: [
      { label: "Unified Inbox", to: "/admin/conversations" },
      { label: "SMS", to: "/admin/sms" },
      { label: "Email", to: "/admin/email" },
      { label: "Calling", to: "/admin/calling" },
    ],
  },
  {
    id: "ai-agents",
    label: "AI Agents",
    icon: "bot",
    to: "/admin/operations",
    children: [
      { label: "Agent Overview", to: "/admin/operations" },
      { label: "Voice Agents", to: "/admin/ai/agents" },
      { label: "Follow-Up Agents", to: "/admin/ai/agents/follow-up" },
      { label: "Booking Agents", to: "/admin/ai/agents/booking" },
      { label: "Review Agents", to: "/admin/ai/agents/review" },
      { label: "CRM Agents", to: "/admin/ai/agents/crm" },
      { label: "Analytics Agents", to: "/admin/ai/agents/analytics" },
      { label: "Agent Policies", to: "/admin/ai/policies" },
    ],
  },
  {
    id: "leads",
    label: "Leads",
    icon: "target",
    to: "/admin/crm/leads",
    children: [
      { label: "Leads", to: "/admin/crm/leads" },
      { label: "Contacts", to: "/admin/crm/contacts" },
      { label: "Tasks", to: "/admin/crm/tasks" },
      { label: "Notes", to: "/admin/crm/notes" },
      { label: "Custom Fields", to: "/admin/crm/custom-fields" },
      { label: "Custom Objects", to: "/admin/crm/custom-objects" },
    ],
  },
  { id: "appointments", label: "Appointments", icon: "calendar-check", to: "/admin/appointments" },
  {
    id: "calendar",
    label: "Calendar",
    icon: "calendar",
    to: "/admin/calendar",
    children: [
      { label: "Calendar", to: "/admin/calendar" },
      { label: "Scheduling Rules", to: "/admin/scheduling/rules" },
      { label: "Availability", to: "/admin/scheduling/availability" },
      { label: "Team Scheduling", to: "/admin/scheduling/team" },
    ],
  },
  {
    id: "pipeline",
    label: "Pipeline",
    icon: "filter",
    to: "/admin/crm/pipelines",
    children: [
      { label: "Opportunities", to: "/admin/crm/opportunities" },
      { label: "Pipelines", to: "/admin/crm/pipelines" },
      { label: "Estimates", to: "/admin/sales/estimates" },
      { label: "Invoices", to: "/admin/sales/invoices" },
      { label: "Payments", to: "/admin/sales/payments" },
      { label: "Revenue Forecast", to: "/admin/sales/forecast" },
    ],
  },
  { id: "customers", label: "Customers", icon: "users", to: "/admin/crm/customers" },
  {
    id: "reputation",
    label: "Reputation",
    icon: "star",
    to: "/admin/reputation",
    children: [
      { label: "Reviews", to: "/admin/reputation" },
      { label: "Review Requests", to: "/admin/reputation/requests" },
      { label: "Monitoring", to: "/admin/reputation/monitoring" },
      { label: "AI Reputation", to: "/admin/reputation/ai" },
    ],
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: "megaphone",
    to: "/admin/marketing",
    children: [
      { label: "Campaigns", to: "/admin/marketing" },
      { label: "SMS Marketing", to: "/admin/sms/campaigns" },
      { label: "Email Marketing", to: "/admin/email/marketing" },
      { label: "Forms", to: "/admin/automation/forms" },
      { label: "Funnels", to: "/admin/marketing/funnels", soon: true },
      { label: "Websites", to: "/admin/marketing/websites", soon: true },
      { label: "Social", to: "/admin/marketing/social", soon: true },
      { label: "Attribution", to: "/admin/marketing/attribution" },
    ],
  },
  {
    id: "automation",
    label: "Automation",
    icon: "zap",
    to: "/admin/automation",
    children: [
      { label: "Workflows", to: "/admin/automation/workflows" },
      { label: "Triggers", to: "/admin/automation/triggers" },
      { label: "Sequences", to: "/admin/automation/sequences" },
      { label: "Forms", to: "/admin/automation/forms" },
      { label: "Surveys", to: "/admin/automation/surveys" },
    ],
  },
  {
    id: "reporting",
    label: "Reporting",
    icon: "chart",
    to: "/admin/reporting",
    children: [
      { label: "Executive", to: "/admin/reporting" },
      { label: "Sales", to: "/admin/reporting/sales" },
      { label: "Calling", to: "/admin/reporting/calling" },
      { label: "SMS", to: "/admin/reporting/sms" },
      { label: "Email", to: "/admin/reporting/email" },
      { label: "AI Agents", to: "/admin/reporting/ai-agents" },
      { label: "Revenue", to: "/admin/reporting/revenue" },
      { label: "Attribution", to: "/admin/reporting/attribution" },
    ],
  },
  { id: "team", label: "Team", icon: "team", to: "/admin/team" },
  {
    id: "settings",
    label: "Settings",
    icon: "settings",
    to: "/admin/settings",
    children: [
      { label: "Communications Providers", to: "/admin/settings/providers" },
      { label: "Phone Numbers", to: "/admin/sms/numbers" },
      { label: "Email Domains", to: "/admin/email/domains" },
      { label: "API Keys", to: "/admin/developer/api-keys" },
      { label: "Webhooks", to: "/admin/developer/webhooks" },
      { label: "Security", to: "/admin/settings/security" },
      { label: "Audit Logs", to: "/admin/settings/audit-logs" },
    ],
  },
  { id: "integrations", label: "Integrations", icon: "plug", to: "/admin/integrations" },
  { id: "billing", label: "Billing", icon: "card", to: "/admin/billing" },
];

/**
 * Native VICIdial administration entry point.
 *
 * Centralised on purpose: no credentials, no per-component URLs. The value is
 * supplied at build time so Codex can point it at the production host without
 * touching component code.
 */
export const NATIVE_VICIDIAL_ADMIN_URL: string =
  import.meta.env['VITE_NATIVE_VICIDIAL_ADMIN_URL'] ?? "/vicidial/admin.php";
