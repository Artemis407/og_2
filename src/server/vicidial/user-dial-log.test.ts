import { describe, expect, it } from "vitest";
import { INSERT_USER_DIAL_LOG_SQL, USER_DIAL_LOG_COLUMNS } from "./repositories.server";

/**
 * Live schema of vicidial_user_dial_log (verified on the production install):
 *   caller_code varchar(30), user varchar(20), call_date datetime,
 *   call_type varchar(10), notes varchar(100)
 */
const LIVE_COLUMNS = ["caller_code", "user", "call_date", "call_type", "notes"];

function parseColumnList(sql: string): string[] {
  const match = /INSERT INTO vicidial_user_dial_log\s*\(([^)]+)\)/i.exec(sql);
  if (!match) throw new Error("Could not parse the user dial log insert column list");
  return match[1]!
    .split(",")
    .map((column) => column.trim())
    .filter(Boolean);
}

describe("insertUserDialLog SQL", () => {
  it("only references columns that exist in the live schema", () => {
    for (const column of parseColumnList(INSERT_USER_DIAL_LOG_SQL)) {
      expect(LIVE_COLUMNS).toContain(column);
    }
  });

  it("does not reference the removed non-existent columns", () => {
    expect(INSERT_USER_DIAL_LOG_SQL).not.toMatch(/dial_time|campaign_id|phone_number/);
  });

  it("declares the native column set and call_type APL", () => {
    expect([...USER_DIAL_LOG_COLUMNS]).toEqual(LIVE_COLUMNS);
    expect(INSERT_USER_DIAL_LOG_SQL).toContain("'APL'");
    expect(INSERT_USER_DIAL_LOG_SQL).toContain("NOW()");
  });
});
