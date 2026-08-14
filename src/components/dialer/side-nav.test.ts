import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  ArtemisLogo,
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

  it("renders the official transparent logo without animation by default", () => {
    const markup = renderToStaticMarkup(createElement(ArtemisLogo));

    expect(markup).toContain('src="/brand/artemis-logo-premium-transparent.png"');
    expect(markup).toContain("object-contain");
    expect(markup).not.toContain("artemis-login-logo-shimmer");
  });

  it("adds the shimmer only when a login surface opts into it", () => {
    const markup = renderToStaticMarkup(createElement(ArtemisLogo, { shimmer: true }));

    expect(markup).toContain("artemis-login-logo-shimmer");
  });
});
