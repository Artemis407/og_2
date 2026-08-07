import { beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "s3cr3t-supplied-password";

const state = {
  rowQueue: [] as unknown[],
  queryImpl: null as null | (() => Promise<unknown[]>),
  passwordOk: true,
  writeThrows: null as null | Error,
};

vi.mock("./db.server", async () => {
  class VicidialNotConfiguredError extends Error {}
  class VicidialUnavailableError extends Error {}
  return {
    VicidialNotConfiguredError,
    VicidialUnavailableError,
    isVicidialConfigured: () => true,
    vicidialQuery: async () => (state.queryImpl ? state.queryImpl() : state.rowQueue),
    yn: (v: unknown) => v === "Y" || v === 1 || v === true,
  };
});

vi.mock("./password.server", () => ({
  verifyVicidialPassword: async () => state.passwordOk,
}));

vi.mock("./admin-session.server", () => ({
  writeAdminSession: async () => {
    if (state.writeThrows) throw state.writeThrows;
  },
  readAdminSession: async () => null,
  destroyAdminSession: async () => {},
}));

vi.mock("./dialer-registry.server", () => ({
  resolveDialerTarget: () => ({
    dialerId: "primary",
    label: "VICIdial",
    isDefault: true,
    internalBaseUrl: "http://127.0.0.1",
    publicBaseUrl: null,
  }),
  discoverNativeAdminEntryPoint: async () => ({
    dialerId: "primary",
    path: "/vicidial/admin.php",
    publicUrl: null,
    source: "probed",
    probeStatus: 401,
    needsProxyConfiguration: true,
    message: "located but not published",
  }),
}));

const { authenticateAdministrator, __resetAdminColumnCache } = await import("./admin-auth.server");

function adminRow(overrides: Record<string, unknown> = {}) {
  return {
    user: "admin1",
    pass: "stored-vicidial-hash",
    full_name: "Admin One",
    user_level: 9,
    user_group: "ADMIN",
    active: "Y",
    ...overrides,
  };
}

describe("authenticateAdministrator diagnostics", () => {
  beforeEach(() => {
    __resetAdminColumnCache();
    state.rowQueue = [];
    state.queryImpl = null;
    state.passwordOk = true;
    state.writeThrows = null;
    vi.restoreAllMocks();
  });

  it("returns unavailable and logs a safe stage marker on unexpected exceptions", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    state.rowQueue = [adminRow()];
    state.writeThrows = Object.assign(new Error("session write blew up"), { code: "EBAD" });

    const result = await authenticateAdministrator({ user: "admin1", password: SECRET });

    expect(result).toEqual({
      ok: false,
      reason: "unavailable",
      message: "Administrative sign-in is temporarily unavailable. Please try again.",
    });
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).toContain("[vicidial-admin] login failed");
    expect(logged).toContain("write_admin_session");
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain("stored-vicidial-hash");
  });

  it("never logs credentials when the database query fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    state.queryImpl = async () => {
      throw new Error("ER_BAD_FIELD_ERROR: unknown column");
    };

    const result = await authenticateAdministrator({ user: "admin1", password: SECRET });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("unavailable");
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).toContain("load_admin_user");
    expect(logged).not.toContain(SECRET);
  });

  it("keeps invalid credentials as invalid_credentials", async () => {
    state.rowQueue = [adminRow()];
    state.passwordOk = false;
    const result = await authenticateAdministrator({ user: "admin1", password: SECRET });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("invalid_credentials");
  });

  it("keeps low-privilege accounts as insufficient_privilege", async () => {
    state.rowQueue = [adminRow({ user_level: 4 })];
    const result = await authenticateAdministrator({ user: "agent1", password: SECRET });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("insufficient_privilege");
  });

  it("still succeeds for a verified administrator", async () => {
    state.rowQueue = [adminRow()];
    const result = await authenticateAdministrator({ user: "admin1", password: SECRET });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.session.user).toBe("admin1");
      expect(result.session.userLevel).toBe(9);
      expect(result.nativeAdmin.requiresNativeSignIn).toBe(true);
    }
  });
});
