import type { ArtemisDialerBinding } from "@/lib/vicidial/types";
import type { RowDataPacket } from "mysql2";
import { vicidialQuery } from "./db.server";

type IdentityRow = { id: string; person_id: string; vicidial_user: string; active: boolean };
type AssignmentRow = {
  id: string;
  dialer_identity_id: string;
  phone_login: string;
  extension: string;
  assigned_at: string;
};

/** Resolve the canonical Artemis person to its server-owned VICIdial identity. */
export async function resolveVicidialUser(personId: string): Promise<string | null> {
  const rows = await vicidialQuery<RowDataPacket & IdentityRow>(
    "SELECT identity_id AS id,person_id,vicidial_user,active FROM artemis_vicidial_identities WHERE person_id=? AND active=1 LIMIT 1",
    [personId],
  );
  return rows[0]?.vicidial_user ?? null;
}

/**
 * Resolve telephony resources from the authenticated Artemis UUID. The caller
 * cannot supply a VICIdial user or extension, preventing identity swapping.
 */
export async function resolveDialerBinding(personId: string): Promise<ArtemisDialerBinding | null> {
  const identities = await vicidialQuery<RowDataPacket & IdentityRow>(
    "SELECT identity_id AS id,person_id,vicidial_user,active FROM artemis_vicidial_identities WHERE person_id=? AND active=1 LIMIT 1",
    [personId],
  );
  const identity = identities[0] ?? null;
  if (!identity) return null;
  const assignments = await vicidialQuery<RowDataPacket & AssignmentRow>(
    "SELECT assignment_id AS id,identity_id AS dialer_identity_id,phone_login,extension,assigned_at FROM artemis_phone_assignments WHERE identity_id=? AND unassigned_at IS NULL LIMIT 1",
    [identity.id],
  );
  const assignment = assignments[0] ?? null;
  if (!assignment) return null;

  return {
    personId: identity.person_id,
    dialerIdentityId: identity.id,
    vicidialUser: identity.vicidial_user,
    assignedPhone: {
      assignmentId: assignment.id,
      phoneLogin: assignment.phone_login,
      extension: assignment.extension,
      assignedAt: assignment.assigned_at,
    },
  };
}
