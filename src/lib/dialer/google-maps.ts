/**
 * googleMapsService
 * ------------------------------------------------------------------
 * Thin wrapper around the Google Maps JavaScript SDK (Maps, Places,
 * Geocoding, Street View). The browser only ever loads the
 * domain-restricted publishable key from VITE_GOOGLE_MAPS_API_KEY.
 *
 * Property ownership / valuation / parcel data is NOT provided by Google.
 * Those fields are derived demo values until a dedicated property-data
 * provider is wired in behind the Artemis backend.
 */
import { Loader } from "@googlemaps/js-api-loader";

export const MAPS_KEY = (import.meta.env["VITE_GOOGLE_MAPS_API_KEY"] as string | undefined)?.trim();

export function hasGoogleMaps() {
  return Boolean(MAPS_KEY);
}

export type SelectedProperty = {
  placeId: string | null;
  formattedAddress: string;
  lat: number;
  lng: number;
  city: string;
  state: string;
  zip: string;
};

export type AddressSuggestion = {
  placeId: string;
  primary: string;
  secondary: string;
  full: string;
};

let loader: Loader | null = null;

function getLoader() {
  if (!MAPS_KEY) throw new Error("Google Maps API key is not configured");
  loader ??= new Loader({ apiKey: MAPS_KEY, version: "weekly" });
  return loader;
}

export async function loadMapsLibrary() {
  return (await getLoader().importLibrary("maps")) as google.maps.MapsLibrary;
}

export async function loadPlacesLibrary() {
  return (await getLoader().importLibrary("places")) as google.maps.PlacesLibrary;
}

export async function loadStreetViewLibrary() {
  return (await getLoader().importLibrary("streetView")) as google.maps.StreetViewLibrary;
}

export async function loadCoreLibrary() {
  return (await getLoader().importLibrary("core")) as google.maps.CoreLibrary;
}

/* ---------------- session token (per autocomplete session) ---------------- */

let sessionToken: google.maps.places.AutocompleteSessionToken | null = null;

export async function newAutocompleteSession() {
  const { AutocompleteSessionToken } = await loadPlacesLibrary();
  sessionToken = new AutocompleteSessionToken();
  return sessionToken;
}

/* ---------------- autocomplete ---------------- */

export async function fetchAddressSuggestions(input: string): Promise<AddressSuggestion[]> {
  const trimmed = input.trim();
  if (!trimmed || !hasGoogleMaps()) return [];
  const { AutocompleteSuggestion } = await loadPlacesLibrary();
  if (!sessionToken) await newAutocompleteSession();

  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: trimmed,
    sessionToken: sessionToken ?? undefined,
    includedRegionCodes: ["us"],
    language: "en-US",
  });

  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is google.maps.places.PlacePrediction => Boolean(p))
    .map((p) => ({
      placeId: p.placeId,
      primary: p.mainText?.text ?? p.text.text,
      secondary: p.secondaryText?.text ?? "",
      full: p.text.text,
    }));
}

/* ---------------- place details / geocoding ---------------- */

function readComponents(
  components: Array<{ types: string[]; longText?: string | null; shortText?: string | null }>,
) {
  const find = (type: string) => components.find((c) => c.types.includes(type));
  return {
    city:
      find("locality")?.longText ??
      find("sublocality")?.longText ??
      find("administrative_area_level_2")?.longText ??
      "",
    state: find("administrative_area_level_1")?.shortText ?? "",
    zip: find("postal_code")?.longText ?? "",
  };
}

export async function fetchPlaceDetails(placeId: string): Promise<SelectedProperty | null> {
  const { Place } = await loadPlacesLibrary();
  const place = new Place({ id: placeId });
  await place.fetchFields({ fields: ["location", "formattedAddress", "addressComponents"] });
  const loc = place.location;
  if (!loc) return null;
  const parts = readComponents(place.addressComponents ?? []);
  return {
    placeId,
    formattedAddress: place.formattedAddress ?? "",
    lat: loc.lat(),
    lng: loc.lng(),
    ...parts,
  };
}

/** Geocoding API — resolve a free-text address to coordinates. */
export async function geocodeAddress(address: string): Promise<SelectedProperty | null> {
  if (!hasGoogleMaps()) return null;
  const { Geocoder } = (await getLoader().importLibrary(
    "geocoding",
  )) as google.maps.GeocodingLibrary;
  const geocoder = new Geocoder();
  const { results } = await geocoder.geocode({
    address,
    componentRestrictions: { country: "US" },
  });
  const first = results[0];
  if (!first) return null;
  const parts = readComponents(
    first.address_components.map((c) => ({
      types: c.types,
      longText: c.long_name,
      shortText: c.short_name,
    })),
  );
  return {
    placeId: first.place_id ?? null,
    formattedAddress: first.formatted_address,
    lat: first.geometry.location.lat(),
    lng: first.geometry.location.lng(),
    ...parts,
  };
}

/* ---------------- street view availability ---------------- */

export type StreetViewProbe = { available: boolean; location?: google.maps.LatLng };

export async function findStreetViewPanorama(
  lat: number,
  lng: number,
  radius = 60,
): Promise<StreetViewProbe> {
  if (!hasGoogleMaps()) return { available: false };
  const { StreetViewService } = await loadStreetViewLibrary();
  const service = new StreetViewService();
  try {
    const { data } = await service.getPanorama({
      location: { lat, lng },
      radius,
      source: google.maps.StreetViewSource.OUTDOOR,
    });
    const loc = data?.location?.latLng;
    return loc ? { available: true, location: loc } : { available: false };
  } catch {
    return { available: false };
  }
}
