/**
 * Communications provider abstraction.
 *
 * Artemis domain code depends on these canonical interfaces only — never on a
 * vendor SDK. Telnyx / Bandwidth / Twilio / Postmark / SES are configuration.
 */

export type ProviderChannel = "sms" | "email" | "voice";
export type ProviderRole = "Primary" | "Secondary";

export type ProviderConfig = {
  id: string;
  provider: string;
  channel: ProviderChannel;
  role: ProviderRole;
  status: "healthy" | "degraded" | "unconfigured";
  credentialsConfigured: boolean;
  webhookStatus: "verified" | "pending" | "failing";
  lastHealthCheck: string;
  lastError: string | null;
};

export type SmsStatus =
  | "Queued"
  | "Provider Accepted"
  | "Sent"
  | "Delivered"
  | "Failed"
  | "Rejected"
  | "Suppressed"
  | "Opted Out";

export type SmsMessage = {
  id: string;
  contact: string;
  direction: "inbound" | "outbound";
  from: string;
  to: string;
  content: string;
  provider: string;
  provider_message_id: string | null;
  status: SmsStatus;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
  failure_reason: string | null;
};

export type EmailTrafficClass = "Transactional" | "Operational" | "Conversational" | "Marketing";

export type EmailStatus =
  | "Queued"
  | "Accepted"
  | "Sent"
  | "Delivered"
  | "Opened"
  | "Clicked"
  | "Bounced"
  | "Complained"
  | "Unsubscribed"
  | "Suppressed"
  | "Failed";

export type EmailMessage = {
  id: string;
  contact: string;
  subject: string;
  trafficClass: EmailTrafficClass;
  provider: string;
  status: EmailStatus;
  created_at: string;
};

export interface SmsProvider {
  readonly name: string;
  send(input: { to: string; from: string; body: string }): Promise<{ id: string; status: SmsStatus }>;
}

export interface EmailProvider {
  readonly name: string;
  send(input: {
    to: string;
    subject: string;
    html: string;
    trafficClass: EmailTrafficClass;
  }): Promise<{ id: string; status: EmailStatus }>;
}

export interface VoiceProvider {
  readonly name: string;
  originate(input: { to: string; from: string; campaignId: string }): Promise<{ callId: string }>;
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: "telnyx",
    provider: "Telnyx",
    channel: "sms",
    role: "Primary",
    status: "healthy",
    credentialsConfigured: true,
    webhookStatus: "verified",
    lastHealthCheck: "2 min ago",
    lastError: null,
  },
  {
    id: "bandwidth",
    provider: "Bandwidth",
    channel: "sms",
    role: "Secondary",
    status: "unconfigured",
    credentialsConfigured: false,
    webhookStatus: "pending",
    lastHealthCheck: "—",
    lastError: null,
  },
  {
    id: "twilio",
    provider: "Twilio",
    channel: "sms",
    role: "Secondary",
    status: "unconfigured",
    credentialsConfigured: false,
    webhookStatus: "pending",
    lastHealthCheck: "—",
    lastError: null,
  },
  {
    id: "postmark",
    provider: "Postmark",
    channel: "email",
    role: "Primary",
    status: "healthy",
    credentialsConfigured: true,
    webhookStatus: "verified",
    lastHealthCheck: "4 min ago",
    lastError: null,
  },
  {
    id: "ses",
    provider: "Amazon SES",
    channel: "email",
    role: "Secondary",
    status: "degraded",
    credentialsConfigured: true,
    webhookStatus: "failing",
    lastHealthCheck: "9 min ago",
    lastError: "Bounce webhook signature mismatch",
  },
  {
    id: "asterisk",
    provider: "Asterisk / VICIdial",
    channel: "voice",
    role: "Primary",
    status: "healthy",
    credentialsConfigured: true,
    webhookStatus: "verified",
    lastHealthCheck: "1 min ago",
    lastError: null,
  },
];

export class MockProviderService {
  async listProviders(): Promise<ProviderConfig[]> {
    return PROVIDERS;
  }

  async testConnection(id: string): Promise<{ ok: boolean; message: string }> {
    const provider = PROVIDERS.find((p) => p.id === id);
    if (!provider) return { ok: false, message: "Unknown provider" };
    if (!provider.credentialsConfigured)
      return { ok: false, message: `${provider.provider} has no credentials configured yet.` };
    return { ok: true, message: `${provider.provider} responded in 184 ms.` };
  }

  async listSms(): Promise<SmsMessage[]> {
    const statuses: SmsStatus[] = [
      "Delivered", "Sent", "Queued", "Provider Accepted", "Failed", "Opted Out", "Suppressed", "Rejected",
    ];
    return statuses.map((status, i) => ({
      id: `sms-${i + 1}`,
      contact: ["Jennifer Davis", "Michael Brown", "Robert Wilson", "Amanda Martinez"][i % 4],
      direction: i % 3 === 0 ? "inbound" : "outbound",
      from: "+14075550101",
      to: `+1407555${String(2000 + i)}`,
      content: "Confirming your pool design consultation for Thursday at 10 AM.",
      provider: "Telnyx",
      provider_message_id: status === "Queued" ? null : `tx_${40000 + i}`,
      status,
      created_at: "3:1{i} PM".replace("{i}", String(i)),
      sent_at: status === "Queued" ? null : "3:12 PM",
      delivered_at: status === "Delivered" ? "3:12 PM" : null,
      failure_reason: status === "Failed" ? "Carrier rejected — landline" : null,
    }));
  }

  async listEmail(): Promise<EmailMessage[]> {
    const statuses: EmailStatus[] = [
      "Delivered", "Opened", "Clicked", "Queued", "Bounced", "Complained", "Unsubscribed", "Suppressed",
    ];
    const classes: EmailTrafficClass[] = ["Transactional", "Marketing", "Conversational", "Operational"];
    return statuses.map((status, i) => ({
      id: `email-${i + 1}`,
      contact: ["Jennifer Davis", "Michael Brown", "Robert Wilson", "Amanda Martinez"][i % 4],
      subject: ["Your design package", "August promotions", "Re: pool timeline", "Invoice #1042"][i % 4],
      trafficClass: classes[i % classes.length],
      provider: i % 2 === 0 ? "Postmark" : "Amazon SES",
      status,
      created_at: `2:${String(10 + i).padStart(2, "0")} PM`,
    }));
  }
}

export const providerService = new MockProviderService();
