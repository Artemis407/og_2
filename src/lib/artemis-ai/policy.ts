import type { ArtemisFeaturePolicy } from "./types";

export const SAFE_DEFAULT_AI_POLICY: ArtemisFeaturePolicy = {
  transcription: false,
  whisperCoaching: false,
  objectionDna: false,
  momentumMeter: false,
  recording: false,
  aiSummary: true,
  replayCoach: false,
  source: "default",
  consent: "unknown",
};

/** Higher-precedence values override lower-precedence values explicitly. */
export function resolveAiPolicy(
  ...layers: Array<Partial<ArtemisFeaturePolicy> | null | undefined>
): ArtemisFeaturePolicy {
  return layers.reduce<ArtemisFeaturePolicy>(
    (resolved, layer) => (layer ? { ...resolved, ...layer } : resolved),
    { ...SAFE_DEFAULT_AI_POLICY },
  );
}
