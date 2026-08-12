import { describe, expect, it } from "vitest";

import { isCanonicalAdministrator } from "./auth.server";
import type { ArtemisPermission } from "./session.server";

const session = {
  sessionId: "00000000-0000-4000-8000-000000000001" as const,
  userId: "user-1",
  email: "admin@example.com",
  displayName: "Admin",
  role: "super_admin" as const,
  permissions: ["cockpit.access", "command_center.access"] as ArtemisPermission[],
  emailVerified: true,
  startedAt: "2026-08-12T00:00:00.000Z",
};

describe("canonical administrator sign-in", () => {
  it("requires both the super-admin role and Command Center permission", () => {
    expect(isCanonicalAdministrator({ ...session, permissions: [...session.permissions] })).toBe(true);
    expect(isCanonicalAdministrator({ ...session, role: "standard_user" })).toBe(false);
    expect(isCanonicalAdministrator({ ...session, permissions: ["cockpit.access"] as ArtemisPermission[] })).toBe(false);
  });
});
