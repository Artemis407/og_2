import { createServerFn } from "@tanstack/react-start";

/**
 * Returns the domain-restricted Google Maps browser key.
 *
 * The browser needs this key to load the Maps JavaScript SDK. It is a
 * publishable, referrer-restricted key (protect it with Google Cloud API
 * restrictions), never a server secret — but it is still resolved at runtime so
 * a build does NOT have to be redone when the VPS environment changes.
 *
 * Runtime resolution order (all read inside the handler):
 *   1. VITE_GOOGLE_MAPS_API_KEY  ← the variable documented for the VPS .env.local
 *   2. GOOGLE_MAPS_API_KEY       ← alias
 *   3. GOOGLE_API_KEY            ← legacy Lovable secret name
 *
 * No other server environment value is ever returned.
 */
export const getMapsKey = createServerFn({ method: "GET" }).handler(async () => {
  const key = (
    process.env["VITE_GOOGLE_MAPS_API_KEY"] ??
    process.env["GOOGLE_MAPS_API_KEY"] ??
    process.env["GOOGLE_API_KEY"] ??
    ""
  ).trim();
  return { key: key.length > 0 ? key : null };
});
