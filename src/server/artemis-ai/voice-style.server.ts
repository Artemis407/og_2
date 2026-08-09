export type ArtemisVoiceStyle = "whisper_coach" | "soft_conversational";

export const WHISPER_COACH_INSTRUCTIONS = [
  "Keep the same intelligence, warmth, helpfulness, and conversational capability.",
  "Deliver every spoken response softly and quietly, with low vocal energy and an intimate near-whisper character, like a private coach speaking in the representative's ear.",
  "Never project, announce, perform, or sound as though speaking across a room. Avoid dramatic emphasis and energetic crescendos.",
  "Remain calm, warm, restrained, conversational, and naturally paced.",
  "Maintain crisp intelligibility and natural cadence; do not become so breathy or faint that comprehension suffers.",
].join(" ");

export function readVoiceStyleConfig() {
  const rawStyle = process.env["ARTEMIS_VOICE_STYLE"]?.trim();
  const style: ArtemisVoiceStyle =
    rawStyle === "soft_conversational" ? "soft_conversational" : "whisper_coach";
  const rawGain = Number(process.env["ARTEMIS_VOICE_OUTPUT_GAIN"] ?? "0.78");
  return {
    style,
    outputGain: Number.isFinite(rawGain) ? Math.max(0.25, Math.min(1, rawGain)) : 0.78,
    instructions:
      style === "whisper_coach"
        ? WHISPER_COACH_INSTRUCTIONS
        : "Speak softly, warmly, conversationally, and with restrained vocal energy while remaining fully intelligible.",
  };
}

