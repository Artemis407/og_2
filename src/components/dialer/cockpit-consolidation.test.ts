import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const shell = readFileSync(new URL("./cockpit-shell.tsx", import.meta.url), "utf8");
const phone = readFileSync(new URL("./vicidial-webphone.tsx", import.meta.url), "utf8");
const center = readFileSync(new URL("./center-tabs.tsx", import.meta.url), "utf8");
const rail = readFileSync(new URL("./right-rail.tsx", import.meta.url), "utf8");
const status = readFileSync(new URL("./status-bar.tsx", import.meta.url), "utf8");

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

  it("balances the property hero so lower panels need minimal scrolling", () => {
    expect(shell).toContain("h-[500px] min-h-[500px] max-h-[500px]");
    expect(shell).not.toContain("min-h-[650px]");
  });

  it("connects every View Calendar action to the shared Cockpit workspace", () => {
    expect(shell).toContain('onOpenCalendar={() => setWorkspace("calendar")}');
    expect(rail).toContain("onClick={onOpenCalendar}");
    expect(status).toContain("onClick={onOpenCalendar}");
    expect(rail).not.toContain('openComingSoon(\n                  "Team Calendar"');
    expect(status).not.toContain('"Team Calendar"');
  });
});
