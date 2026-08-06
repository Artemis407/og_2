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
import { useEffect, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

import { getMapsKey } from "./maps-key.functions";

const ENV_KEY = (import.meta.env["VITE_GOOGLE_MAPS_API_KEY"] as string | undefined)?.trim();

let runtimeKey: string | null = ENV_KEY && ENV_KEY.length > 0 ? ENV_KEY : null;
let keyPromise: Promise<string | null> | null = null;
const listeners = new Set<() => void>();

/** Resolve the browser Maps key (env var first, then the server secret). */
export async function ensureMapsKey(): Promise<string | null> {
  if (runtimeKey) return runtimeKey;
  if (!keyPromise) {
    keyPromise = getMapsKey()
      .then((r) => r.key ?? null)
      .catch(() => null)
      .then((k) => {
        runtimeKey = k;
        listeners.forEach((l) => l());
        return k;
      });
  }
  return keyPromise;
}

export function hasGoogleMaps() {
  return Boolean(runtimeKey);
}

/** React hook: true once a usable Maps key is available. */
export function useGoogleMapsReady() {
  const [ready, setReady] = useState(hasGoogleMaps());
  useEffect(() => {
    const update = () => setReady(hasGoogleMaps());
    listeners.add(update);
    void ensureMapsKey().then(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  return ready;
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

let configured = false;

async function ensureConfigured() {
  const key = await ensureMapsKey();
  if (!key) throw new Error("Google Maps API key is not configured");
  if (!configured) {
    setOptions({ key, v: "weekly", language: "en", region: "US" });
    configured = true;
  }
}


export async function loadMapsLibrary() {
  await ensureConfigured();
  return importLibrary("maps");
}

export async function loadMarkerLibrary() {
  await ensureConfigured();
  return importLibrary("marker");
}

export async function loadPlacesLibrary() {
  await ensureConfigured();
  return importLibrary("places");
}

export async function loadStreetViewLibrary() {
  await ensureConfigured();
  return importLibrary("streetView");
}

export async function loadCoreLibrary() {
  await ensureConfigured();
  return importLibrary("core");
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
  if (!trimmed || !(await ensureMapsKey())) return [];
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

type ComponentLike = {
  types: string[];
  longText?: string | null;
  shortText?: string | null;
};

function readComponents(components: ComponentLike[]) {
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
  const parts = readComponents((place.addressComponents ?? []) as ComponentLike[]);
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
  await ensureConfigured();
  const { Geocoder } = await importLibrary("geocoding");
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

export type StreetViewProbe = { available: boolean; lat?: number; lng?: number };

export async function findStreetViewPanorama(
  lat: number,
  lng: number,
  radius = 80,
): Promise<StreetViewProbe> {
  if (!(await ensureMapsKey())) return { available: false };
  const { StreetViewService } = await loadStreetViewLibrary();
  const service = new StreetViewService();
  try {
    const { data } = await service.getPanorama({ location: { lat, lng }, radius });
    const loc = data?.location?.latLng;
    return loc ? { available: true, lat: loc.lat(), lng: loc.lng() } : { available: false };
  } catch {
    return { available: false };
  }
}
