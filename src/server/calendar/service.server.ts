import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { emailDb, withEmailTransaction } from "@/server/email/db.server";
import { readAdminSession } from "@/server/vicidial/admin-session.server";
import { readAgentSession } from "@/server/vicidial/session.server";
import { hasArtemisPermission, readArtemisUserSession } from "@/server/auth/session.server";
import { getLeadById } from "@/server/vicidial/lead-context.server";
import { isCampaignAllowedByUserGroup } from "@/lib/vicidial/campaign-permissions";
import type {
  AvailabilityCheck,
  CalendarAppointment,
  CalendarBootstrap,
  CalendarEventInput,
  CalendarFilters,
  CalendarSurface,
  CreateAppointmentInput,
  UpdateCalendarEventInput,
} from "@/services/calendar/types";

type Identity = {
  id: string;
  name: string;
  campaignId: string | null;
  admin: boolean;
  userGroupId: string | null;
  unrestrictedAdmin: boolean;
  timezone: string;
};
type AppointmentRow = RowDataPacket & {
  appointment_id: string;
  lead_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  agent_id: string;
  agent_name: string;
  campaign_id: string | null;
  title: string;
  description: string | null;
  appointment_type: string;
  event_type: CalendarAppointment["eventType"];
  start_at: Date | string;
  end_at: Date | string;
  timezone: string;
  status: CalendarAppointment["status"];
  availability_status: CalendarAppointment["availabilityStatus"];
  meeting_method: CalendarAppointment["method"];
  location: string | null;
  meeting_url: string | null;
  task_id: string | null;
  project_id: string | null;
  contact_id: string | null;
  all_day: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
  confirmation_email_status: CalendarAppointment["confirmationEmailStatus"];
  confirmation_sms_status: CalendarAppointment["confirmationSmsStatus"];
};

const iso = (value: Date | string) => new Date(value).toISOString();
const mapAppointment = (row: AppointmentRow): CalendarAppointment => ({
  id: row.appointment_id,
  leadId: row.lead_id,
  customerName: row.customer_name,
  customerEmail: row.customer_email,
  customerPhone: row.customer_phone,
  agentId: row.agent_id,
  agentName: row.agent_name,
  campaignId: row.campaign_id,
  title: row.title,
  description: row.description,
  appointmentType: row.appointment_type,
  eventType: row.event_type,
  startAt: iso(row.start_at),
  endAt: iso(row.end_at),
  timezone: row.timezone,
  status: row.status,
  availabilityStatus: row.availability_status,
  method: row.meeting_method,
  location: row.location,
  meetingUrl: row.meeting_url,
  taskId: row.task_id,
  projectId: row.project_id,
  contactId: row.contact_id,
  allDay: Boolean(row.all_day),
  createdAt: iso(row.created_at),
  updatedAt: iso(row.updated_at),
  confirmationEmailStatus: row.confirmation_email_status,
  confirmationSmsStatus: row.confirmation_sms_status,
});

async function identity(surface: CalendarSurface): Promise<Identity> {
  if (surface === "agent") {
    const session = await readAgentSession();
    if (!session?.user?.user || !session.campaignId)
      throw new Error("Unauthorized: authenticated Artemis agent required");
    return {
      id: session.user.user,
      name: session.user.fullName ?? session.user.user,
      campaignId: session.campaignId,
      admin: false,
      userGroupId: session.user.userGroupId ?? null,
      unrestrictedAdmin: false,
      timezone: "UTC",
    };
  }
  const session = await readAdminSession();
  if (session?.user && session.userLevel >= 8)
    return {
      id: session.user,
      name: session.fullName ?? session.user,
      campaignId: null,
      admin: true,
      userGroupId: session.userGroupId,
      unrestrictedAdmin: session.userLevel >= 9,
      timezone: "UTC",
    };
  const person = await readArtemisUserSession();
  if (!person || !hasArtemisPermission(person, "command_center.access") || !hasArtemisPermission(person, "calendar.manage"))
    throw new Error("Unauthorized: Calendar access is required");
  const profile = await (await import("@/server/auth/profile.server")).readArtemisUserProfile(person.userId);
  return {
    id: person.userId,
    name: person.displayName,
    campaignId: null,
    admin: person.role === "super_admin",
    userGroupId: null,
    unrestrictedAdmin: person.role === "super_admin",
    timezone: profile.timezone,
  };
}

async function authorizedAgents(viewer: Identity) {
  if (!viewer.admin) return [{ id: viewer.id, name: viewer.name }];
  const { listCalendarAgentIdentities } = await import("@/server/vicidial/repositories.server");
  return (
    await listCalendarAgentIdentities(viewer.unrestrictedAdmin ? null : viewer.userGroupId)
  ).map((agent) => ({ id: agent.user, name: agent.fullName ?? agent.user }));
}
async function campaignAllowed(viewer: Identity, campaignId: string | null) {
  if (!campaignId || !viewer.admin || viewer.unrestrictedAdmin || !viewer.userGroupId) return true;
  const { findUserGroup } = await import("@/server/vicidial/repositories.server");
  const group = await findUserGroup(viewer.userGroupId);
  return Boolean(group && isCampaignAllowedByUserGroup(group.allowedCampaignIds ?? [], campaignId));
}
function validZone(zone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone }).format();
    return true;
  } catch {
    return false;
  }
}
function dates(from: string, to: string) {
  const start = new Date(from);
  const end = new Date(to);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start)
    throw new Error("Calendar time range is invalid");
  return { start, end };
}

async function permittedEvent(viewer: Identity, id: string) {
  const rows = await emailDb().query<AppointmentRow>(
    "SELECT * FROM artemis_appointments WHERE appointment_id=? LIMIT 1",
    [id],
  );
  const event = rows[0];
  if (!event) throw new Error("Calendar event not found");
  if (!viewer.admin && event.agent_id !== viewer.id)
    throw new Error("Forbidden: event belongs to another user");
  if (viewer.admin) {
    const agents = await authorizedAgents(viewer);
    if (
      !agents.some((agent) => agent.id === event.agent_id) ||
      !(await campaignAllowed(viewer, event.campaign_id))
    )
      throw new Error("Forbidden: event is outside the administrator scope");
  }
  return event;
}

export async function getBootstrap(surface: CalendarSurface): Promise<CalendarBootstrap> {
  const viewer = await identity(surface);
  return {
    viewer: {
      id: viewer.id,
      name: viewer.name,
      role: viewer.admin ? "admin" : "agent",
      timezone: viewer.timezone,
    },
    agents: await authorizedAgents(viewer),
    capabilities: {
      viewTeam: viewer.admin,
      create: true,
      reschedule: true,
      cancel: true,
      availability: true,
      googleCalendar: false,
      googleMeet: false,
      sms: false,
    },
    integrationStatus: {
      availability: "calendar_blocks",
      googleCalendar: "not_configured",
      googleMeet: "not_configured",
      sms: "not_configured",
    },
  };
}

export async function listAppointments(input: {
  surface: CalendarSurface;
  from: string;
  to: string;
  filters: CalendarFilters;
}) {
  const viewer = await identity(input.surface);
  const { start, end } = dates(input.from, input.to);
  const where = ["start_at < ?", "end_at > ?"];
  const params: unknown[] = [end, start];
  if (!viewer.admin) {
    where.push("agent_id=?");
    params.push(viewer.id);
  } else {
    const allowed = await authorizedAgents(viewer);
    const ids = allowed.map((a) => a.id);
    if (input.filters.agentId && !ids.includes(input.filters.agentId))
      throw new Error("Forbidden: agent is outside the administrator scope");
    if (!viewer.unrestrictedAdmin) {
      if (!ids.length) return [];
      where.push(`agent_id IN (${ids.map(() => "?").join(",")})`);
      params.push(...ids);
    }
    if (input.filters.agentId) {
      where.push("agent_id=?");
      params.push(input.filters.agentId);
    }
  }
  if (input.filters.campaignId) {
    where.push("campaign_id=?");
    params.push(input.filters.campaignId);
  }
  if (input.filters.appointmentType) {
    where.push("appointment_type=?");
    params.push(input.filters.appointmentType);
  }
  if (input.filters.status) {
    where.push("status=?");
    params.push(input.filters.status);
  }
  if (input.filters.leadId) {
    where.push("lead_id=?");
    params.push(input.filters.leadId);
  }
  const rows = await emailDb().query<AppointmentRow>(
    `SELECT * FROM artemis_appointments WHERE ${where.join(" AND ")} ORDER BY start_at`,
    params,
  );
  const scoped =
    viewer.admin && !viewer.unrestrictedAdmin
      ? (
          await Promise.all(
            rows.map(async (row) => ({
              row,
              allowed: await campaignAllowed(viewer, row.campaign_id),
            })),
          )
        )
          .filter((x) => x.allowed)
          .map((x) => x.row)
      : rows;
  return scoped.map(mapAppointment);
}

export async function createEvent(input: CalendarEventInput) {
  const viewer = await identity(input.surface);
  const { start, end } = dates(input.startAt, input.endAt);
  if (!input.title.trim() || !input.idempotencyKey)
    throw new Error("Required calendar fields are missing");
  if (!validZone(input.timezone.trim())) throw new Error("A valid IANA timezone is required");
  const agents = await authorizedAgents(viewer);
  const assigned = agents.find((a) => a.id === input.agentId);
  if (!assigned) throw new Error("Forbidden: assigned user is outside the viewer scope");
  if (!viewer.admin && input.agentId !== viewer.id)
    throw new Error("Forbidden: agents may only schedule their own calendar");
  let lead: null | Awaited<ReturnType<typeof getLeadById>> = null;
  if (input.lead?.leadId) {
    if (!input.lead.campaignId) throw new Error("Lead campaign is required");
    if (!viewer.admin && input.lead.campaignId !== viewer.campaignId)
      throw new Error("Forbidden: lead is outside the agent campaign");
    if (!(await campaignAllowed(viewer, input.lead.campaignId)))
      throw new Error("Forbidden: campaign is outside the administrator scope");
    lead = await getLeadById(input.lead.leadId, input.lead.campaignId);
    if (!lead) throw new Error("LeadContext no longer matches the server record");
  }
  if (input.eventType === "appointment" && !lead)
    throw new Error("Appointments require deterministic LeadContext");
  if (input.method === "google_meet") throw new Error("Google Meet is not configured");
  const id = `apt_${randomUUID()}`;
  await withEmailTransaction(async (db) => {
    await db.execute(
      `INSERT INTO artemis_appointments (appointment_id,idempotency_key,lead_id,customer_name,customer_email,customer_phone,agent_id,agent_name,campaign_id,title,description,appointment_type,event_type,start_at,end_at,timezone,status,availability_status,meeting_method,location,task_id,project_id,contact_id,all_day,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE appointment_id=appointment_id`,
      [
        id,
        input.idempotencyKey,
        lead?.leadId ?? null,
        lead?.displayName ?? null,
        lead?.email ?? null,
        lead?.phoneNumber ?? null,
        input.agentId,
        assigned.name,
        lead?.campaignId ?? null,
        input.title.trim(),
        input.description?.trim() || null,
        input.appointmentType || input.eventType,
        input.eventType,
        start,
        end,
        input.timezone.trim(),
        input.status ?? "scheduled",
        input.availabilityStatus,
        input.method ?? "other",
        input.location ?? lead?.normalizedAddress ?? null,
        input.taskId ?? null,
        input.projectId ?? null,
        input.contactId ?? null,
        input.allDay ? 1 : 0,
        viewer.id,
      ],
    );
    const saved = (
      await db.query<AppointmentRow>(
        "SELECT * FROM artemis_appointments WHERE idempotency_key=? LIMIT 1",
        [input.idempotencyKey],
      )
    )[0];
    if (!saved) throw new Error("Calendar event was not persisted");
    if (saved.lead_id)
      await db.execute(
        "INSERT INTO artemis_appointment_activities (activity_id,idempotency_key,appointment_id,lead_id,event_type,actor_id,metadata) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
        [
          `act_${randomUUID()}`,
          `${input.idempotencyKey}:scheduled`,
          saved.appointment_id,
          saved.lead_id,
          "scheduled",
          viewer.id,
          JSON.stringify({ startAt: input.startAt, timezone: input.timezone }),
        ],
      );
  });
  return mapAppointment(
    (
      await emailDb().query<AppointmentRow>(
        "SELECT * FROM artemis_appointments WHERE idempotency_key=? LIMIT 1",
        [input.idempotencyKey],
      )
    )[0]!,
  );
}

export async function createAppointment(input: CreateAppointmentInput) {
  return createEvent({
    ...input,
    eventType: "appointment",
    availabilityStatus: "busy",
    status: "scheduled",
    description: null,
    lead: input.lead,
  });
}

export async function updateEvent(input: UpdateCalendarEventInput) {
  const viewer = await identity(input.surface);
  const current = await permittedEvent(viewer, input.id);
  const start = input.startAt ?? iso(current.start_at);
  const end = input.endAt ?? iso(current.end_at);
  const checked = dates(start, end);
  const zone = (input.timezone ?? current.timezone).trim();
  if (!validZone(zone)) throw new Error("A valid IANA timezone is required");
  const agentId = input.agentId ?? current.agent_id;
  const agents = await authorizedAgents(viewer);
  const assigned = agents.find((a) => a.id === agentId);
  if (!assigned) throw new Error("Forbidden: assigned user is outside the viewer scope");
  if (!viewer.admin && agentId !== viewer.id)
    throw new Error("Forbidden: agents may only modify their own calendar");
  const moved =
    checked.start.getTime() !== new Date(current.start_at).getTime() ||
    checked.end.getTime() !== new Date(current.end_at).getTime();
  await withEmailTransaction(async (db) => {
    await db.execute(
      `UPDATE artemis_appointments SET title=?,description=?,start_at=?,end_at=?,timezone=?,agent_id=?,agent_name=?,appointment_type=?,event_type=?,availability_status=?,status=?,meeting_method=?,location=?,task_id=?,project_id=?,contact_id=?,all_day=? WHERE appointment_id=?`,
      [
        input.title?.trim() || current.title,
        input.description === undefined ? current.description : input.description?.trim() || null,
        checked.start,
        checked.end,
        zone,
        agentId,
        assigned.name,
        input.appointmentType ?? current.appointment_type,
        input.eventType ?? current.event_type,
        input.availabilityStatus ?? current.availability_status,
        input.status ?? current.status,
        input.method ?? current.meeting_method,
        input.location === undefined ? current.location : input.location,
        input.taskId === undefined ? current.task_id : input.taskId,
        input.projectId === undefined ? current.project_id : input.projectId,
        input.contactId === undefined ? current.contact_id : input.contactId,
        input.allDay === undefined ? current.all_day : input.allDay ? 1 : 0,
        input.id,
      ],
    );
    if (moved && current.lead_id)
      await db.execute(
        "INSERT INTO artemis_appointment_activities (activity_id,idempotency_key,appointment_id,lead_id,event_type,actor_id,metadata) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
        [
          `act_${randomUUID()}`,
          `${input.idempotencyKey}:rescheduled`,
          input.id,
          current.lead_id,
          "rescheduled",
          viewer.id,
          JSON.stringify({
            previousStartAt: iso(current.start_at),
            startAt: start,
            endAt: end,
            timezone: zone,
          }),
        ],
      );
    if (moved && current.task_id) {
      const task = (
        await db.query<RowDataPacket & { scheduled_start_at: Date | string | null; scheduled_end_at: Date | string | null }>(
          "SELECT scheduled_start_at,scheduled_end_at FROM artemis_tasks WHERE task_id=? AND deleted_at IS NULL LIMIT 1 FOR UPDATE",
          [current.task_id],
        )
      )[0];
      if (!task) throw new Error("Linked task no longer exists");
      await db.execute(
        "UPDATE artemis_tasks SET scheduled_start_at=?,scheduled_end_at=?,calendar_event_id=? WHERE task_id=?",
        [checked.start, checked.end, input.id, current.task_id],
      );
      await db.execute(
        "INSERT INTO artemis_task_activity (activity_id,idempotency_key,task_id,actor_user_id,action_type,old_value_json,new_value_json) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
        [
          `tact_${randomUUID()}`,
          `${input.idempotencyKey}:task-rescheduled`,
          current.task_id,
          viewer.id,
          "task_rescheduled",
          JSON.stringify({
            startAt: task.scheduled_start_at ? iso(task.scheduled_start_at) : null,
            endAt: task.scheduled_end_at ? iso(task.scheduled_end_at) : null,
          }),
          JSON.stringify({ startAt: start, endAt: end, calendarEventId: input.id }),
        ],
      );
    }
  });
  return mapAppointment(
    (
      await emailDb().query<AppointmentRow>(
        "SELECT * FROM artemis_appointments WHERE appointment_id=?",
        [input.id],
      )
    )[0]!,
  );
}

export async function updateStatus(input: {
  surface: CalendarSurface;
  id: string;
  status: "cancelled" | "completed";
  idempotencyKey: string;
}) {
  const viewer = await identity(input.surface);
  const current = await permittedEvent(viewer, input.id);
  await withEmailTransaction(async (db) => {
    await db.execute("UPDATE artemis_appointments SET status=? WHERE appointment_id=?", [
      input.status,
      input.id,
    ]);
    if (current.lead_id)
      await db.execute(
        "INSERT INTO artemis_appointment_activities (activity_id,idempotency_key,appointment_id,lead_id,event_type,actor_id) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
        [
          `act_${randomUUID()}`,
          input.idempotencyKey,
          input.id,
          current.lead_id,
          input.status,
          viewer.id,
        ],
      );
    if (current.task_id && input.status === "cancelled") {
      await db.execute(
        "UPDATE artemis_tasks SET calendar_event_id=NULL,scheduled_start_at=NULL,scheduled_end_at=NULL WHERE task_id=? AND calendar_event_id=? AND deleted_at IS NULL",
        [current.task_id, input.id],
      );
      await db.execute(
        "INSERT INTO artemis_task_activity (activity_id,idempotency_key,task_id,actor_user_id,action_type,old_value_json,new_value_json) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE activity_id=activity_id",
        [`tact_${randomUUID()}`, `${input.idempotencyKey}:task-unscheduled`, current.task_id, viewer.id, "task_unscheduled", JSON.stringify({ calendarEventId: input.id }), null],
      );
    }
  });
  return { ...mapAppointment(current), status: input.status };
}

export async function checkAvailability(input: {
  surface: CalendarSurface;
  userId: string;
  from: string;
  to: string;
  excludeId?: string;
}): Promise<AvailabilityCheck> {
  const viewer = await identity(input.surface);
  const { start, end } = dates(input.from, input.to);
  const agents = await authorizedAgents(viewer);
  if (!agents.some((a) => a.id === input.userId))
    throw new Error("Forbidden: user is outside the viewer scope");
  const params: unknown[] = [input.userId, end, start];
  let exclude = "";
  if (input.excludeId) {
    exclude = " AND appointment_id<>?";
    params.push(input.excludeId);
  }
  const rows = await emailDb().query<AppointmentRow>(
    `SELECT * FROM artemis_appointments WHERE agent_id=? AND start_at<? AND end_at>? AND status<>'cancelled' AND availability_status IN ('busy','tentative','out_of_office')${exclude} ORDER BY start_at`,
    params,
  );
  return {
    userId: input.userId,
    from: input.from,
    to: input.to,
    available: rows.length === 0,
    conflicts: rows.map((row) => ({
      id: row.appointment_id,
      title: row.title,
      startAt: iso(row.start_at),
      endAt: iso(row.end_at),
      availabilityStatus: row.availability_status,
    })),
  };
}

export async function appointmentContextForAgent(leadId: string) {
  const viewer = await identity("agent");
  return (
    await emailDb().query<AppointmentRow>(
      "SELECT * FROM artemis_appointments WHERE lead_id=? AND agent_id=? AND campaign_id=? AND status<>'cancelled' ORDER BY start_at LIMIT 20",
      [leadId, viewer.id, viewer.campaignId],
    )
  ).map(mapAppointment);
}
export async function getAppointmentTimeline(surface: CalendarSurface, leadId: string) {
  const viewer = await identity(surface);
  if (!leadId) return [];
  const where = ["a.lead_id=?"];
  const params: unknown[] = [leadId];
  if (!viewer.admin) {
    where.push("a.agent_id=?", "a.campaign_id=?");
    params.push(viewer.id, viewer.campaignId);
  }
  const rows = await emailDb().query<
    RowDataPacket & {
      activity_id: string;
      event_type: string;
      occurred_at: Date | string;
      title: string;
      start_at: Date | string;
      timezone: string;
      agent_id: string;
      campaign_id: string | null;
    }
  >(
    `SELECT x.activity_id,x.event_type,x.occurred_at,a.title,a.start_at,a.timezone,a.agent_id,a.campaign_id FROM artemis_appointment_activities x JOIN artemis_appointments a ON a.appointment_id=x.appointment_id WHERE ${where.join(" AND ")} ORDER BY x.occurred_at DESC LIMIT 100`,
    params,
  );
  const scoped =
    viewer.admin && !viewer.unrestrictedAdmin
      ? (
          await Promise.all(
            rows.map(async (row) => ({
              row,
              allowed: await campaignAllowed(viewer, row.campaign_id),
            })),
          )
        )
          .filter((x) => x.allowed)
          .map((x) => x.row)
      : rows;
  return scoped.map((row) => ({
    id: row.activity_id,
    type: row.event_type,
    title: row.title,
    appointmentAt: iso(row.start_at),
    timezone: row.timezone,
    actorId: row.agent_id,
    occurredAt: iso(row.occurred_at),
  }));
}
