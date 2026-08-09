export const ARTEMIS_REALTIME_VOICES = [
  "marin", "cedar", "alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse",
] as const;

export type ArtemisRealtimeVoice = (typeof ARTEMIS_REALTIME_VOICES)[number];

export function isArtemisRealtimeVoice(value: string): value is ArtemisRealtimeVoice {
  return (ARTEMIS_REALTIME_VOICES as readonly string[]).includes(value);
}
