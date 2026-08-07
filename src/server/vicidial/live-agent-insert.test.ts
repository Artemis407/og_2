import { describe, expect, it } from "vitest";
import {
  INSERT_LIVE_AGENT_AUTODIAL_SQL,
  INSERT_LIVE_AGENT_MANUAL_SQL,
} from "./repositories.server";

/** Live schema of vicidial_live_agents (verified on the production install). */
const LIVE_COLUMNS = [
  "live_agent_id",
  "user",
  "server_ip",
  "conf_exten",
  "extension",
  "status",
  "lead_id",
  "campaign_id",
  "uniqueid",
  "callerid",
  "channel",
  "random_id",
  "last_call_time",
  "last_update_time",
  "last_call_finish",
  "closer_campaigns",
  "call_server_ip",
  "user_level",
  "comments",
  "campaign_weight",
  "calls_today",
  "external_hangup",
  "external_status",
  "external_pause",
  "external_dial",
  "external_ingroups",
  "external_blended",
  "external_igb_set_user",
  "last_state_change",
  "agent_log_id",
  "last_inbound_call_time",
  "last_inbound_call_finish",
  "campaign_grade",
  "outbound_autodial",
  "manager_ingroup_set",
  "on_hook_ring_time",
  "on_hook_agent",
  "pause_code",
  "ra_extension",
  "ra_user_start",
  "external_recording",
  "external_lead_id",
  "external_contact_id",
  "external_did_id",
];

function parseColumns(sql: string): string[] {
  const match = /INSERT INTO vicidial_live_agents\s*\(([\s\S]*?)\)\s*VALUES/i.exec(sql);
  if (!match) throw new Error("Could not parse the live-agent insert column list");
  return match[1]!
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

function countPlaceholders(sql: string): number {
  return (sql.match(/\?/g) ?? []).length;
}

function parseValues(sql: string): string[] {
  const idx = sql.toUpperCase().lastIndexOf("VALUES");
  return sql
    .slice(idx + "VALUES".length)
    .replace(/^\s*\(/, "")
    .replace(/\)\s*$/, "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

describe("insertLiveAgent SQL", () => {
  for (const [name, sql] of [
    ["autodial branch", INSERT_LIVE_AGENT_AUTODIAL_SQL],
    ["manual branch", INSERT_LIVE_AGENT_MANUAL_SQL],
  ] as const) {
    it(`${name} never references calls_campaign_today`, () => {
      expect(sql).not.toMatch(/calls_campaign_today/);
    });

    it(`${name} only references columns that exist in the live schema`, () => {
      for (const column of parseColumns(sql)) {
        expect(LIVE_COLUMNS).toContain(column);
      }
    });

    it(`${name} has matching column and value counts`, () => {
      expect(parseValues(sql)).toHaveLength(parseColumns(sql).length);
    });

    it(`${name} keeps calls_today`, () => {
      expect(parseColumns(sql)).toContain("calls_today");
    });
  }

  it("preserves the native autodial branch semantics", () => {
    expect(INSERT_LIVE_AGENT_AUTODIAL_SQL).toContain("'LOGIN'");
    expect(parseColumns(INSERT_LIVE_AGENT_AUTODIAL_SQL)).toContain("closer_campaigns");
    expect(parseColumns(INSERT_LIVE_AGENT_AUTODIAL_SQL)).toContain("pause_code");
    expect(countPlaceholders(INSERT_LIVE_AGENT_AUTODIAL_SQL)).toBe(9);
  });

  it("preserves the native manual branch semantics", () => {
    expect(INSERT_LIVE_AGENT_MANUAL_SQL).not.toContain("'LOGIN'");
    expect(parseColumns(INSERT_LIVE_AGENT_MANUAL_SQL)).not.toContain("closer_campaigns");
    expect(parseColumns(INSERT_LIVE_AGENT_MANUAL_SQL)).not.toContain("pause_code");
    expect(countPlaceholders(INSERT_LIVE_AGENT_MANUAL_SQL)).toBe(8);
  });
});

/** Exact enum definitions from the live vicidial_live_agents schema. */
const ENUM_COLUMNS: Record<string, string[]> = {
  status: ["READY", "CLOSER", "PAUSED", "INCALL", "QUEUE"],
  external_hangup: ["0", "1"],
  external_blended: ["0", "1"],
  outbound_autodial: ["Y", "N"],
  manager_ingroup_set: ["Y", "N"],
  on_hook_agent: ["Y", "N"],
};

function pairs(sql: string): Record<string, string> {
  const cols = parseColumns(sql);
  const vals = parseValues(sql);
  return Object.fromEntries(cols.map((c, i) => [c, vals[i]!]));
}

describe("vicidial_live_agents enum literals", () => {
  for (const [name, sql] of [
    ["autodial branch", INSERT_LIVE_AGENT_AUTODIAL_SQL],
    ["manual branch", INSERT_LIVE_AGENT_MANUAL_SQL],
  ] as const) {
    it(`${name} sets external_blended to '0'`, () => {
      expect(pairs(sql)["external_blended"]).toBe("'0'");
    });

    it(`${name} never populates an enum column with an empty string`, () => {
      const map = pairs(sql);
      for (const column of Object.keys(ENUM_COLUMNS)) {
        if (!(column in map)) continue;
        expect(map[column]).not.toBe("''");
      }
    });

    it(`${name} uses only allowed enum values`, () => {
      const map = pairs(sql);
      for (const [column, allowed] of Object.entries(ENUM_COLUMNS)) {
        const raw = map[column];
        if (!raw) continue;
        expect(raw.startsWith("'")).toBe(true);
        expect(allowed).toContain(raw.replace(/^'|'$/g, ""));
      }
    });
  }
});
