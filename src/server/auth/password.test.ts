import { afterEach, describe, expect, it } from "vitest";
import { hashArtemisPassword, verifyArtemisPassword } from "./password.server";
import { requireEmailVerification } from "./auth.server";

describe("Artemis-owned authentication", () => {
  const original = process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION;
  afterEach(() => {
    if (original === undefined) delete process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION;
    else process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION = original;
  });

  it("stores a salted scrypt hash, never the plaintext password", async () => {
    const encoded = await hashArtemisPassword("correct horse battery staple");
    expect(encoded).not.toContain("correct horse battery staple");
    await expect(verifyArtemisPassword("correct horse battery staple", encoded)).resolves.toBe(true);
    await expect(verifyArtemisPassword("wrong password", encoded)).resolves.toBe(false);
  });

  it("makes verification bypass explicit and reversible", () => {
    process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION = "false";
    expect(requireEmailVerification()).toBe(false);
    process.env.ARTEMIS_REQUIRE_EMAIL_VERIFICATION = "true";
    expect(requireEmailVerification()).toBe(true);
  });
});
