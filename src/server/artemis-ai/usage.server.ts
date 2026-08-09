import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ArtemisUsageEvent } from "@/lib/artemis-ai/types";
import { readArtemisAiConfig } from "./config.server";

export async function recordUsage(event: ArtemisUsageEvent) {
  const { dataDir } = readArtemisAiConfig();
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  await appendFile(join(dataDir, "usage.jsonl"), `${JSON.stringify(event)}\n`, { mode: 0o600 });
}

export async function summarizeUsage() {
  const { dataDir } = readArtemisAiConfig();
  let events: ArtemisUsageEvent[] = [];
  try {
    events = (await readFile(join(dataDir, "usage.jsonl"), "utf8"))
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as ArtemisUsageEvent);
  } catch {
    return { events: 0, totals: [], note: "No usage has been recorded." };
  }
  const buckets = new Map<string, Omit<ArtemisUsageEvent, "usageEventId" | "timestamp" | "metadata"> & { day: string }>();
  for (const event of events) {
    const day = event.timestamp.slice(0, 10);
    const key = `${day}:${event.callSessionId}:${event.agentId}:${event.campaignId}:${event.feature}:${event.model}`;
    const current = buckets.get(key) ?? {
      day,
      callSessionId: event.callSessionId,
      agentId: event.agentId,
      campaignId: event.campaignId,
      feature: event.feature,
      model: event.model,
      requestCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      audioSeconds: 0,
      durationMs: 0,
    };
    current.requestCount += event.requestCount;
    current.inputTokens += event.inputTokens;
    current.outputTokens += event.outputTokens;
    current.audioSeconds += event.audioSeconds;
    current.durationMs += event.durationMs;
    buckets.set(key, current);
  }
  return {
    events: events.length,
    totals: [...buckets.values()],
    note: "Usage is measured by call/agent/campaign/feature/day. Dollar estimates require configured account rate data.",
  };
}
