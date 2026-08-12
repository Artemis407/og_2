import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const source = readFileSync(new URL("./service.server.ts", import.meta.url), "utf8");

describe("canonical Calendar scope", () => {
  it("allows entitled users while reserving team scope for super admins", () => {
    expect(source).toContain('hasArtemisPermission(person, "calendar.manage")');
    expect(source).toContain('admin: person.role === "super_admin"');
    expect(source).toContain('where.push("agent_id=?")');
  });
});
