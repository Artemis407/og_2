import { buildObservedCallSession } from "./call-session.server";
import { getCallRuntime, upsertCallSession } from "./session-store.server";
import { findAgentIdentity, findConfiguredServer, findLiveAgentState } from "@/server/vicidial/repositories.server";

export async function getMediaCallContext() {
  const agentId = process.env["ARTEMIS_MEDIA_AGENT_ID"] || "";
  const campaignId = process.env["ARTEMIS_MEDIA_CAMPAIGN_ID"] || "";
  const phoneExtension = process.env["ARTEMIS_MEDIA_PHONE_EXTENSION"] || "";
  if (!agentId || !campaignId || !phoneExtension) throw new Error("Media scope is not configured");
  const server = await findConfiguredServer();
  if (!server) throw new Error("VICIdial server unavailable");
  const live = await findLiveAgentState({ user: agentId, serverIp: server.serverIp });
  if (!live || live.campaignId !== campaignId || live.extension !== phoneExtension) {
    return { eligible: false as const, reason: "NO_SCOPED_AGENT" };
  }
  const identity = await findAgentIdentity(agentId).catch(() => null);
  const callSession = buildObservedCallSession({
    agentId,
    salesRepDisplayName: identity?.fullName,
    phoneExtension,
    campaignId,
    conferenceId: live.confExten,
    callerCode: live.callerId,
    leadId: live.leadId,
    startedAt: live.lastUpdateAt || new Date().toISOString(),
  });
  upsertCallSession(callSession);
  const runtime = getCallRuntime(callSession.callSessionId)!;
  const eligible = live.status === "INCALL" && Boolean(live.callerId) && Boolean(live.leadId);
  return {
    eligible,
    reason: eligible ? null : "CALL_NOT_CONNECTED",
    callSession: runtime.session,
    liveStatus: live.status,
  } as const;
}
