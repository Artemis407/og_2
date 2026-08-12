import { describe, expect, it } from "vitest";
import { BASELINE_ARTEMIS_USER_PERMISSIONS } from "./auth.server";

describe("baseline Artemis user provisioning", () => {
  it("grants workspaces without administrative authority", () => {
    expect(BASELINE_ARTEMIS_USER_PERMISSIONS).toEqual(["cockpit.access", "command_center.access", "calendar.manage", "tasks.manage"]);
    expect(BASELINE_ARTEMIS_USER_PERMISSIONS).not.toContain("users.manage");
  });
});
