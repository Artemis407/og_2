import type { LeadContext, VicidialLead } from "./types";

function clean(value: string | null | undefined) {
  const normalized = value?.trim();
  return normalized || null;
}

export function buildNormalizedAddress(lead: VicidialLead): string | null {
  const street = clean(lead.address1);
  if (!street) return null;
  const region = [clean(lead.state) || clean(lead.province), clean(lead.postalCode)]
    .filter(Boolean)
    .join(" ");
  const locality = [clean(lead.city), region].filter(Boolean).join(", ");
  const address = [street, clean(lead.address2), clean(lead.address3), locality]
    .filter(Boolean)
    .join(", ");
  return address.length >= 8 ? address : null;
}

export function normalizeLeadContext(lead: VicidialLead, campaignId: string): LeadContext {
  return {
    ...lead,
    campaignId,
    firstName: clean(lead.firstName),
    middleInitial: clean(lead.middleInitial),
    lastName: clean(lead.lastName),
    phoneNumber: clean(lead.phoneNumber),
    alternatePhone: clean(lead.alternatePhone),
    email: clean(lead.email),
    displayName: [clean(lead.firstName), clean(lead.middleInitial), clean(lead.lastName)]
      .filter(Boolean)
      .join(" ") || `Lead ${lead.leadId}`,
    normalizedAddress: buildNormalizedAddress(lead),
  };
}
