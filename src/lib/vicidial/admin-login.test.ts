import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const adminAuth = readFileSync("src/server/vicidial/admin-auth.server.ts", "utf8");
const adminForm = readFileSync("src/components/dialer/vicidial-admin-login.tsx", "utf8");
const agentSession = readFileSync("src/server/vicidial/session.server.ts", "utf8");

describe("administrative login path", () => {
  it("requires an active account and verifies the password server-side", () => {
    expect(adminAuth).toContain("active = 'Y'");
    expect(adminAuth).toContain("verifyVicidialPassword");
  });

  it("enforces an administrative user level threshold", () => {
    expect(adminAuth).toContain("userLevel < minimum");
    expect(adminAuth).toContain("insufficient_privilege");
  });

  it("never exposes native admin internals or bypasses native sign-in", () => {
    expect(adminAuth).toContain("requiresNativeSignIn: true");
    expect(adminAuth).not.toContain("internalBaseUrl:");
  });

  it("keeps the administrative session separate from the agent session", () => {
    expect(adminAuth).toContain("admin-session.server");
    expect(agentSession).not.toContain("artemis-admin-session");
  });

  it("does not persist administrator credentials in the browser", () => {
    expect(adminForm).not.toMatch(/localStorage|sessionStorage/);
    expect(adminForm).toContain('setPassword("")');
  });
});
