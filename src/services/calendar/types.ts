export type CalendarSurface = "agent" | "admin";
export type AppointmentStatus = "scheduled" | "confirmed" | "completed" | "cancelled";
export type AppointmentMethod = "phone" | "onsite" | "google_meet" | "other";
export type CalendarView = "day" | "week" | "month";
export type CalendarEventType = "appointment" | "time_block" | "task" | "out_of_office";
export type AvailabilityStatus = "available" | "busy" | "tentative" | "out_of_office";

export type CalendarLeadContext = {
  leadId: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  campaignId: string;
  assignedAgentId?: string | null;
};

export type CalendarAppointment = {
  id: string;
  title: string;
  appointmentType: string;
  startAt: string;
  endAt: string;
  timezone: string;
  status: AppointmentStatus;
  method: AppointmentMethod;
  location: string | null;
  leadId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  agentId: string;
  agentName: string;
  campaignId: string | null;
  createdAt: string;
  meetingUrl: string | null;
  confirmationEmailStatus: "not_requested" | "pending" | "delivered" | "failed";
  confirmationSmsStatus: "not_requested" | "pending" | "delivered" | "failed";
  description: string | null;
  eventType: CalendarEventType;
  availabilityStatus: AvailabilityStatus;
  taskId: string | null;
  projectId: string | null;
  contactId: string | null;
  allDay: boolean;
  updatedAt: string;
  conflicts?: string[];
};

export type CalendarFilters = {
  agentId?: string;
  campaignId?: string;
  appointmentType?: string;
  status?: AppointmentStatus;
  leadId?: string;
};

export type CalendarBootstrap = {
  viewer: { id: string; name: string; role: "agent" | "admin"; timezone: string };
  agents: { id: string; name: string }[];
  capabilities: {
    viewTeam: boolean;
    create: boolean;
    reschedule: boolean;
    cancel: boolean;
    availability: boolean;
    googleCalendar: false;
    googleMeet: false;
    sms: false;
  };
  integrationStatus: {
    availability: "calendar_blocks";
    googleCalendar: "not_configured";
    googleMeet: "not_configured";
    sms: "not_configured";
  };
};

export type CalendarEventInput = {
  surface: CalendarSurface;
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  agentId: string;
  eventType: CalendarEventType;
  availabilityStatus: AvailabilityStatus;
  status?: AppointmentStatus;
  appointmentType?: string;
  method?: AppointmentMethod;
  location?: string | null;
  lead?: CalendarLeadContext | null;
  taskId?: string | null;
  projectId?: string | null;
  contactId?: string | null;
  allDay?: boolean;
  idempotencyKey: string;
};

export type UpdateCalendarEventInput = Partial<Omit<CalendarEventInput, "surface" | "idempotencyKey">> & {
  surface: CalendarSurface;
  id: string;
  idempotencyKey: string;
};

export type AvailabilityCheck = {
  userId: string;
  from: string;
  to: string;
  available: boolean;
  conflicts: { id: string; title: string; startAt: string; endAt: string; availabilityStatus: AvailabilityStatus }[];
};

export type CreateAppointmentInput = {
  surface: CalendarSurface;
  title: string;
  appointmentType: string;
  startAt: string;
  endAt: string;
  timezone: string;
  method: AppointmentMethod;
  location?: string | null;
  lead: CalendarLeadContext;
  agentId: string;
  idempotencyKey: string;
};
