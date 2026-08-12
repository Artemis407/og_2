import type { RowDataPacket } from "mysql2/promise";
import { vicidialQuery } from "@/server/vicidial/db.server";
import type { ArtemisRole } from "./session.server";

export type ArtemisDirectoryUser = {
  userId: string;
  email: string;
  displayName: string;
  role: ArtemisRole;
  vicidialUser: string | null;
};

type DirectoryRow = RowDataPacket & {
  user_id: string;
  email: string;
  display_name: string;
  role_name: ArtemisRole;
  vicidial_user: string | null;
};

/** Active canonical users entitled to Tasks. New signups appear automatically. */
export async function listAssignableArtemisUsers(userId?: string): Promise<ArtemisDirectoryUser[]> {
  const params: unknown[] = [];
  const userFilter = userId ? " AND u.user_id=?" : "";
  if (userId) params.push(userId);
  const rows = await vicidialQuery<DirectoryRow>(
    `SELECT u.user_id,u.email,u.display_name,u.role_name,i.vicidial_user
       FROM artemis_users u
       JOIN artemis_user_profiles p ON p.user_id=u.user_id
       JOIN artemis_user_permissions permission
         ON permission.user_id=u.user_id AND permission.permission_name='tasks.manage' AND permission.allowed=1
       LEFT JOIN artemis_vicidial_identities i ON i.person_id=u.user_id
      WHERE u.active=1${userFilter}
      ORDER BY u.display_name,u.email`,
    params,
  );
  return rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name || row.email,
    role: row.role_name,
    vicidialUser: row.vicidial_user,
  }));
}
