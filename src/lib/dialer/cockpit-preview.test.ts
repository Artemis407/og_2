import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { activeLeadsFor } from "./store";
import { PREVIEW_COCKPIT_BOOTSTRAP } from "@/lib/vicidial/preview-fixtures";

const read = (p: string) => readFileSync(p, "utf8");

const PRODUCTION_COCKPIT = read("src/routes/cockpit.tsx");
const PREVIEW_COCKPIT = read("src/routes/cockpit-preview.tsx");
const PREVIEW_FLAG = read("src/lib/dialer/preview-flag.functions.ts");
const STORE = read("src/lib/dialer/store.tsx");
const SHELL = read("src/components/dialer/cockpit-shell.tsx");

/** Every VICIdial mutation entry point preview mode must never reach. */
const VICIDIAL_WRITE_SYMBOLS = [
  "establishVicidialLiveAgentSession",
  "teardownVicidialLiveAgentSession",
  "insertLiveAgent",
  "insertAgentLog",
  "insertUserDialLog",
  "reserveConference",
  "vicidial_live_agents",
  "vicidial_agent_log",
  "vicidial_conferences",
  "vicidial_manager",
  "vicidial_user_dial_log",
  "vicidial_hopper",
];

describe("production /cockpit gate remains intact", () => {
  it("still requires a real verified VICIdial live-agent session", () => {
    for (const requirement of [
      'bootstrap.mode === "vicidial"',
      "bootstrap.operational.authenticated",
      "bootstrap.operational.liveSessionActive",
      "bootstrap.session?.campaign",
      "bootstrap.session?.liveAgent",
    ]) {
      expect(PRODUCTION_COCKPIT).toContain(requirement);
    }
    // Unauthenticated visitors are redirected out of the cockpit.
    expect(PRODUCTION_COCKPIT).toContain('navigate({ to: "/login", replace: true })');
  });

  it("uses the live session provider, never the preview value provider", () => {
    expect(PRODUCTION_COCKPIT).toContain("VicidialSessionProvider");
    expect(PRODUCTION_COCKPIT).not.toContain("VicidialSessionValueProvider");
  });
});

describe("preview data cannot leak into /cockpit", () => {
  it("production cockpit does not import preview fixtures or enable preview", () => {
    expect(PRODUCTION_COCKPIT).not.toContain("preview-fixtures");
    expect(PRODUCTION_COCKPIT).not.toContain("PREVIEW_COCKPIT_BOOTSTRAP");
    expect(PRODUCTION_COCKPIT).not.toMatch(/<DialerProvider\s+preview/);
    expect(PRODUCTION_COCKPIT).toContain("<DialerProvider>");
  });

  it("the shared cockpit shell contains no demo fixtures", () => {
    expect(SHELL).not.toContain("preview-fixtures");
    expect(SHELL).not.toContain("dialer/data");
  });

  it("production provider state exposes no leads without demo opt-in", () => {
    expect(activeLeadsFor(false)).toEqual([]);
    expect(activeLeadsFor(true).length).toBeGreaterThan(0);
  });

  it("preview state persists under its own isolated storage key", () => {
    expect(STORE).toContain('const STORAGE_KEY = "artemis-dialer-state-v1"');
    expect(STORE).toContain('const PREVIEW_STORAGE_KEY = "artemis-dialer-preview-state-v1"');
    expect(STORE).toContain("preview ? PREVIEW_STORAGE_KEY : STORAGE_KEY");
  });
});

describe("/cockpit-preview availability", () => {
  it("is gated on ARTEMIS_COCKPIT_PREVIEW_ENABLED and defaults to disabled", () => {
    expect(PREVIEW_FLAG).toContain("ARTEMIS_COCKPIT_PREVIEW_ENABLED");
    // Any absent/non-"true" value resolves to false.
    expect(PREVIEW_FLAG).toContain('?? ""');
    expect(PREVIEW_FLAG).toContain('raw === "true"');
  });

  it("renders nothing and redirects when the flag is not enabled", () => {
    expect(PREVIEW_COCKPIT).toContain("data?.enabled === true");
    expect(PREVIEW_COCKPIT).toContain(
      'if (!isLoading && !enabled) navigate({ to: "/", replace: true })',
    );
    expect(PREVIEW_COCKPIT).toContain("Preview mode is disabled.");
    // The fixture provider is only reachable after the enabled check.
    const gateIndex = PREVIEW_COCKPIT.indexOf("if (!enabled)");
    const renderIndex = PREVIEW_COCKPIT.indexOf("<VicidialSessionValueProvider");
    expect(gateIndex).toBeGreaterThan(-1);
    expect(renderIndex).toBeGreaterThan(gateIndex);
  });

  it("is excluded from search indexing", () => {
    expect(PREVIEW_COCKPIT).toContain("noindex, nofollow");
  });
});

describe("preview mode performs zero VICIdial writes", () => {
  it("neither the preview route nor the shared state layer references write paths", () => {
    for (const symbol of VICIDIAL_WRITE_SYMBOLS) {
      expect(PREVIEW_COCKPIT).not.toContain(symbol);
      expect(SHELL).not.toContain(symbol);
      expect(STORE).not.toContain(symbol);
    }
  });

  it("never calls establishVicidialLiveAgentSession", () => {
    expect(PREVIEW_COCKPIT).not.toContain("establishVicidialLiveAgentSession");
    expect(PREVIEW_COCKPIT).not.toContain("agent-session.functions");
    expect(PREVIEW_COCKPIT).not.toContain("live-session.server");
  });

  it("only calls the read-only preview flag server function", () => {
    const serverFnImports = [...PREVIEW_COCKPIT.matchAll(/useServerFn\((\w+)\)/g)].map((m) => m[1]);
    expect(serverFnImports).toEqual(["getCockpitPreviewEnabled"]);
  });
});

describe("demo fixtures stay isolated from production state", () => {
  it("preview fixtures are imported only by the preview route", () => {
    expect(PREVIEW_COCKPIT).toContain("@/lib/vicidial/preview-fixtures");
    expect(STORE).not.toContain("preview-fixtures");
  });

  it("preview fixture session is clearly marked and non-telephony", () => {
    expect(PREVIEW_COCKPIT_BOOTSTRAP.session?.artemisSessionId).toBe("preview-session");
    expect(PREVIEW_COCKPIT_BOOTSTRAP.session?.server?.serverId).toBe("PREVIEW");
    expect(PREVIEW_COCKPIT_BOOTSTRAP.message).toContain("PREVIEW MODE");
  });
});
