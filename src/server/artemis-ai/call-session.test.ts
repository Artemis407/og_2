import { describe, expect, it } from "vitest";
import { buildCallSession, deriveCallSessionId } from "./call-session.server";

describe("canonical CallSession", () => {
  it("is stable for an agent session and VICIdial caller code", () => {
    expect(deriveCallSessionId("agent-session", "V123", "40")).toBe(
      deriveCallSessionId("agent-session", "V123", "40"),
    );
    expect(deriveCallSessionId("agent-session", "V123", "40")).not.toBe(
      deriveCallSessionId("agent-session", "V124", "40"),
    );
  });
  it("never uses phone number as call identity", () => {
    const session = buildCallSession({
      agent: {
        artemisSessionId: "session-a",
        startedAt: new Date().toISOString(),
        campaignId: "3333",
        phoneStage: {
          verifiedAt: new Date().toISOString(),
          phone: {
            extension: "1001",
            phoneLogin: "1001",
            dialplanNumber: null,
            voicemailId: null,
            serverIp: "127.0.0.1",
            active: true,
            protocol: "PJSIP",
            autoAssigned: true,
          },
        },
        user: {
          user: "6666",
          userId: "1",
          fullName: "Agent",
          active: true,
          userGroupId: "AGENTS",
          userLevel: 1,
          permissions: {},
          hasPhoneLogin: true,
          phoneLogin: "1001",
        },
        liveSession: null,
      },
      leadId: "40",
      callerCode: "V809",
      conferenceId: "9600000",
    });
    expect(session.callSessionId).toMatch(/^call_[a-f0-9]{24}$/);
    expect(session.vicidialLeadId).toBe("40");
    expect(session.policy.transcription).toBe(false);
  });
});
