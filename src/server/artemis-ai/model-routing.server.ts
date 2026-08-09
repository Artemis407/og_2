export type ArtemisModelFeature =
  | "realtimeVoice"
  | "transcription"
  | "liveCoaching"
  | "deepReasoning"
  | "postCallSummary"
  | "replayCoach"
  | "knowledgeAnswer";

export type ArtemisModelRouting = Record<ArtemisModelFeature, string>;

/**
 * Central model registry. Environment overrides are intentionally per workload:
 * realtime audio and transcription models are not interchangeable with Responses models.
 * Defaults track current official OpenAI model IDs; deployment must still verify account
 * availability with GET /v1/models before changing an existing production override.
 */
export function readArtemisModelRouting(): ArtemisModelRouting {
  const legacyReasoning = process.env["ARTEMIS_AI_MODEL"]?.trim();
  const legacySummary = process.env["ARTEMIS_AI_SUMMARY_MODEL"]?.trim();
  const legacyTranscription = process.env["ARTEMIS_AI_REALTIME_MODEL"]?.trim();
  return {
    realtimeVoice:
      process.env["ARTEMIS_MODEL_REALTIME_VOICE"]?.trim() ||
      process.env["ARTEMIS_AI_VOICE_MODEL"]?.trim() ||
      "gpt-realtime-2.1",
    transcription:
      process.env["ARTEMIS_MODEL_TRANSCRIPTION"]?.trim() ||
      legacyTranscription ||
      "gpt-transcribe",
    liveCoaching:
      process.env["ARTEMIS_MODEL_LIVE_COACHING"]?.trim() || legacyReasoning || "gpt-5.6-luna",
    deepReasoning:
      process.env["ARTEMIS_MODEL_DEEP_REASONING"]?.trim() || legacyReasoning || "gpt-5.6-sol",
    postCallSummary:
      process.env["ARTEMIS_MODEL_POST_CALL_SUMMARY"]?.trim() ||
      legacySummary ||
      "gpt-5.6-sol",
    replayCoach:
      process.env["ARTEMIS_MODEL_REPLAY_COACH"]?.trim() || legacyReasoning || "gpt-5.6-sol",
    knowledgeAnswer:
      process.env["ARTEMIS_MODEL_KNOWLEDGE_ANSWER"]?.trim() || legacyReasoning || "gpt-5.6-terra",
  };
}
