import { randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { ArtemisAiEvent } from "@/lib/artemis-ai/types";
import { readArtemisAiConfig } from "./config.server";

type Subscriber = (event: ArtemisAiEvent) => void;
const globalBus = globalThis as typeof globalThis & {
  __artemisAiSubscribers?: Map<string, Set<Subscriber>>;
  __artemisAiRecent?: Map<string, ArtemisAiEvent[]>;
};
const subscribers: Map<string, Set<Subscriber>> = (globalBus.__artemisAiSubscribers ??= new Map<
  string,
  Set<Subscriber>
>());
const recent: Map<string, ArtemisAiEvent[]> = (globalBus.__artemisAiRecent ??= new Map<
  string,
  ArtemisAiEvent[]
>());

export function createAiEvent(
  callSessionId: string,
  eventType: ArtemisAiEvent["eventType"],
  source: ArtemisAiEvent["source"],
  payload: Record<string, unknown>,
): ArtemisAiEvent {
  return {
    eventId: randomUUID(),
    callSessionId,
    timestamp: new Date().toISOString(),
    eventType,
    source,
    payload,
  };
}

export async function publishAiEvent(event: ArtemisAiEvent, persist = false): Promise<void> {
  const bucket = recent.get(event.callSessionId) ?? [];
  recent.set(event.callSessionId, [...bucket.slice(-199), event]);
  subscribers.get(event.callSessionId)?.forEach((listener) => listener(event));
  if (persist) {
    const { dataDir } = readArtemisAiConfig();
    await mkdir(dataDir, { recursive: true, mode: 0o700 });
    await appendFile(join(dataDir, "events.jsonl"), `${JSON.stringify(event)}\n`, { mode: 0o600 });
  }
}

export function subscribeAiEvents(callSessionId: string, listener: Subscriber): () => void {
  const bucket = subscribers.get(callSessionId) ?? new Set<Subscriber>();
  bucket.add(listener);
  subscribers.set(callSessionId, bucket);
  return () => {
    bucket.delete(listener);
    if (!bucket.size) subscribers.delete(callSessionId);
  };
}

export function recentAiEvents(callSessionId: string): ArtemisAiEvent[] {
  return recent.get(callSessionId) ?? [];
}
