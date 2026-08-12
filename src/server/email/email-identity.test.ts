import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/vicidial/session.server", () => ({
  readAgentSession: async () => ({ user: { user: "agent-david", fullName: "Agent David" } }),
}));
vi.mock("@/server/vicidial/admin-session.server", () => ({
  readAdminSession: async () => ({ user: "admin-david", fullName: "Admin David", userLevel: 9 }),
}));

import { requireEmailOwner } from "./identity.server";

describe("email surface identity isolation", () => {
  it("uses the agent mailbox on /email even when an admin cookie also exists", async () => {
    await expect(requireEmailOwner("agent")).resolves.toMatchObject({
      key: "agent:agent-david",
      kind: "agent",
    });
  });

  it("uses the admin mailbox on /admin/email even when an agent cookie also exists", async () => {
    await expect(requireEmailOwner("admin")).resolves.toMatchObject({
      key: "admin:admin-david",
      kind: "admin",
    });
  });
});
