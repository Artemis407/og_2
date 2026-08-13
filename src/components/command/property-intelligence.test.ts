import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("src/components/command/widgets.tsx", "utf8");

describe("Command Center Property Intelligence", () => {
  it("shares the Cockpit Maps JavaScript SDK renderer without an Embed API iframe", () => {
    expect(source).toContain('import { PropertyMap } from "@/components/dialer/property-map"');
    expect(source).toContain("<PropertyMap");
    expect(source).toContain("<StreetViewPanel");
    expect(source).toContain("<AddressAutocomplete");
    expect(source).toContain("onZoomChange={setZoom}");
    expect(source).not.toContain("google.com/maps/embed");
    expect(source).not.toContain("<iframe");
  });

  it("keeps the shared key, geocoding, U.S. overview, satellite mode, and failure UI", () => {
    expect(source).toContain("ensureMapsKey()");
    expect(source).toContain("geocodeAddress(address)");
    expect(source).toContain('formattedAddress: "United States"');
    expect(source).toContain("lat: 39.8283");
    expect(source).toContain("lng: -98.5795");
    expect(source).toContain("COMMAND_CENTER_DEFAULT_ZOOM = 4");
    expect(source).toContain('useState<"satellite" | "map" | "street">("satellite")');
    expect(source).toContain("Google Maps could not render this property");
  });
});
