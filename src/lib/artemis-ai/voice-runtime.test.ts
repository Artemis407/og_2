import { describe, expect, it } from "vitest";
import { voiceTransition } from "./voice-runtime";

describe("Artemis Voice realtime state", () => {
  it("uses real speech-start to interrupt active output", () => {
    expect(voiceTransition("input_audio_buffer.speech_started", "SPEAKING", false)).toEqual({
      state: "INTERRUPTED",
      cancelResponse: true,
    });
  });
  it("returns to muted without pretending to listen", () => {
    expect(voiceTransition("response.done", "SPEAKING", true)?.state).toBe("MUTED");
  });
  it("degrades independently on realtime failure", () => {
    expect(voiceTransition("error", "LISTENING", false)?.state).toBe("DEGRADED");
  });
});
