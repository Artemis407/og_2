import type { ArtemisOrbState } from "./types";

export function voiceTransition(
  eventType: string,
  current: ArtemisOrbState,
  muted: boolean,
): { state: ArtemisOrbState; cancelResponse: boolean } | null {
  if (eventType === "input_audio_buffer.speech_started")
    return { state: current === "SPEAKING" ? "INTERRUPTED" : "LISTENING", cancelResponse: current === "SPEAKING" };
  if (eventType === "response.created") return { state: "THINKING", cancelResponse: false };
  if (eventType === "response.output_audio.delta" || eventType === "response.output_audio_transcript.delta")
    return { state: "SPEAKING", cancelResponse: false };
  if (eventType === "response.done") return { state: muted ? "MUTED" : "LISTENING", cancelResponse: false };
  if (eventType === "error") return { state: "DEGRADED", cancelResponse: false };
  return null;
}
