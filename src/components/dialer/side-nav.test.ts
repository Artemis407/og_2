import { describe, expect, it } from "vitest";

import {
  cockpitNavigationItems,
  preserveCockpitRuntimeOnCommandCenterNavigation,
} from "./side-nav";

describe("Cockpit Command Center navigation authorization", () => {
  it("shows Command Center only when canonical permission was granted", () => {
    expect(cockpitNavigationItems(true).map((item) => item.id)).toContain("command-center");
    expect(cockpitNavigationItems(false).map((item) => item.id)).not.toContain("command-center");
  });

  it("routes the authorized item to the protected Command Center route", () => {
    expect(cockpitNavigationItems(true).find((item) => item.id === "command-center")?.to).toBe("/command-center");
  });

  it("exposes the shared Calendar and Tasks workspaces in the Cockpit", () => {
    const items = cockpitNavigationItems(true);
    expect(items.map((item) => item.id)).toEqual(expect.arrayContaining(["calendar", "tasks"]));
    expect(items.find((item) => item.id === "calendar")?.to).toBeUndefined();
    expect(items.find((item) => item.id === "tasks")?.to).toBeUndefined();
  });

  it("preserves the mounted Cockpit whenever a VICIdial live session is active", () => {
    expect(preserveCockpitRuntimeOnCommandCenterNavigation(true)).toBe(true);
    expect(preserveCockpitRuntimeOnCommandCenterNavigation(false)).toBe(false);
  });
});
