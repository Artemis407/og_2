import { beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "s3cr3t-supplied-password";

const PERMISSION_COLUMNS = [
  "modify_users",
  "modify_campaigns",
  "modify_lists",
  "modify_scripts",
  "modify_servers",
  "modify_ingroups",
  "modify_shifts",
  "modify_phones",
  "modify_carriers",
  "modify_call_times",
  "modify_statuses",
];

const state = {
  userRow: null as Record<string, unknown> | null,
  passwordOk: true,
};

vi.mock("./db.server", async () => {
  class VicidialNotConfiguredError extends Error {}
  class VicidialUnavailableError extends Error {}
  return {
    VicidialNotConfiguredError,
    VicidialUnavailableError,
    isVicidialConfigured: () => true,
    // Column detection asks information_schema; everything else loads the user.
    vicidialQuery: async (sql: string) =>
      sql.includes("information_schema")
        ? PERMISSION_COLUMNS.map((column_name) => ({ column_name }))
        : state.userRow
          ? [state.userRow]
          : [],
    yn: (v: unknown) => (v === "Y" ? true : v === "N" ? false : null),
  };
});

vi.mock("./password.server", () => ({
  verifyVicidialPassword: async () => state.passwordOk,
}));

vi.mock("./admin-session.server", () => ({
  writeAdminSession: async () => {},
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

const { authenticateAdministrator, __resetAdminColumnCache, normalizeAdminPermissionFlag } =
  await import("./admin-auth.server");

function row(flag: unknown, overrides: Record<string, unknown> = {}) {
  const permissions = Object.fromEntries(PERMISSION_COLUMNS.map((c) => [c, flag]));
  return {
    user: "6666",
    pass: "stored-vicidial-hash",
    full_name: "Admin 6666",
    user_level: 9,
    user_group: "ADMIN",
    active: "Y",
    ...permissions,
    ...overrides,
  };
}

async function login() {
  return authenticateAdministrator({ user: "6666", password: SECRET });
}

describe("normalizeAdminPermissionFlag", () => {
  it("treats numeric and string truthy VICIdial flags as granted", () => {
    for (const v of [1, "1", "Y", "y", true, " 1 "]) {
      expect(normalizeAdminPermissionFlag(v)).toBe(true);
    }
  });

  it("treats 0 / N / false as denied", () => {
    for (const v of [0, "0", "N", "n", false]) {
      expect(normalizeAdminPermissionFlag(v)).toBe(false);
    }
  });

  it("returns null for unknown values", () => {
    expect(normalizeAdminPermissionFlag(null)).toBeNull();
    expect(normalizeAdminPermissionFlag(undefined)).toBeNull();
    expect(normalizeAdminPermissionFlag("maybe")).toBeNull();
    expect(normalizeAdminPermissionFlag(7)).toBeNull();
  });
});

describe("administrative privilege check with native permission flags", () => {
  beforeEach(() => {
    __resetAdminColumnCache();
    state.passwordOk = true;
    state.userRow = null;
  });

  it("grants privilege for numeric 1 permissions (live user 6666)", async () => {
    state.userRow = row(1);
    const result = await login();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.session.user).toBe("6666");
      expect(result.session.userLevel).toBe(9);
    }
  });

  it("grants privilege for string \"1\" permissions", async () => {
    state.userRow = row("1");
    expect((await login()).ok).toBe(true);
  });

  it("grants privilege for Y permissions", async () => {
    state.userRow = row("Y");
    expect((await login()).ok).toBe(true);
  });

  it("denies privilege for 0, \"0\" and N permissions", async () => {
    for (const flag of [0, "0", "N"]) {
      __resetAdminColumnCache();
      state.userRow = row(flag);
      const result = await login();
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.reason).toBe("insufficient_privilege");
    }
  });

  it("still requires the minimum user level even with all permissions enabled", async () => {
    state.userRow = row(1, { user_level: 4 });
    const result = await login();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("insufficient_privilege");
  });

  it("does not authorize on user_group alone", async () => {
    state.userRow = row(0, { user_group: "ADMIN", user_level: 9 });
    const result = await login();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("insufficient_privilege");
  });

  it("still rejects a wrong password for an otherwise valid administrator", async () => {
    state.userRow = row(1);
    state.passwordOk = false;
    const result = await login();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("invalid_credentials");
  });
});
