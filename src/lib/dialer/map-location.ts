import type { SelectedProperty } from "./google-maps";

/** Neutral Cockpit map location while VICIdial has not supplied a lead. */
export const DEFAULT_MAP_LOCATION: SelectedProperty = Object.freeze({
  placeId: null,
  formattedAddress: "San Juan, Puerto Rico",
  lat: 18.4655,
  lng: -66.1057,
  city: "San Juan",
  state: "Puerto Rico",
  zip: "",
});

export const DEFAULT_MAP_CAMERA = Object.freeze({
  center: Object.freeze({ lat: DEFAULT_MAP_LOCATION.lat, lng: DEFAULT_MAP_LOCATION.lng }),
  zoom: 11,
});

export const PROPERTY_MAP_DEFAULT_ZOOM = 19;

export function defaultZoomForLocation(location: SelectedProperty | null): number {
  return location === DEFAULT_MAP_LOCATION ? DEFAULT_MAP_CAMERA.zoom : PROPERTY_MAP_DEFAULT_ZOOM;
}

export type LeadMapLocationStatus =
  | "no_lead"
  | "no_address"
  | "lead_loaded"
  | "geocoding"
  | "resolved"
  | "geocode_failed";

/** Never retain a previous customer's location while a new lead resolves. */
export function resolveMapDisplayLocation({
  hasActiveLead,
  status,
  leadLocation,
}: {
  hasActiveLead: boolean;
  status: LeadMapLocationStatus;
  leadLocation: SelectedProperty | null;
}): SelectedProperty | null {
  if (!hasActiveLead) return DEFAULT_MAP_LOCATION;
  if (status === "resolved" && leadLocation) return leadLocation;
  return null;
}
