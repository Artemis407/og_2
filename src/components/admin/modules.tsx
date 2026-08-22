import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  DataTable,
  EmptyModule,
  PageHeader,
  Panel,
  Pill,
  StatCards,
  statusTone,
} from "@/components/admin/module-primitives";
import { ADMIN_NAV } from "@/lib/admin/nav";
import { SettingsPage } from "@/components/admin/settings/settings-page";
import { crmService } from "@/services/crm/mock-crm";
import { conversationsService } from "@/services/conversations/mock-conversations";
import { providerService } from "@/services/messaging/providers";

/* ------------------------------------------------------------------ leads */

function LeadsModule() {
  const { data = [] } = useQuery({
    queryKey: ["crm", "leads"],
    queryFn: () => crmService.listLeads(),
  });
  return (
    <>
      <PageHeader
        title="Leads"
        description="Every inbound and outbound lead with AI qualification score, stage and owner."
      />
      <StatCards
        items={[
          { label: "Open leads", value: String(data.length), hint: "Across all sources" },
          { label: "Qualified", value: String(data.filter((l) => l.stage === "Qualified").length) },
          {
            label: "Appointments",
            value: String(data.filter((l) => l.stage === "Appointment").length),
          },
          {
            label: "Avg. score",
            value: data.length
              ? String(Math.round(data.reduce((s, l) => s + l.score, 0) / data.length))
              : "—",
          },
        ]}
      />
      <div className="mt-4">
        <Panel title="All leads">
          <DataTable
            columns={["Lead", "Source", "Score", "Stage", "Owner", "Value", "Updated"]}
            rows={data.map((l) => [
              l.name,
              l.source,
              String(l.score),
              <Pill key={l.id} label={l.stage} tone={statusTone(l.stage)} />,
              l.owner,
              `$${l.value.toLocaleString()}`,
              l.updatedAt,
            ])}
          />
        </Panel>
      </div>
    </>
  );
}

function ContactsModule({ customers = false }: { customers?: boolean }) {
  const { data = [] } = useQuery({
    queryKey: ["crm", customers ? "customers" : "contacts"],
    queryFn: () => (customers ? crmService.listCustomers() : crmService.listContacts()),
  });
  return (
    <>
      <PageHeader
        title={customers ? "Customers" : "Contacts"}
        description={
          customers
            ? "Won accounts with active pool projects, service plans and lifetime value."
            : "The single contact record shared by calling, SMS, email and AI agents."
        }
      />
      <Panel title={customers ? "Customer accounts" : "Contact records"}>
        <DataTable
          columns={["Name", "Email", "Phone", "City", "Owner", "Tags", "Created"]}
          rows={data.map((c) => [
            c.name,
            c.email,
            c.phone,
            c.city,
            c.owner,
            <Pill key={c.id} label={c.tags[0] ?? "—"} tone="violet" />,
            c.createdAt,
          ])}
        />
      </Panel>
    </>
  );
}

function OpportunitiesModule() {
  const { data = [] } = useQuery({
    queryKey: ["crm", "opportunities"],
    queryFn: () => crmService.listOpportunities(),
  });
  const total = data.reduce((s, o) => s + o.value, 0);
  return (
    <>
      <PageHeader
        title="Opportunities"
        description="Weighted pipeline across every Artemis sales stage."
      />
      <StatCards
        items={[
          { label: "Open opportunities", value: String(data.length) },
          { label: "Pipeline value", value: `$${total.toLocaleString()}` },
          {
            label: "Weighted value",
            value: `$${Math.round(data.reduce((s, o) => s + (o.value * o.probability) / 100, 0)).toLocaleString()}`,
          },
          {
            label: "Avg. probability",
            value: data.length
              ? `${Math.round(data.reduce((s, o) => s + o.probability, 0) / data.length)}%`
              : "—",
          },
        ]}
      />
      <div className="mt-4">
        <Panel title="Pipeline detail">
          <DataTable
            columns={[
              "Opportunity",
              "Contact",
              "Pipeline",
              "Stage",
              "Value",
              "Probability",
              "Close",
            ]}
            rows={data.map((o) => [
              o.name,
              o.contact,
              o.pipeline,
              <Pill key={o.id} label={o.stage} tone="cyan" />,
              `$${o.value.toLocaleString()}`,
              `${o.probability}%`,
              o.closeDate,
            ])}
          />
        </Panel>
      </div>
    </>
  );
}

function TasksModule() {
  const { data = [] } = useQuery({
    queryKey: ["crm", "tasks"],
    queryFn: () => crmService.listTasks(),
  });
  return (
    <>
      <PageHeader
        title="Tasks"
        description="Human follow-up work created by agents, workflows and admins."
      />
      <Panel title="Open work">
        <DataTable
          columns={["Task", "Due", "Owner", "Priority", "Status"]}
          rows={data.map((t) => [
            t.title,
            t.due,
            t.owner,
            <Pill key={t.id} label={t.priority} tone={t.priority === "High" ? "red" : "muted"} />,
            <Pill key={`${t.id}-s`} label={t.status} tone={statusTone(t.status)} />,
          ])}
        />
      </Panel>
    </>
  );
}

function CustomObjectsModule() {
  const { data = [] } = useQuery({
    queryKey: ["crm", "custom-objects"],
    queryFn: () => crmService.listCustomObjects(),
  });
  return (
    <>
      <PageHeader
        title="Custom Objects"
        description="Artemis ships pool-industry objects out of the box and supports fully generic custom objects."
      />
      <Panel title="Object definitions">
        <DataTable
          columns={["Object", "Fields", "Records", "Type"]}
          rows={data.map((o) => [
            o.label,
            String(o.fields),
            o.records.toLocaleString(),
            <Pill
              key={o.id}
              label={o.system ? "Built-in" : "Custom"}
              tone={o.system ? "violet" : "muted"}
            />,
          ])}
        />
      </Panel>
    </>
  );
}

/* --------------------------------------------------------- conversations */

function InboxModule() {
  const { data = [] } = useQuery({
    queryKey: ["conversations", "inbox"],
    queryFn: () => conversationsService.listConversations(),
  });
  return (
    <>
      <PageHeader
        title="Unified Inbox"
        description="One thread per contact across SMS, email, voice calls, AI interactions and internal notes."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Panel title="Conversations">
          <ul className="space-y-1.5">
            {data.map((c) => (
              <li
                key={c.id}
                className="rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="truncate text-[12.5px] font-medium text-cc-text">
                    {c.contact}
                  </span>
                  <Pill label={c.channel.toUpperCase()} tone="violet" />
                  <span className="ml-auto shrink-0 text-[11px] text-cc-muted">{c.at}</span>
                </div>
                <p className="mt-1 truncate text-[11.5px] text-cc-muted">{c.lastMessage}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={data[0] ? `Thread · ${data[0].contact}` : "Thread"}>
          <div className="space-y-2.5">
            {(data[0]?.messages ?? []).map((m) => (
              <div
                key={m.id}
                className="rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-3 py-2.5"
              >
                <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.12em] text-cc-muted">
                  {m.author} · {m.channel} · {m.direction}
                  <span className="ml-auto">{m.at}</span>
                </div>
                <p className="mt-1 text-[12.5px] text-cc-text">{m.preview}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

function SmsModule() {
  const { data = [] } = useQuery({
    queryKey: ["sms", "log"],
    queryFn: () => providerService.listSms(),
  });
  return (
    <>
      <PageHeader
        title="SMS"
        description="Provider-agnostic messaging log with full lifecycle status: queued, accepted, sent, delivered, failed, suppressed and opt-out."
      />
      <Panel title="Message log">
        <DataTable
          columns={["Contact", "Direction", "To", "Provider", "Provider ID", "Status", "Created"]}
          rows={data.map((m) => [
            m.contact,
            m.direction,
            m.to,
            m.provider,
            m.provider_message_id ?? "—",
            <Pill key={m.id} label={m.status} tone={statusTone(m.status)} />,
            m.created_at,
          ])}
        />
      </Panel>
    </>
  );
}

function EmailModule() {
  const { data = [] } = useQuery({
    queryKey: ["email", "log"],
    queryFn: () => providerService.listEmail(),
  });
  return (
    <>
      <PageHeader
        title="Email"
        description="Transactional, operational, conversational and marketing traffic classes tracked separately with deliverability outcomes."
      />
      <Panel title="Email log">
        <DataTable
          columns={["Contact", "Subject", "Traffic class", "Provider", "Status", "Created"]}
          rows={data.map((m) => [
            m.contact,
            m.subject,
            <Pill key={m.id} label={m.trafficClass} tone="violet" />,
            m.provider,
            <Pill key={`${m.id}-s`} label={m.status} tone={statusTone(m.status)} />,
            m.created_at,
          ])}
        />
      </Panel>
    </>
  );
}

function CallingModule() {
  const { data = [] } = useQuery({
    queryKey: ["calling", "log"],
    queryFn: () => conversationsService.listCalls(),
  });
  return (
    <>
      <PageHeader
        title="Calling"
        description="Every AI and human call with disposition, recording availability and campaign attribution."
      />
      <Panel title="Call log">
        <DataTable
          columns={[
            "Contact",
            "Agent",
            "Campaign",
            "Direction",
            "Duration",
            "Disposition",
            "Recording",
            "Time",
          ]}
          rows={data.map((c) => [
            c.contact,
            c.agent,
            c.campaign,
            c.direction,
            c.duration,
            <Pill key={c.id} label={c.disposition} tone={statusTone(c.disposition)} />,
            c.recording ? "Available" : "—",
            c.at,
          ])}
        />
      </Panel>
    </>
  );
}

function ProvidersModule() {
  const { data = [] } = useQuery({
    queryKey: ["providers"],
    queryFn: () => providerService.listProviders(),
  });
  return (
    <>
      <PageHeader
        title="Communications Providers"
        description="Artemis depends on canonical provider interfaces, never on a vendor SDK. Swap Telnyx, Bandwidth, Twilio, Postmark or SES without touching product code."
      />
      <Panel title="Configured providers">
        <DataTable
          columns={[
            "Provider",
            "Channel",
            "Role",
            "Credentials",
            "Webhook",
            "Health",
            "Last check",
          ]}
          rows={data.map((p) => [
            p.provider,
            p.channel.toUpperCase(),
            p.role,
            p.credentialsConfigured ? "Configured" : "Missing",
            <Pill key={p.id} label={p.webhookStatus} tone={statusTone(p.webhookStatus)} />,
            <Pill key={`${p.id}-h`} label={p.status} tone={statusTone(p.status)} />,
            p.lastError ?? p.lastHealthCheck,
          ])}
        />
      </Panel>
    </>
  );
}

/* ---------------------------------------------------------------- registry */

const MODULES: Record<string, () => ReactNode> = {
  conversations: () => <InboxModule />,
  sms: () => <SmsModule />,
  email: () => <EmailModule />,
  calling: () => <CallingModule />,
  "crm/leads": () => <LeadsModule />,
  "crm/contacts": () => <ContactsModule />,
  "crm/customers": () => <ContactsModule customers />,
  "crm/opportunities": () => <OpportunitiesModule />,
  "crm/tasks": () => <TasksModule />,
  "crm/custom-objects": () => <CustomObjectsModule />,
  "settings/providers": () => <ProvidersModule />,
  settings: () => <SettingsPage />,
};

function labelFor(path: string): { label: string; parent?: string } {
  const to = `/admin/${path}`;
  for (const item of ADMIN_NAV) {
    if (item.to === to) return { label: item.label };
    const child = item.children?.find((c) => c.to === to);
    if (child) return { label: child.label, parent: item.label };
  }
  return { label: "Module" };
}

export function resolveAdminModule(path: string): {
  title: string;
  subtitle: string;
  content: ReactNode;
} {
  const { label, parent } = labelFor(path);
  const render = MODULES[path];

  return {
    title: label,
    subtitle: parent ? `${parent} · Artemis Admin` : "Artemis Admin",
    content: render ? (
      render()
    ) : (
      <EmptyModule
        title={`${label} is scheduled for the next release`}
        description={`This module is registered in the Artemis admin shell and its route is live. The ${label.toLowerCase()} interface will be built on the same service boundaries already powering Conversations, CRM and Operations.`}
      />
    ),
  };
}
