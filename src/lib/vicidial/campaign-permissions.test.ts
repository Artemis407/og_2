import { describe, expect, it } from "vitest";

import {
  hasAllCampaignsSentinel,
  isCampaignAllowedByUserGroup,
  parseAllowedCampaigns,
} from "./campaign-permissions";

describe("VICIdial allowed_campaigns parsing", () => {
  it("treats the live ADMIN value ' -ALL-CAMPAIGNS- - - ' as all campaigns", () => {
    const allowed = parseAllowedCampaigns(" -ALL-CAMPAIGNS- - - ");
    expect(allowed).toEqual(["-ALL-CAMPAIGNS-"]);
    expect(hasAllCampaignsSentinel(allowed)).toBe(true);
    expect(isCampaignAllowedByUserGroup(allowed, "Test")).toBe(true);
    expect(isCampaignAllowedByUserGroup(allowed, "3333")).toBe(true);
  });

  it("still honours explicit campaign-id lists", () => {
    const allowed = parseAllowedCampaigns(" Test - 3333 - ");
    expect(allowed).toEqual(["Test", "3333"]);
    expect(isCampaignAllowedByUserGroup(allowed, "Test")).toBe(true);
    expect(isCampaignAllowedByUserGroup(allowed, "OTHER")).toBe(false);
  });

  it("treats an empty/padding-only value as unrestricted", () => {
    const allowed = parseAllowedCampaigns(" - - ");
    expect(allowed).toEqual([]);
    expect(isCampaignAllowedByUserGroup(allowed, "Test")).toBe(true);
  });
});
