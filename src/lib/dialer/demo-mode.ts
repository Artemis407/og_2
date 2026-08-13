/**
 * Demo-data gate for the Artemis Agent Cockpit.
 *
 * The authenticated production cockpit must NEVER display fabricated
 * agent/lead/call/campaign data. Demo fixtures are therefore only usable when
 * BOTH conditions hold:
 *
 *   1. the app is running a development build (`import.meta.env.DEV`), and
 *   2. the developer explicitly opted in with `VITE_ARTEMIS_DEMO_DATA=true`.
 *
 * A production build (`npm run build`) has `import.meta.env.DEV === false`, so
 * demo data can never activate in a production build, regardless of the
 * deployment hostname or environment variables present on the host.
 */
const OPT_IN = String(import.meta.env["VITE_ARTEMIS_DEMO_DATA"] ?? "").trim() === "true";

export const DEMO_DATA_ENABLED: boolean = Boolean(import.meta.env.DEV) && OPT_IN;

/** Standard placeholder used wherever a real value is not yet wired. */
export const NOT_WIRED = "—";
