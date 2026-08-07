import type { PropertyIntel } from "./data";
import type { SelectedProperty } from "./google-maps";

/**
 * Demonstration property intelligence.
 * Google Maps does NOT provide ownership, valuation, parcel, or building
 * records. These values are deterministically derived from the selected
 * coordinates purely so the cockpit reads realistically. Replace with a
 * dedicated property-data provider (called server-side) later.
 */
export type PropertyIntelExtended = PropertyIntel & {
  parcelNumber: string;
  solarSuitability: string;
  poolVisible: string;
};

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const ROOFS = ["Concrete tile", "Asphalt shingle", "Clay tile", "Metal standing seam", "Flat foam"];
const SOLAR = [
  "Excellent — 5.9 kWh/m²/day",
  "Strong — 5.4 kWh/m²/day",
  "Moderate — 4.6 kWh/m²/day",
];

export function deriveIntel(
  base: PropertyIntel,
  selected: SelectedProperty | null,
): PropertyIntelExtended {
  if (!selected) {
    return {
      ...base,
      parcelNumber: "APN 301-45-118",
      solarSuitability: SOLAR[0]!,
      poolVisible: "Yes — in-ground, screened",
    };
  }

  const seed = hash(`${selected.lat.toFixed(5)},${selected.lng.toFixed(5)}`);
  const lot = 5200 + (seed % 9800);
  const living = 1320 + (seed % 2600);
  const year = 1968 + (seed % 56);
  const value = 285000 + (seed % 720000);

  return {
    lotSize: `${lot.toLocaleString()} sq ft`,
    livingArea: `${living.toLocaleString()} sq ft`,
    yearBuilt: String(year),
    roofType: ROOFS[seed % ROOFS.length]!,
    hoa: seed % 3 === 0 ? "No" : "Yes — community association",
    estimatedValue: `$${value.toLocaleString()}`,
    parcelNumber: `APN ${100 + (seed % 800)}-${10 + (seed % 89)}-${100 + (seed % 899)}`,
    solarSuitability: SOLAR[seed % SOLAR.length]!,
    poolVisible: seed % 2 === 0 ? "Yes — in-ground detected" : "No pool detected",
  };
}

/**
 * Production placeholder. Ownership, valuation, parcel, roof, and solar records
 * are NOT provided by Google Maps and have no backend provider yet, so the
 * authenticated cockpit reports them as unavailable instead of deriving values.
 */
export const UNAVAILABLE_INTEL: PropertyIntelExtended = {
  lotSize: "Not available",
  livingArea: "Not available",
  yearBuilt: "Not available",
  roofType: "Not available",
  hoa: "Not available",
  estimatedValue: "Not available",
  parcelNumber: "Not available",
  solarSuitability: "Not available",
  poolVisible: "Not available",
};
