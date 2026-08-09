import { createServerFn } from "@tanstack/react-start";

export const setVicidialAgentReady = createServerFn({ method: "POST" })
  .inputValidator((input: { ready: boolean; pauseCode?: string }) => ({ ready: Boolean(input?.ready), pauseCode: String(input?.pauseCode ?? "").slice(0, 6) }))
  .handler(async ({ data }) => (await import("@/server/vicidial/control.server")).setAgentReady(data.ready, data.pauseCode));

export const submitVicidialDisposition = createServerFn({ method: "POST" })
  .inputValidator((input: { status: string; notes?: string }) => ({ status: String(input?.status ?? "").slice(0, 6), notes: String(input?.notes ?? "").slice(0, 255) }))
  .handler(async ({ data }) => (await import("@/server/vicidial/control.server")).dispositionCurrentLead(data.status, data.notes));

export const requestVicidialManualDial = createServerFn({ method: "POST" })
  .inputValidator((input: { phone: string }) => ({ phone: String(input?.phone ?? "").slice(0, 24) }))
  .handler(async ({ data }) => (await import("@/server/vicidial/control.server")).queueManualDial(data.phone));
