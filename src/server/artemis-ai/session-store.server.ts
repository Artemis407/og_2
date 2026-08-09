import type {
  ArtemisCallSession,
  ArtemisFeaturePolicy,
  TranscriptUtterance,
} from "@/lib/artemis-ai/types";
import { resolveAiPolicy } from "@/lib/artemis-ai/policy";

type Runtime = { session: ArtemisCallSession; utterances: TranscriptUtterance[] };
const root = globalThis as typeof globalThis & {
  __artemisAiSessions?: Map<string, Runtime>;
  __artemisAiAgentPolicies?: Map<string, ArtemisFeaturePolicy>;
};
const sessions = (root.__artemisAiSessions ??= new Map());
const agentPolicies = (root.__artemisAiAgentPolicies ??= new Map());

function policyKey(session: ArtemisCallSession) {
  return `${session.agentId}:${session.campaignId}`;
}

export function upsertCallSession(session: ArtemisCallSession): Runtime {
  const existing = sessions.get(session.callSessionId);
  if (existing) {
    existing.session = { ...existing.session, ...session, policy: existing.session.policy };
    return existing;
  }
  const inherited = agentPolicies.get(policyKey(session));
  const runtime = {
    session: {
      ...session,
      policy: inherited ? resolveAiPolicy(session.policy, inherited) : session.policy,
    },
    utterances: [],
  };
  sessions.set(session.callSessionId, runtime);
  return runtime;
}

export function getCallRuntime(callSessionId: string) {
  return sessions.get(callSessionId) ?? null;
}

export function updateCallPolicy(callSessionId: string, patch: Partial<ArtemisFeaturePolicy>) {
  const runtime = sessions.get(callSessionId);
  if (!runtime) throw new Error("Unknown call session");
  runtime.session.policy = resolveAiPolicy(runtime.session.policy, {
    ...patch,
    source: "agent",
    ...(patch.transcription === true ? { consent: "granted" as const } : {}),
  });
  agentPolicies.set(policyKey(runtime.session), runtime.session.policy);
  return runtime.session.policy;
}

export function ingestUtterance(utterance: TranscriptUtterance) {
  const runtime = sessions.get(utterance.callSessionId);
  if (!runtime) throw new Error("Unknown call session");
  if (!runtime.session.policy.transcription) throw new Error("Transcription is disabled by policy");
  const index = runtime.utterances.findIndex(
    (item: TranscriptUtterance) => item.utteranceId === utterance.utteranceId,
  );
  if (index >= 0) runtime.utterances[index] = utterance;
  else runtime.utterances.push(utterance);
  if (runtime.utterances.length > 2_000)
    runtime.utterances.splice(0, runtime.utterances.length - 2_000);
}
