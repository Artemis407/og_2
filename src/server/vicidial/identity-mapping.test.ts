import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db.server", () => ({ vicidialQuery: vi.fn() }));
import { vicidialQuery } from "./db.server";
import { resolveDialerBinding } from "./identity-mapping.server";

const query = vi.mocked(vicidialQuery);

function rows(extension: string) {
  query
    .mockResolvedValueOnce([{ id: "dialer-link-1", person_id: "person-super-admin", vicidial_user: "6666", active: 1 }] as never)
    .mockResolvedValueOnce([{ id: `phone-assignment-${extension}`, dialer_identity_id: "dialer-link-1", phone_login: extension, extension, assigned_at: "2026-08-11T00:00:00.000Z" }] as never);
}

describe("MariaDB person → dialer identity → phone assignment", () => {
  beforeEach(() => query.mockReset());

  it("resolves the first production mapping 6666 → 1001", async () => {
    rows("1001");
    await expect(resolveDialerBinding("person-super-admin")).resolves.toMatchObject({
      personId: "person-super-admin", vicidialUser: "6666",
      assignedPhone: { phoneLogin: "1001", extension: "1001" },
    });
  });

  it("keeps person and dialer separate when the phone changes", async () => {
    rows("1001");
    const before = await resolveDialerBinding("person-super-admin");
    rows("1007");
    const after = await resolveDialerBinding("person-super-admin");
    expect(after?.personId).toBe(before?.personId);
    expect(after?.vicidialUser).toBe(before?.vicidialUser);
    expect(after?.assignedPhone.extension).toBe("1007");
  });
});
