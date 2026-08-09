import { createHash, randomUUID } from "node:crypto";
import type { ArtemisCallSession } from "@/lib/artemis-ai/types";
import { SAFE_DEFAULT_AI_POLICY } from "@/lib/artemis-ai/policy";
import type { ArtemisAgentSessionData } from "@/server/vicidial/session.server";

export function deriveCallSessionId(
  agentSessionId: string,
  callerCode: string | null,
  leadId: string | null,
) {
  const correlation = callerCode || leadId || "idle";
  return `call_${createHash("sha256").update(`${agentSessionId}:${correlation}`).digest("hex").slice(0, 24)}`;
}

export function buildCallSession(input: {
  agent: ArtemisAgentSessionData;
  leadId: string | null;
  callerCode: string | null;
  conferenceId: string | null;
}): ArtemisCallSession {
  const agentId = input.agent.user?.user ?? "unknown";
  const campaignId = input.agent.campaignId ?? "unknown";
  const callSessionId = deriveCallSessionId(
    `${agentId}:${campaignId}`,
    input.callerCode,
    input.leadId,
  );
  return {
    callSessionId,
    artemisAgentSessionId: input.agent.artemisSessionId,
    vicidialLeadId: input.leadId,
    artemisLeadId: input.leadId,
    agentId,
    salesRepDisplayName: input.agent.user?.fullName?.trim() || `Agent ${agentId}`,
    phoneExtension: input.agent.phoneStage?.phone.extension ?? "unknown",
    campaignId,
    conferenceId: input.conferenceId,
    callerCode: input.callerCode,
    agentChannelId: null,
    customerChannelId: null,
    asteriskUniqueIds: [],
    startedAt: input.agent.liveSession?.startedAt ?? input.agent.startedAt,
    ringingAt: null,
    answeredAt: null,
    endedAt: null,
    disposition: null,
    recordingId: null,
    transcriptId: randomUUID(),
    aiSessionId: null,
    policy: { ...SAFE_DEFAULT_AI_POLICY },
  };
}

export function buildObservedCallSession(input: {
  agentId: string;
  salesRepDisplayName?: string | null;
  phoneExtension: string;
  campaignId: string;
  conferenceId: string | null;
  callerCode: string | null;
  leadId: string | null;
  startedAt: string;
}): ArtemisCallSession {
  return {
    callSessionId: deriveCallSessionId(
      `${input.agentId}:${input.campaignId}`,
      input.callerCode,
      input.leadId,
    ),
    artemisAgentSessionId: `observer:${input.agentId}:${input.campaignId}`,
    vicidialLeadId: input.leadId,
    artemisLeadId: input.leadId,
    agentId: input.agentId,
    salesRepDisplayName: input.salesRepDisplayName?.trim() || `Agent ${input.agentId}`,
    phoneExtension: input.phoneExtension,
    campaignId: input.campaignId,
    conferenceId: input.conferenceId,
    callerCode: input.callerCode,
    agentChannelId: null,
    customerChannelId: null,
    asteriskUniqueIds: [],
    startedAt: input.startedAt,
    ringingAt: null,
    answeredAt: null,
    endedAt: null,
    disposition: null,
    recordingId: null,
    transcriptId: randomUUID(),
    aiSessionId: null,
    policy: { ...SAFE_DEFAULT_AI_POLICY },
  };
}
