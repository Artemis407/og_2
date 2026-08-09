import { readAgentSession } from "@/server/vicidial/session.server";
import { findConfiguredServer, findLiveAgentState } from "@/server/vicidial/repositories.server";
import { buildCallSession } from "./call-session.server";

export async function requireAiCallContext() {
  const agent = await readAgentSession();
  if (!agent?.user || !agent.campaignId) throw new Error("No authenticated Artemis agent session");
  const server = await findConfiguredServer();
  if (!server) throw new Error("VICIdial server unavailable");
  const live = await findLiveAgentState({ user: agent.user.user, serverIp: server.serverIp });
  if (!live) throw new Error("No live VICIdial agent session");
  return {
    agent,
    live,
    callSession: buildCallSession({
      agent,
      leadId: live.leadId,
      callerCode: live.callerId,
      conferenceId: live.confExten,
    }),
  };
}
