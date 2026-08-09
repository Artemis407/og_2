import { describe, expect, it } from "vitest";
import { resolveAiPolicy, SAFE_DEFAULT_AI_POLICY } from "./policy";

describe("Artemis AI policy precedence", () => {
  it("keeps privacy-safe defaults", () => {
    expect(SAFE_DEFAULT_AI_POLICY.transcription).toBe(false);
    expect(SAFE_DEFAULT_AI_POLICY.recording).toBe(false);
  });
  it("applies organization, campaign, agent, then call overrides", () => {
    const result = resolveAiPolicy(
      { transcription: true, source: "organization" },
      { transcription: false, source: "campaign" },
      { whisperCoaching: true, source: "agent" },
      { transcription: true, source: "call", consent: "granted" },
    );
    expect(result.transcription).toBe(true);
    expect(result.whisperCoaching).toBe(true);
    expect(result.source).toBe("call");
    expect(result.consent).toBe("granted");
  });
});
