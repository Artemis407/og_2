import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./settings-page.tsx", import.meta.url), "utf8");

describe("SettingsPage architecture", () => {
  it("keeps production-backed navigation explicit", () => {
    expect(source).toContain('to="/admin/team"');
    expect(source).toContain('to="/admin/integrations"');
    expect(source).toContain('to="/admin/settings/providers"');
  });

  it("marks unsupported destinations as planned instead of linking dead controls", () => {
    expect(source).toContain("Coming Soon");
    expect(source).not.toContain('to="/admin/data-export"');
    expect(source).not.toContain('to="/admin/knowledge-center"');
  });

  it("uses the shared realtime voice contract", () => {
    expect(source).toContain("ARTEMIS_REALTIME_VOICES");
    expect(source).toContain('const VOICE_STORAGE_KEY = "artemis.voice"');
    expect(source).toContain("Save Preference");
  });
});
