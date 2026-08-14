import { describe, expect, it } from "vitest";

import { normalizeArtemisEmail, selectSingleArtemisIdentity } from "./auth.server";

describe("provider account linking", () => {
  it("normalizes provider and password emails identically", () => {
    expect(normalizeArtemisEmail("  RemingtonConstructionPro@GMAIL.COM ")).toBe(
      "remingtonconstructionpro@gmail.com",
    );
  });

  it("reuses exactly one existing canonical person", () => {
    const person = { userId: "existing-person" };
    expect(selectSingleArtemisIdentity([person])).toBe(person);
  });

  it("refuses missing or duplicate canonical identities", () => {
    expect(selectSingleArtemisIdentity([])).toBeNull();
    expect(selectSingleArtemisIdentity([{ userId: "a" }, { userId: "b" }])).toBeNull();
  });
});
