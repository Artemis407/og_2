import { ArtemisPremiumCalendar } from "@/components/admin/calendar/premium-calendar";
import { useVicidialSession } from "@/lib/vicidial/session-context";

export function CalendarWorkspace() {
  const { bootstrap } = useVicidialSession();
  const lead = bootstrap.runtime.lead;
  const campaignId = bootstrap.session?.campaign?.campaignId ?? null;
  const context = lead && campaignId ? {
    leadId: lead.leadId,
    name: [lead.firstName, lead.lastName].filter(Boolean).join(" ") || `Lead ${lead.leadId}`,
    email: lead.email,
    phone: lead.phoneNumber,
    address: [lead.address1, lead.city, lead.state, lead.postalCode].filter(Boolean).join(", ") || null,
    campaignId,
    assignedAgentId: bootstrap.session?.user.user ?? null,
  } : null;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3">
      <ArtemisPremiumCalendar key={context?.leadId ?? "no-lead"} surface="agent" leadContext={context} />
    </div>
  );
}
