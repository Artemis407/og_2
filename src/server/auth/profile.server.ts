import type { RowDataPacket } from "mysql2";
import { vicidialQuery } from "@/server/vicidial/db.server";

type ProfileRow = RowDataPacket & { timezone: string; locale: string };

export async function readArtemisUserProfile(userId: string) {
  const row = (await vicidialQuery<ProfileRow>(
    "SELECT timezone,locale FROM artemis_user_profiles WHERE user_id=? LIMIT 1",
    [userId],
  ))[0];
  return { timezone: row?.timezone || "UTC", locale: row?.locale || "en-US" };
}
