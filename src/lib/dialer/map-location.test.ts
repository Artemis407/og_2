import { describe, expect, it } from "vitest";
import { DEFAULT_MAP_CAMERA, DEFAULT_MAP_LOCATION, defaultZoomForLocation, resolveMapDisplayLocation } from "./map-location";

describe("Cockpit map location", () => {
  it("uses the configured San Juan satellite fallback with no lead", () => {
    expect(resolveMapDisplayLocation({ hasActiveLead: false, status: "no_lead", leadLocation: null })).toBe(DEFAULT_MAP_LOCATION);
    expect(DEFAULT_MAP_LOCATION.formattedAddress).toBe("San Juan, Puerto Rico");
    expect(defaultZoomForLocation(DEFAULT_MAP_LOCATION)).toBe(DEFAULT_MAP_CAMERA.zoom);
  });

  it("uses a resolved lead and clears stale locations during transitions", () => {
    const lead = { placeId: "lead", formattedAddress: "1 Lead St", lat: 1, lng: 2, city: "", state: "", zip: "" };
    expect(resolveMapDisplayLocation({ hasActiveLead: true, status: "resolved", leadLocation: lead })).toBe(lead);
    expect(resolveMapDisplayLocation({ hasActiveLead: true, status: "geocoding", leadLocation: DEFAULT_MAP_LOCATION })).toBeNull();
    expect(resolveMapDisplayLocation({ hasActiveLead: true, status: "no_address", leadLocation: null })).toBeNull();
  });
});
