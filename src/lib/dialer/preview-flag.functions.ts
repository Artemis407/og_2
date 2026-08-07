import { createServerFn } from "@tanstack/react-start";

/**
 * Whether the isolated `/cockpit-preview` visual-review route is enabled.
 *
 * Controlled entirely server-side by `ARTEMIS_COCKPIT_PREVIEW_ENABLED`.
 * Default is DISABLED — the route renders nothing and redirects when the flag
 * is absent or not exactly `true`.
 */
export const getCockpitPreviewEnabled = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ enabled: boolean }> => {
    const raw = String(process.env["ARTEMIS_COCKPIT_PREVIEW_ENABLED"] ?? "")
      .trim()
      .toLowerCase();
    return { enabled: raw === "true" };
  },
);
