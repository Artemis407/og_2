import type { Lead } from "@/lib/dialer/data";
import { PROPERTY_VIEWS } from "@/lib/dialer/data";
import type { VicidialLead } from "./types";

export function formatUsPhone(value: string | null): string {
  const digits = (value ?? "").replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return local.length === 10 ? `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}` : value || "—";
}

export function normalizeUsDialNumber(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^\d{10}$/.test(national) ? national : null;
}

export function vicidialLeadToCockpitLead(lead: VicidialLead): Lead {
  const name = [lead.firstName, lead.lastName].filter(Boolean).join(" ") || `Lead ${lead.leadId}`;
  const locality = [lead.city, lead.state, lead.postalCode].filter(Boolean).join(", ");
  const address = [lead.address1, locality].filter(Boolean).join(", ");
  return {
    id: lead.leadId,
    name,
    phone: formatUsPhone(lead.phoneNumber),
    altPhone: "—",
    email: lead.email || "—",
    city: lead.city || "",
    state: lead.state || "",
    address,
    addressQuery: address,
    list: lead.listId ? `List ${lead.listId}` : "—",
    source: lead.sourceId || lead.vendorLeadCode || "VICIdial",
    owner: "—",
    score: 0,
    rank: "—",
    attempt: 1,
    lastContact: "Current call",
    bestTime: "—",
    timezone: "—",
    stage: lead.status === "INCALL" ? "Contacted" : "Lead",
    tags: [lead.status || "Active"],
    property: { lotSize: "—", livingArea: "—", yearBuilt: "—", roofType: "—", hoa: "—", estimatedValue: "—" },
    views: PROPERTY_VIEWS,
  };
}

export function mapAgentStatus(status: string | null): "offline" | "connecting" | "ready" | "paused" | "ringing" | "incall" | "wrapup" {
  switch ((status ?? "").toUpperCase()) {
    case "READY": return "ready";
    case "PAUSED": return "paused";
    case "QUEUE": return "ringing";
    case "INCALL": return "incall";
    case "DISPO": return "wrapup";
    default: return status ? "connecting" : "offline";
  }
}
