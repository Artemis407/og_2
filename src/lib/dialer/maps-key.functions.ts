import { createServerFn } from "@tanstack/react-start";

/**
 * Returns the domain-restricted Google Maps browser key.
 * The key lives only in server-side secrets; the browser receives it at runtime
 * so it is never committed to the repository.
 */
export const getMapsKey = createServerFn({ method: "GET" }).handler(async () => {
  const key = (process.env["GOOGLE_API_KEY"] ?? "").trim();
  return { key: key.length > 0 ? key : null };
});
