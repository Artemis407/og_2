import { describe, expect, it } from "vitest";

import { PUBLIC_NAV } from "./nav";
import { aiAppointmentSetterPage } from "./pages/ai-appointment-setter";
import { aiVoiceAgentPage } from "./pages/ai-voice-agent";

describe("public Artemis marketing architecture", () => {
  it("publishes unique, reusable page definitions for both AI products", () => {
    const pages = [aiVoiceAgentPage, aiAppointmentSetterPage];

    expect(pages.map((page) => page.path)).toEqual(["/ai-voice-agent", "/ai-appointment-setter"]);
    for (const page of pages) {
      expect(page.seo.title).toBeTruthy();
      expect(page.seo.description).toBeTruthy();
      const narratives = [
        page.primer,
        ...(page.narratives ?? []),
        ...(page.workflowNarratives ?? []),
      ].filter((section) => section !== undefined);
      expect(new Set(narratives.map((section) => section.id)).size).toBe(narratives.length);
    }
  });

  it("exposes every shipped product through public navigation", () => {
    const destinations = PUBLIC_NAV.flatMap((group) => group.items ?? [])
      .filter((item) => item.available)
      .map((item) => item.to);

    expect(destinations).toContain("/auto-dialer");
    expect(destinations).toContain("/ai-voice-agent");
    expect(destinations).toContain("/ai-appointment-setter");
    expect(destinations).not.toContain("/call-center-dialer");
  });

  it("keeps unfinished public navigation destinations non-interactive", () => {
    const unfinished = PUBLIC_NAV.flatMap((group) => group.items ?? []).filter(
      (item) => !item.available,
    );

    expect(unfinished.length).toBeGreaterThan(0);
    expect(unfinished.every((item) => item.to === undefined)).toBe(true);
  });
});
