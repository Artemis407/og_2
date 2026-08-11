import { describe, expect, it } from "vitest";

import { hasArtemisPermission, type ArtemisUserSession } from "./session.server";

const session = (permissions: ArtemisUserSession["permissions"]): ArtemisUserSession => ({
  sessionId: "session-1",
  userId: "user-1",
  email: "user@example.test",
  displayName: "Artemis User",
  role: "standard_user",
  permissions,
  emailVerified: true,
  startedAt: "2026-08-11T00:00:00.000Z",
});

describe("canonical Command Center permission", () => {
  it("allows an explicitly granted person session", () => {
    expect(hasArtemisPermission(session(["cockpit.access", "command_center.access"]), "command_center.access")).toBe(true);
  });

  it("denies normal agents and unauthenticated requests", () => {
    expect(hasArtemisPermission(session(["cockpit.access"]), "command_center.access")).toBe(false);
    expect(hasArtemisPermission(null, "command_center.access")).toBe(false);
  });
});
