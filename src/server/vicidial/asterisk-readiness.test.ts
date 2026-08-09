import { describe, expect, it } from "vitest";
import { classifyAgentChannel } from "./asterisk-readiness.server";

describe("agent conference readiness", () => {
  it("does not treat a ringing endpoint as campaign-ready", () => {
    expect(classifyAgentChannel([{ name: "PJSIP/1001-a", state: "Ringing" }], "1001", "9600000")).toBe("RINGING");
  });

  it("requires the requested endpoint to be Up in the requested ConfBridge", () => {
    expect(classifyAgentChannel([{ name: "PJSIP/1001-a", state: "Up", dialplan: { app_name: "ConfBridge", app_data: "9600000,vici_agent_bridge,vici_agent_user" } }], "1001", "9600000")).toBe("CONNECTED");
  });

  it("rejects another conference or endpoint", () => {
    expect(classifyAgentChannel([{ name: "PJSIP/1002-a", state: "Up", dialplan: { app_name: "ConfBridge", app_data: "9600000" } }, { name: "PJSIP/1001-b", state: "Up", dialplan: { app_name: "ConfBridge", app_data: "9600001" } }], "1001", "9600000")).toBe("RINGING");
  });
});
