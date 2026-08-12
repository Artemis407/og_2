import { createServerFn } from "@tanstack/react-start";
import type { CalendarEventInput, CalendarFilters, CalendarSurface, CreateAppointmentInput, UpdateCalendarEventInput } from "@/services/calendar/types";

const surface = (value: unknown): CalendarSurface => {
  if (value === "agent" || value === "admin") return value;
  throw new Error("Invalid calendar surface");
};

export const getCalendarBootstrap = createServerFn({ method: "GET" })
  .inputValidator((input: { surface: CalendarSurface }) => ({ surface: surface(input?.surface) }))
  .handler(async ({ data }) => (await import("@/server/calendar/service.server")).getBootstrap(data.surface));

export const listCalendarAppointments = createServerFn({ method: "GET" })
  .inputValidator((input: { surface: CalendarSurface; from: string; to: string; filters?: CalendarFilters }) => ({
    surface: surface(input?.surface), from: String(input?.from ?? ""), to: String(input?.to ?? ""), filters: input?.filters ?? {},
  }))
  .handler(async ({ data }) => (await import("@/server/calendar/service.server")).listAppointments(data));

export const createCalendarAppointment = createServerFn({ method: "POST" })
  .inputValidator((input: CreateAppointmentInput) => ({
    ...input, surface: surface(input?.surface), title: String(input?.title ?? "").slice(0, 200),
    appointmentType: String(input?.appointmentType ?? "").slice(0, 80), startAt: String(input?.startAt ?? ""),
    endAt: String(input?.endAt ?? ""), timezone: String(input?.timezone ?? "").slice(0, 80),
    agentId: String(input?.agentId ?? "").slice(0, 32), idempotencyKey: String(input?.idempotencyKey ?? "").slice(0, 100),
    lead: { ...input.lead, leadId: String(input?.lead?.leadId ?? "").slice(0, 32), campaignId: String(input?.lead?.campaignId ?? "").slice(0, 32), name: String(input?.lead?.name ?? "").slice(0, 200) },
  }))
  .handler(async ({ data }) => (await import("@/server/calendar/service.server")).createAppointment(data));

export const updateCalendarAppointmentStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { surface: CalendarSurface; id: string; status: "cancelled" | "completed"; idempotencyKey: string }) => ({
    surface: surface(input?.surface), id: String(input?.id ?? "").slice(0, 64), status: input.status, idempotencyKey: String(input?.idempotencyKey ?? "").slice(0, 100),
  }))
  .handler(async ({ data }) => (await import("@/server/calendar/service.server")).updateStatus(data));

export const getAppointmentTimeline = createServerFn({ method: "GET" })
  .inputValidator((input: { surface: CalendarSurface; leadId: string }) => ({ surface: surface(input?.surface), leadId: String(input?.leadId ?? "").slice(0, 32) }))
  .handler(async ({ data }) => (await import("@/server/calendar/service.server")).getAppointmentTimeline(data.surface, data.leadId));

const eventInput = <T extends CalendarEventInput>(input:T):T => ({
  ...input,
  surface: surface(input?.surface),
  title: String(input?.title ?? "").slice(0, 200),
  description: input.description ? String(input.description).slice(0, 10_000) : null,
  startAt: String(input?.startAt ?? ""), endAt: String(input?.endAt ?? ""),
  timezone: String(input?.timezone ?? "").trim().slice(0, 80), agentId: String(input?.agentId ?? "").slice(0, 32),
  appointmentType: input.appointmentType ? String(input.appointmentType).slice(0, 80) : undefined,
  location: input.location ? String(input.location).slice(0, 500) : null,
  taskId: input.taskId ? String(input.taskId).slice(0, 64) : null, projectId: input.projectId ? String(input.projectId).slice(0, 64) : null,
  contactId: input.contactId ? String(input.contactId).slice(0, 64) : null, idempotencyKey: String(input?.idempotencyKey ?? "").slice(0, 100),
  lead: input.lead ? { ...input.lead, leadId: String(input.lead.leadId ?? "").slice(0, 32), campaignId: String(input.lead.campaignId ?? "").slice(0, 32), name: String(input.lead.name ?? "").slice(0, 200) } : null,
});

export const createCalendarEvent = createServerFn({ method: "POST" })
  .inputValidator((input:CalendarEventInput)=>eventInput(input))
  .handler(async({data})=>(await import("@/server/calendar/service.server")).createEvent(data));

export const updateCalendarEvent = createServerFn({ method: "POST" })
  .inputValidator((input:UpdateCalendarEventInput)=>({ ...input, surface:surface(input?.surface), id:String(input?.id??"").slice(0,64), idempotencyKey:String(input?.idempotencyKey??"").slice(0,100), title:input.title===undefined?undefined:String(input.title).slice(0,200), description:input.description===undefined?undefined:input.description?String(input.description).slice(0,10_000):null, startAt:input.startAt===undefined?undefined:String(input.startAt), endAt:input.endAt===undefined?undefined:String(input.endAt), timezone:input.timezone===undefined?undefined:String(input.timezone).trim().slice(0,80), agentId:input.agentId===undefined?undefined:String(input.agentId).slice(0,32) }))
  .handler(async({data})=>(await import("@/server/calendar/service.server")).updateEvent(data));

export const checkCalendarAvailability = createServerFn({ method: "GET" })
  .inputValidator((input:{surface:CalendarSurface;userId:string;from:string;to:string;excludeId?:string})=>({surface:surface(input?.surface),userId:String(input?.userId??"").slice(0,32),from:String(input?.from??""),to:String(input?.to??""),excludeId:input.excludeId?String(input.excludeId).slice(0,64):undefined}))
  .handler(async({data})=>(await import("@/server/calendar/service.server")).checkAvailability(data));
