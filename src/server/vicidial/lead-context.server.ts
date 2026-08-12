import type { ArtemisAgentSessionData } from "./session.server";
import type { LeadContext, VicidialLiveAgentState } from "@/lib/vicidial/types";
import { normalizeLeadContext } from "@/lib/vicidial/lead-context";
import { findCampaignIdForLeadId, findConfiguredServer, findLeadById, findLiveAgentState } from "./repositories.server";

export async function getLeadById(leadId: string, campaignId?: string): Promise<LeadContext | null> {
  if (!/^\d+$/.test(leadId)) return null;
  const [lead, resolvedCampaignId] = await Promise.all([
    findLeadById(leadId),
    findCampaignIdForLeadId(leadId),
  ]);
  if (campaignId && campaignId !== resolvedCampaignId) return null;
  return lead && resolvedCampaignId ? normalizeLeadContext(lead, resolvedCampaignId) : null;
}

/**
 * Resolves an active lead and then verifies that the live-agent identity did
 * not change during the record read. Never returns a context from call A after
 * VICIdial has moved the agent to call B.
 */
export async function getActiveLeadForAgentSession(
  agent: ArtemisAgentSessionData,
  observedLive?: VicidialLiveAgentState,
): Promise<{ live: VicidialLiveAgentState; leadContext: LeadContext | null }> {
  if (!agent.user || !agent.campaignId) throw new Error("No authenticated Artemis agent session");
  const server = await findConfiguredServer();
  if (!server) throw new Error("VICIdial server unavailable");
  const before = observedLive ?? await findLiveAgentState({ user: agent.user.user, serverIp: server.serverIp });
  if (!before) throw new Error("No live VICIdial agent session");
  if (!before.leadId) return { live: before, leadContext: null };
  const leadContext = await getLeadById(before.leadId, agent.campaignId);
  const after = await findLiveAgentState({ user: agent.user.user, serverIp: server.serverIp });
  if (!after || after.leadId !== before.leadId || after.callerId !== before.callerId)
    throw new Error("Active VICIdial lead changed; refresh context");
  if (!leadContext) throw new Error("Active VICIdial lead is unavailable");
  return { live: after, leadContext };
}
