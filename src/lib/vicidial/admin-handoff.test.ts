/**
 * Regression coverage for the Administrative Login → native VICIdial handoff.
 *
 * The handoff must be a direct, user-initiated top-level navigation so Safari
 * presents native VICIdial's HTTP Basic authentication challenge. Any automatic
 * navigation, fetch, iframe or prefetch of the native URL is a regression.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const form = readFileSync("src/components/dialer/vicidial-admin-login.tsx", "utf8");
const contracts = readFileSync("src/lib/vicidial/admin-contracts.ts", "utf8");
const adminAuth = readFileSync("src/server/vicidial/admin-auth.server.ts", "utf8");
const registry = readFileSync("src/server/vicidial/dialer-registry.server.ts", "utf8");
const adminRoute = readFileSync("src/routes/admin.tsx", "utf8");

describe("native admin handoff", () => {
  it("navigates a verified Artemis administrator only to the protected Command Center", () => {
    expect(form).not.toContain("window.location.assign");
    expect(form).not.toContain("window.location.href");
    expect(form).not.toContain("window.open");
    expect(form).toContain("if (result.ok) {");
    expect(form).toContain('navigate({ to: "/admin", replace: true })');
    expect(form.indexOf('navigate({ to: "/admin", replace: true })')).toBeGreaterThan(
      form.indexOf("if (result.ok) {"),
    );
    expect(form).not.toMatch(/navigate\(\{\s*to:\s*native|navigate\(native|window\.open/);
    expect(adminRoute).toContain("getCurrentArtemisAdmin");
    expect(adminRoute).toContain('redirect({ to: "/admin-login" })');
  });

  it("renders the native admin URL as an explicit user-clicked anchor", () => {
    expect(form).toContain("Open Native VICIdial Administration");
    expect(form).toMatch(/<a\s[^>]*href=\{native\.publicUrl\}/);
    expect(form).toContain('target="_self"');
  });

  it("issues no request to the native admin URL from the client", () => {
    expect(form).not.toMatch(/fetch\(|XMLHttpRequest|<iframe|prefetch|preload/);
  });

  it("leaves the loading state as soon as Artemis authentication succeeds", () => {
    // The spinner is bound to the mutation only, and the verified branch
    // returns before the form (and therefore the spinner) can render.
    expect(form).toContain("login.isPending");
    expect(form).toContain("if (granted) {");
    expect(form.indexOf("if (granted) {")).toBeLessThan(form.indexOf("Verifying administrator"));
  });

  it("never places credentials in the native admin URL", () => {
    // The URL is composed only from the public base URL and the discovered path.
    expect(registry).toMatch(/publicUrl = path && target\.publicBaseUrl/);
    expect(registry).not.toMatch(/\$\{[^}]*(pass|token|secret|user)[^}]*\}/i);
    expect(contracts).not.toMatch(/password\??:/i);
    // The rendered href is the server-provided public URL verbatim.
    expect(form).toMatch(/href=\{native\.publicUrl\}/);
    expect(form).not.toMatch(/publicUrl\s*\+|`\$\{native\.publicUrl\}/);
  });

  it("keeps native VICIdial authentication required", () => {
    expect(adminAuth).toContain("requiresNativeSignIn: true");
    expect(form).toContain(
      "Your browser may ask you to enter your VICIdial administrator credentials again.",
    );
    expect(form).not.toMatch(/headers:|btoa\(/);
  });
});
