import { describe, expect, it } from "vitest";
import { formatUsPhone, mapAgentStatus, normalizeUsDialNumber, vicidialLeadToCockpitLead } from "./runtime";

describe("VICIdial runtime mapping", () => {
  it("maps the selected lead into the Artemis contact model", () => {
    const result = vicidialLeadToCockpitLead({ leadId: "37", listId: "90001", firstName: "CRISTAL", lastName: "DOMINGUEZ", phoneNumber: "2393397405", address1: "20 Oakdale Street", city: "Windermere", state: "FL", postalCode: "34786", status: "INCALL", comments: null, email: null, sourceId: "CPDTEST0001", vendorLeadCode: null });
    expect(result.name).toBe("CRISTAL DOMINGUEZ");
    expect(result.phone).toBe("239-339-7405");
    expect(result.address).toContain("20 Oakdale Street");
  });
  it("maps agent lifecycle states", () => {
    expect(mapAgentStatus("READY")).toBe("ready");
    expect(mapAgentStatus("INCALL")).toBe("incall");
    expect(mapAgentStatus("DISPO")).toBe("wrapup");
  });
  it("normalizes US phone display", () => expect(formatUsPhone("12393397405")).toBe("239-339-7405"));
  it("validates manual dial requests", () => {
    expect(normalizeUsDialNumber("1 (239) 339-7405")).toBe("2393397405");
    expect(normalizeUsDialNumber("911")).toBeNull();
  });
});
