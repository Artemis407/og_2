import { readAdminSession } from "@/server/vicidial/admin-session.server";
import { readAgentSession } from "@/server/vicidial/session.server";
import { hasArtemisPermission, readArtemisUserSession } from "@/server/auth/session.server";
import type { EmailSurface } from "@/services/email/contracts";

export type EmailOwner = {
  key: string;
  kind: "agent" | "admin";
  subject: string;
  displayName: string | null;
  organizationId: string | null;
};

export async function requireEmailOwner(surface: EmailSurface): Promise<EmailOwner> {
  const person = await readArtemisUserSession();
  const mappedVicidialUser = person
    ? await import("@/server/vicidial/identity-mapping.server").then(({ resolveVicidialUser }) => resolveVicidialUser(person.userId))
    : null;
  if (surface === "agent") {
    if (person && hasArtemisPermission(person, "shared_services.manage"))
      return { key: mappedVicidialUser ? `agent:${mappedVicidialUser}` : `person:${person.userId}`, kind: "agent", subject: person.userId, displayName: person.displayName, organizationId: null };
    const agent = await readAgentSession();
    if (!agent?.user?.user) throw new Error("Unauthorized: authenticated Artemis agent required");
    return {
      key: `agent:${agent.user.user}`,
      kind: "agent",
      subject: agent.user.user,
      displayName: agent.user.fullName ?? null,
      organizationId: null,
    };
  }
  if (surface === "admin") {
    if (person && hasArtemisPermission(person, "command_center.access") && hasArtemisPermission(person, "shared_services.manage"))
      return { key: mappedVicidialUser ? `agent:${mappedVicidialUser}` : `person:${person.userId}`, kind: "admin", subject: person.userId, displayName: person.displayName, organizationId: null };
    const admin = await readAdminSession();
    if (!admin?.user || admin.userLevel < 8)
      throw new Error("Unauthorized: authenticated Artemis administrator required");
    return {
      key: `admin:${admin.user}`,
      kind: "admin",
      subject: admin.user,
      displayName: admin.fullName,
      organizationId: null,
    };
  }
  throw new Error("Invalid Artemis email surface");
}
