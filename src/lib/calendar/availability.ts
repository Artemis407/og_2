import type { AvailabilityStatus, CalendarAppointment } from "@/services/calendar/types";

export const OCCUPIED_STATUSES = new Set<AvailabilityStatus>(["busy", "tentative", "out_of_office"]);

export function eventsOverlap(aStart: string | Date, aEnd: string | Date, bStart: string | Date, bEnd: string | Date) {
  return new Date(aStart).getTime() < new Date(bEnd).getTime() && new Date(aEnd).getTime() > new Date(bStart).getTime();
}

export function findEventConflicts(events: CalendarAppointment[]) {
  const conflicts = new Map<string, string[]>();
  const occupied = events.filter((event) => event.status !== "cancelled" && OCCUPIED_STATUSES.has(event.availabilityStatus));
  for (let left = 0; left < occupied.length; left++) {
    for (let right = left + 1; right < occupied.length; right++) {
      const a = occupied[left]!; const b = occupied[right]!;
      if (a.agentId === b.agentId && eventsOverlap(a.startAt, a.endAt, b.startAt, b.endAt)) {
        conflicts.set(a.id, [...(conflicts.get(a.id) ?? []), b.id]);
        conflicts.set(b.id, [...(conflicts.get(b.id) ?? []), a.id]);
      }
    }
  }
  return conflicts;
}

export function isUserAvailable(events: CalendarAppointment[], userId: string, from: string, to: string, excludeId?: string) {
  return !events.some((event) => event.id !== excludeId && event.agentId === userId && event.status !== "cancelled" && OCCUPIED_STATUSES.has(event.availabilityStatus) && eventsOverlap(event.startAt, event.endAt, from, to));
}
