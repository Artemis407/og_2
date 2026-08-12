import { describe, expect, it } from "vitest";
import { eventsOverlap, findEventConflicts, isUserAvailable } from "./availability";
import type { CalendarAppointment } from "@/services/calendar/types";

const event=(id:string,startAt:string,endAt:string,patch:Partial<CalendarAppointment>={}):CalendarAppointment=>({id,title:id,description:null,appointmentType:"time_block",eventType:"time_block",startAt,endAt,timezone:"UTC",status:"scheduled",availabilityStatus:"busy",method:"other",location:null,leadId:null,customerName:null,customerEmail:null,customerPhone:null,agentId:"agent-1",agentName:"Agent",campaignId:null,createdAt:startAt,updatedAt:startAt,meetingUrl:null,taskId:null,projectId:null,contactId:null,allDay:false,confirmationEmailStatus:"not_requested",confirmationSmsStatus:"not_requested",...patch});

describe("calendar availability",()=>{
  it("uses half-open overlap boundaries",()=>{expect(eventsOverlap("2026-08-12T08:00:00Z","2026-08-12T09:00:00Z","2026-08-12T08:30:00Z","2026-08-12T09:30:00Z")).toBe(true);expect(eventsOverlap("2026-08-12T08:00:00Z","2026-08-12T09:00:00Z","2026-08-12T09:00:00Z","2026-08-12T10:00:00Z")).toBe(false)});
  it("flags overlapping occupied blocks for the same user",()=>{const events=[event("a","2026-08-12T08:00:00Z","2026-08-12T09:00:00Z"),event("b","2026-08-12T08:15:00Z","2026-08-12T09:45:00Z"),event("c","2026-08-12T08:15:00Z","2026-08-12T09:45:00Z",{agentId:"agent-2"})];expect(findEventConflicts(events).get("a")).toEqual(["b"]);expect(findEventConflicts(events).has("c")).toBe(false)});
  it("treats free and cancelled records as available",()=>{const events=[event("free","2026-08-12T08:00:00Z","2026-08-12T09:00:00Z",{availabilityStatus:"available"}),event("cancelled","2026-08-12T08:00:00Z","2026-08-12T09:00:00Z",{status:"cancelled"})];expect(isUserAvailable(events,"agent-1","2026-08-12T08:15:00Z","2026-08-12T08:45:00Z")).toBe(true)});
});
