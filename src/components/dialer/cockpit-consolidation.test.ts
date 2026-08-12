import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const shell = readFileSync(new URL("./cockpit-shell.tsx", import.meta.url), "utf8");
const phone = readFileSync(new URL("./vicidial-webphone.tsx", import.meta.url), "utf8");
const center = readFileSync(new URL("./center-tabs.tsx", import.meta.url), "utf8");

describe("Cockpit consolidation architecture", () => {
  it("renders the existing shared Calendar and Task Management in full workspaces", () => {
    expect(shell).toContain('<ArtemisPremiumCalendar surface="admin" />');
    expect(shell).toContain("<TaskProvider><ManagementTasks /></TaskProvider>");
  });

  it("keeps the embedded customer Calendar", () => {
    expect(center).toContain('<TabsContent value="Calendar"');
    expect(center).toContain("<CalendarWorkspace />");
  });

  it("combines identity, microphone action and utilities in the phone container", () => {
    expect(phone).toContain("<VicidialSessionStrip />");
    expect(phone).toContain("Enable microphone for calls");
    expect(phone).toContain("Keypad");
    expect(phone).toContain("Diagnostics");
  });

  it("gives the customer/property workspace a tall desktop minimum", () => {
    expect(shell).toContain("min-h-[650px]");
  });
});
