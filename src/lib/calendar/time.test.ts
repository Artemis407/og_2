import { describe,expect,it } from "vitest";
import { SLOT_MINUTES,snapMinutes,validTimeZone,visibleDays,wallDurationMinutes,wallParts,wallTimeToIso } from "./time";

describe("calendar timeline",()=>{
  it("snaps to 15-minute precision",()=>{expect(SLOT_MINUTES).toBe(15);expect(snapMinutes(8)).toBe(15);expect(snapMinutes(67)).toBe(60)});
  it("builds one, seven, and forty-two visible days",()=>{const date=new Date(2026,7,12);expect(visibleDays("day",date)).toHaveLength(1);expect(visibleDays("week",date)).toHaveLength(7);expect(visibleDays("month",date)).toHaveLength(42)});
  it("converts IANA wall time across daylight offsets",()=>{expect(wallTimeToIso("2026-08-12","10:00","America/New_York")).toBe("2026-08-12T14:00:00.000Z")});
  it("round trips editor wall time without changing the selected day",()=>{const value=wallTimeToIso("2026-08-11","08:15","America/New_York");expect(wallParts(value,"America/New_York")).toEqual({date:"2026-08-11",time:"08:15"})});
  it("computes wall-clock durations without browser timezone parsing",()=>{expect(wallDurationMinutes("2026-08-11","08:00","2026-08-11","09:00")).toBe(60);expect(wallDurationMinutes("2026-08-11","23:30","2026-08-12","00:15")).toBe(45)});
  it("rejects invalid timezones and nonexistent daylight-saving times",()=>{expect(validTimeZone("Not/A_Zone")).toBe(false);expect(()=>wallTimeToIso("2026-03-08","02:30","America/New_York")).toThrow(/does not exist/)});
});
