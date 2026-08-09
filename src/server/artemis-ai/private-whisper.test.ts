import { describe, expect, it } from "vitest";
import { DisabledAgentOnlyWhisper } from "./private-whisper.server";

describe("private whisper fail-closed adapter", () => {
  it("cannot inject audio before customer isolation is proven", async () => {
    const output = new DisabledAgentOnlyWhisper();
    expect(output.enabled).toBe(false);
    expect(output.customerAudible).toBe(false);
    await expect(output.speak({ callSessionId: "call-1", agentChannelId: "agent-1", audio: (async function* () {})() })).rejects.toThrow(/not enabled/i);
  });
});
