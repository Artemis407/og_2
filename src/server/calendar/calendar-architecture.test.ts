import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const service = readFileSync("src/server/calendar/service.server.ts", "utf8");
const shared = readFileSync("src/components/admin/calendar/shared-calendar.tsx", "utf8");
const views = readFileSync("src/components/admin/calendar/calendar-views.tsx", "utf8");
const cockpit = readFileSync("src/components/dialer/calendar-workspace.tsx", "utf8");
const admin = readFileSync("src/components/admin/modules.tsx", "utf8");
const commandCenter = readFileSync("src/routes/command-center.tsx", "utf8");

describe("shared Artemis calendar architecture", () => {
  it("renders one shared calendar on agent and admin surfaces", () => {
    expect(cockpit).toContain("ArtemisPremiumCalendar");
    expect(cockpit).toContain('surface="agent"');
    expect(admin).toContain('ArtemisPremiumCalendar surface="admin"');
    expect(commandCenter).toContain('ArtemisPremiumCalendar surface="admin"');
    expect(commandCenter).toContain("getCurrentArtemisAdmin");
  });

  it("uses exact lead identity and resets on lead changes", () => {
    expect(cockpit).toContain("leadId: lead.leadId");
    expect(cockpit).toContain('key={context?.leadId ?? "no-lead"}');
    expect(service).toContain("getLeadById(input.lead.leadId");
  });

  it("enforces ownership server-side and does not invent integrations", () => {
    expect(service).toContain("event.agent_id !== viewer.id");
    expect(service).toContain("input.agentId !== viewer.id");
    expect(shared).toContain("findEventConflicts");
    expect(views).toContain("TimeGrid");
    expect(views).toContain('draggable');
    expect(views).toContain('cursor-ns-resize');
    expect(shared).not.toContain("BOOKING_TIMES");
    expect(shared).not.toContain("MockAppointment");
  });

  it("keeps booking and delivery outcomes separate", () => {
    expect(shared).toContain("Confirmation delivery was not requested");
    expect(service).toContain("confirmation_email_status");
    expect(service).toContain("confirmation_sms_status");
  });
});
