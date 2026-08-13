import { createServer } from "node:http";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import WebSocket, { WebSocketServer } from "ws";
import type {
  ArtemisCallSession,
  ArtemisSpeaker,
  ArtemisUsageEvent,
  TranscriptUtterance,
} from "../src/lib/artemis-ai/types";
import {
  BoundedFrameBuffer,
  buildDirectionalCapturePlan,
  isLoopbackAddress,
  selectScopedAriChannels,
  assertCustomerIsolatedRoute,
} from "../src/lib/artemis-ai/media-runtime";

type GatewayState = "DISABLED" | "STARTING" | "READY" | "OBSERVING" | "DEGRADED" | "FAILED";
type AriChannel = { id: string; name: string; state: string; creationtime?: string };
type InternalContext = {
  eligible: boolean;
  reason: string | null;
  callSession?: ArtemisCallSession;
  liveStatus?: string | null;
};
type ExpectedStream = {
  streamId: string;
  callSession: ArtemisCallSession;
  speaker: ArtemisSpeaker;
  targetChannelId: string;
  createdAt: number;
  source: "CALL_AGENT" | "CALL_CUSTOMER";
  participantId: string | null;
  asteriskUniqueId: string;
  linkedId: string | null;
};
type ObserverLeg = ExpectedStream & {
  snoopId: string;
  bridgeId: string;
  externalId: string;
};
type Observation = { callSessionId: string; legs: ObserverLeg[]; missingPolls: number };

const required = [
  "OPENAI_API_KEY",
  "ASTERISK_ARI_USERNAME",
  "ASTERISK_ARI_PASSWORD",
  "ARTEMIS_MEDIA_INTERNAL_TOKEN",
] as const;
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing required media configuration: ${name}`);
}

const config = {
  bindHost: process.env.ARTEMIS_MEDIA_BIND_HOST || "127.0.0.1",
  port: Number(process.env.ARTEMIS_MEDIA_PORT || 4180),
  appBase: process.env.ARTEMIS_INTERNAL_BASE_URL || "http://127.0.0.1:4173",
  ariBase: process.env.ASTERISK_ARI_BASE_URL || "http://127.0.0.1:8088/ari",
  ariUser: process.env.ASTERISK_ARI_USERNAME!,
  ariPassword: process.env.ASTERISK_ARI_PASSWORD!,
  internalToken: process.env.ARTEMIS_MEDIA_INTERNAL_TOKEN!,
  openAiKey: process.env.OPENAI_API_KEY!,
  realtimeModel:
    process.env.ARTEMIS_MODEL_TRANSCRIPTION ||
    process.env.ARTEMIS_AI_REALTIME_MODEL ||
    "gpt-transcribe",
  phoneExtension: process.env.ARTEMIS_MEDIA_PHONE_EXTENSION || "1001",
  dataDir: process.env.ARTEMIS_AI_DATA_DIR || "/var/lib/artemis-ai",
  pollMs: Math.max(500, Number(process.env.ARTEMIS_MEDIA_POLL_MS || 750)),
};

let gatewayState: GatewayState = "STARTING";
let activeObservation: Observation | null = null;
let lastErrorCode: string | null = null;
let mediaFrames = 0;
let mediaBytes = 0;
let droppedFrames = 0;
let transcriptFinals = 0;
let openAiFailures = 0;
let lastMediaAt: number | null = null;
const expectedStreams = new Map<string, ExpectedStream>();
const connectedStreams = new Map<string, MediaStream>();
const testLegs = new Map<string, ObserverLeg>();
const transcriptFinalsByStream = new Map<string, number>();

function internalAuthorized(request: import("node:http").IncomingMessage) {
  return request.socket.remoteAddress !== undefined &&
    isLoopbackAddress(request.socket.remoteAddress) &&
    request.headers["x-artemis-media-token"] === config.internalToken;
}

function safeCode(error: unknown) {
  const value = error instanceof Error ? error.message : String(error);
  return value.replace(/[^A-Za-z0-9_.:-]/g, "_").slice(0, 120);
}

function writeHealth() {
  mkdirSync(config.dataDir, { recursive: true, mode: 0o700 });
  const health = {
    state: gatewayState,
    observingStreams: connectedStreams.size,
    expectedStreams: expectedStreams.size,
    mediaLatencyMs: lastMediaAt ? Math.max(0, Date.now() - lastMediaAt) : null,
    mediaFrames,
    mediaBytes,
    droppedFrames,
    transcriptFinals,
    openAiFailures,
    streams: activeObservation?.legs.map((leg) => ({
      speaker: leg.speaker,
      targetChannelId: leg.targetChannelId,
      snoopId: leg.snoopId,
      spyDirection: leg.spyDirection,
      frames: connectedStreams.get(leg.streamId)?.frameCount ?? 0,
      bytes: connectedStreams.get(leg.streamId)?.byteCount ?? 0,
      audioSeconds: (connectedStreams.get(leg.streamId)?.byteCount ?? 0) / 8_000,
      transcriptFinals: transcriptFinalsByStream.get(leg.streamId) ?? 0,
      source: leg.source,
      participantId: leg.participantId,
      asteriskUniqueId: leg.asteriskUniqueId,
      linkedId: leg.linkedId,
      callSessionId: leg.callSession.callSessionId,
      campaignId: leg.callSession.campaignId,
      leadId: leg.callSession.vicidialLeadId,
    })) ?? [],
    lastErrorCode,
    memoryRssBytes: process.memoryUsage().rss,
    updatedAt: new Date().toISOString(),
  };
  const temp = join(config.dataDir, `.media-health-${process.pid}.tmp`);
  writeFileSync(temp, JSON.stringify(health), { mode: 0o600 });
  renameSync(temp, join(config.dataDir, "media-health.json"));
}

const basicAuth = `Basic ${Buffer.from(`${config.ariUser}:${config.ariPassword}`).toString("base64")}`;

let ariEventSocket: WebSocket | null = null;
let ariReconnectAttempt = 0;
let shuttingDown = false;
function connectAriEvents() {
  const ariEventsUrl = config.ariBase.replace(/^http/, "ws").replace(/\/ari$/, "/ari/events");
  const url = `${ariEventsUrl}?app=${encodeURIComponent("artemis-media")}&subscribeAll=false`;
  ariEventSocket = new WebSocket(url, {
    headers: { Authorization: basicAuth },
    handshakeTimeout: 4_000,
  });
  ariEventSocket.on("open", () => {
    ariReconnectAttempt = 0;
    if (!activeObservation) gatewayState = "READY";
    lastErrorCode = null;
  });
  ariEventSocket.on("message", () => undefined);
  ariEventSocket.on("error", () => {
    lastErrorCode = "ARI_EVENT_SOCKET_ERROR";
    if (!activeObservation) gatewayState = "DEGRADED";
  });
  ariEventSocket.on("close", () => {
    ariEventSocket = null;
    if (shuttingDown) return;
    if (!activeObservation) gatewayState = "DEGRADED";
    const delay = Math.min(10_000, 500 * 2 ** Math.min(ariReconnectAttempt, 4));
    ariReconnectAttempt += 1;
    setTimeout(connectAriEvents, delay);
  });
}
async function ari<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${config.ariBase}${path}`, {
    ...init,
    headers: { authorization: basicAuth, ...(init.headers || {}) },
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) throw new Error(`ARI_${response.status}_${path.split("?")[0]}`);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function internal<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${config.appBase}${path}`, {
    ...init,
    headers: {
      "x-artemis-media-token": config.internalToken,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`ARTEMIS_${response.status}_${path}`);
  return (await response.json()) as T;
}

async function createObserverLeg(
  callSession: ArtemisCallSession,
  speaker: ArtemisSpeaker,
  targetChannelId: string,
  spyDirection: "in" | "out" | "both" = "in",
): Promise<ObserverLeg> {
  assertCustomerIsolatedRoute({
    speaker: speaker === "CUSTOMER" ? "CUSTOMER" : "AGENT",
    spyDirection,
    whisperDirection: "none",
    outputDestination: "agent-ui",
  });
  const streamId = randomUUID();
  const snoopId = `artemis-snoop-${streamId}`;
  const bridgeId = `artemis-bridge-${streamId}`;
  const externalId = `artemis-media-${streamId}`;
  const expected: ExpectedStream = {
    streamId,
    callSession,
    speaker,
    targetChannelId,
    createdAt: Date.now(),
    source: speaker === "AGENT" ? "CALL_AGENT" : "CALL_CUSTOMER",
    participantId: speaker === "AGENT" ? callSession.agentId : callSession.vicidialLeadId,
    asteriskUniqueId: targetChannelId,
    linkedId: null,
  };
  expectedStreams.set(streamId, expected);
  try {
    await ari(
      `/channels/${encodeURIComponent(targetChannelId)}/snoop/${encodeURIComponent(snoopId)}?app=artemis-media&spy=${spyDirection}&whisper=none`,
      { method: "POST" },
    );
    await ari(
      `/bridges/${encodeURIComponent(bridgeId)}?type=mixing,proxy_media&name=${encodeURIComponent(`Artemis ${speaker}`)}`,
      { method: "POST" },
    );
    await ari(
      `/bridges/${encodeURIComponent(bridgeId)}/addChannel?channel=${encodeURIComponent(snoopId)}`,
      { method: "POST" },
    );
    const query = new URLSearchParams({
      app: "artemis-media",
      external_host: "artemis_media",
      format: "ulaw",
      channelId: externalId,
      transport: "websocket",
      encapsulation: "none",
      connection_type: "client",
      direction: "both",
      transport_data: "f(json)d(in)",
    });
    await ari(`/channels/externalMedia?${query}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        variables: {
          ARTEMIS_STREAM_ID: streamId,
          ARTEMIS_CALL_SESSION_ID: callSession.callSessionId,
          ARTEMIS_SPEAKER: speaker,
        },
      }),
    });
    await ari(
      `/bridges/${encodeURIComponent(bridgeId)}/addChannel?channel=${encodeURIComponent(externalId)}`,
      { method: "POST" },
    );
    return { ...expected, snoopId, bridgeId, externalId };
  } catch (error) {
    expectedStreams.delete(streamId);
    await cleanupIds({ snoopId, bridgeId, externalId });
    throw error;
  }
}

async function cleanupIds(ids: { snoopId: string; bridgeId: string; externalId: string }) {
  await Promise.allSettled([
    ari(`/channels/${encodeURIComponent(ids.externalId)}`, { method: "DELETE" }),
    ari(`/channels/${encodeURIComponent(ids.snoopId)}`, { method: "DELETE" }),
    ari(`/bridges/${encodeURIComponent(ids.bridgeId)}`, { method: "DELETE" }),
  ]);
}

async function detachObservation(reason: string) {
  const observation = activeObservation;
  activeObservation = null;
  if (!observation) return;
  for (const leg of observation.legs) {
    expectedStreams.delete(leg.streamId);
    transcriptFinalsByStream.delete(leg.streamId);
    connectedStreams.get(leg.streamId)?.close(`detach:${reason}`);
    await cleanupIds(leg);
  }
  void internal("/api/ai/internal/finalize", {
    method: "POST",
    body: JSON.stringify({ callSessionId: observation.callSessionId, reason }),
  }).catch(() => undefined);
  gatewayState = "READY";
}

async function attachObservation(callSession: ArtemisCallSession, channels: AriChannel[]) {
  const { agent, customer } = selectScopedAriChannels(channels, config.phoneExtension);
  if (!agent || !customer) throw new Error("SCOPED_CHANNELS_NOT_READY");
  const observedSession: ArtemisCallSession = {
    ...callSession,
    agentChannelId: agent.id,
    customerChannelId: customer.id,
    asteriskUniqueIds: [agent.id, customer.id],
  };
  const linkedIds = new Map<string, string | null>();
  await Promise.all([agent, customer].map(async (channel) => {
    const result = await ari<{ value?: string }>(`/channels/${encodeURIComponent(channel.id)}/variable?variable=${encodeURIComponent("CHANNEL(linkedid)")}`).catch(() => null);
    linkedIds.set(channel.id, result?.value || null);
  }));
  const legs: ObserverLeg[] = [];
  try {
    for (const capture of buildDirectionalCapturePlan(agent.id, customer.id))
      {
        const leg = await createObserverLeg(
          observedSession,
          capture.speaker,
          capture.targetChannelId,
          capture.spyDirection,
        );
        leg.linkedId = linkedIds.get(capture.targetChannelId) ?? null;
        legs.push(leg);
      }
    activeObservation = { callSessionId: callSession.callSessionId, legs, missingPolls: 0 };
    gatewayState = "OBSERVING";
  } catch (error) {
    for (const leg of legs) {
      expectedStreams.delete(leg.streamId);
      await cleanupIds(leg);
    }
    throw error;
  }
}

async function controllerTick() {
  try {
    const context = await internal<InternalContext>("/api/ai/internal/context");
    if (!context.eligible || !context.callSession?.policy.transcription) {
      await detachObservation(context.eligible ? "policy-off" : "call-ineligible");
      gatewayState = "READY";
      lastErrorCode = null;
      return;
    }
    const channels = await ari<AriChannel[]>("/channels");
    const scoped = selectScopedAriChannels(channels, config.phoneExtension);
    if (activeObservation) {
      if (activeObservation.callSessionId !== context.callSession.callSessionId) {
        await detachObservation("call-changed");
      } else if (!scoped.agent || !scoped.customer) {
        activeObservation.missingPolls += 1;
        if (activeObservation.missingPolls >= 3) await detachObservation("source-ended");
        return;
      } else {
        activeObservation.missingPolls = 0;
        return;
      }
    }
    if (!scoped.agent || !scoped.customer) {
      gatewayState = "READY";
      lastErrorCode = null;
      return;
    }
    await attachObservation(context.callSession, channels);
    lastErrorCode = null;
  } catch (error) {
    lastErrorCode = safeCode(error);
    gatewayState = activeObservation ? "DEGRADED" : "READY";
  }
}

class RealtimeTranscriber {
  private socket: WebSocket | null = null;
  private queue = new BoundedFrameBuffer<Buffer>(400);
  private partials = new Map<string, { text: string; startedAt: string; lastSentAt: number }>();
  private speechEnded = new Map<string, string>();
  private openedAt = Date.now();
  private audioBytes = 0;
  private requestCount = 0;
  private retries = 0;
  private closing = false;
  private reconnectTimer: NodeJS.Timeout | null = null;

  constructor(private readonly stream: ExpectedStream) {
    this.connect();
  }

  private connect() {
    this.requestCount += 1;
    const url = "wss://api.openai.com/v1/realtime?intent=transcription";
    this.socket = new WebSocket(url, {
      headers: { Authorization: `Bearer ${config.openAiKey}` },
      handshakeTimeout: 10_000,
    });
    this.socket.on("open", () => {
      this.socket?.send(
        JSON.stringify({
          type: "session.update",
          session: {
            type: "transcription",
            audio: {
              input: {
                format: { type: "audio/pcmu" },
                transcription: { model: config.realtimeModel, language: "en" },
                turn_detection: {
                  type: "server_vad",
                  threshold: 0.5,
                  prefix_padding_ms: 300,
                  silence_duration_ms: 500,
                },
              },
            },
          },
        }),
      );
      for (const frame of this.queue.drain()) this.append(frame);
    });
    this.socket.on("message", (data) => this.onMessage(data));
    this.socket.on("error", () => {
      openAiFailures += 1;
      lastErrorCode = "OPENAI_REALTIME_ERROR";
      gatewayState = "DEGRADED";
    });
    this.socket.on("close", () => {
      this.socket = null;
      if (this.closing || activeObservation?.callSessionId !== this.stream.callSession.callSessionId)
        return;
      openAiFailures += 1;
      if (this.retries >= 3) {
        lastErrorCode = "OPENAI_REALTIME_RETRY_EXHAUSTED";
        gatewayState = "DEGRADED";
        return;
      }
      const delay = 500 * 2 ** this.retries;
      this.retries += 1;
      this.reconnectTimer = setTimeout(() => this.connect(), delay);
    });
  }

  push(frame: Buffer) {
    this.audioBytes += frame.length;
    if (this.socket?.readyState === WebSocket.OPEN) {
      if (this.socket.bufferedAmount > 1_000_000) {
        droppedFrames += 1;
        return;
      }
      this.append(frame);
      return;
    }
    const before = this.queue.dropped;
    this.queue.push(frame);
    droppedFrames += this.queue.dropped - before;
  }

  private append(frame: Buffer) {
    this.socket?.send(
      JSON.stringify({ type: "input_audio_buffer.append", audio: frame.toString("base64") }),
    );
  }

  private onMessage(data: WebSocket.RawData) {
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(data.toString()) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = String(event.type || "");
    if (type === "error") {
      openAiFailures += 1;
      lastErrorCode = `OPENAI_${String((event.error as { code?: string })?.code || "ERROR")}`;
      gatewayState = "DEGRADED";
      return;
    }
    const itemId = String(event.item_id || "");
    if (!itemId) return;
    if (type === "input_audio_buffer.speech_stopped") {
      this.speechEnded.set(itemId, new Date().toISOString());
      return;
    }
    if (type === "conversation.item.input_audio_transcription.delta") {
      const current = this.partials.get(itemId) ?? {
        text: "",
        startedAt: new Date().toISOString(),
        lastSentAt: 0,
      };
      current.text += String(event.delta || "");
      this.partials.set(itemId, current);
      if (Date.now() - current.lastSentAt >= 250 && current.text.trim()) {
        current.lastSentAt = Date.now();
        void this.sendTranscript(itemId, current.text, current.startedAt, null, false);
      }
    }
    if (type === "conversation.item.input_audio_transcription.completed") {
      const current = this.partials.get(itemId);
      const text = String(event.transcript || current?.text || "").trim();
      this.partials.delete(itemId);
      if (text) {
        transcriptFinals += 1;
        transcriptFinalsByStream.set(this.stream.streamId, (transcriptFinalsByStream.get(this.stream.streamId) ?? 0) + 1);
        void this.sendTranscript(
          itemId,
          text,
          current?.startedAt || new Date().toISOString(),
          this.speechEnded.get(itemId) || new Date().toISOString(),
          true,
        );
        this.speechEnded.delete(itemId);
      }
    }
  }

  private async sendTranscript(
    itemId: string,
    text: string,
    startedAt: string,
    endedAt: string | null,
    final: boolean,
  ) {
    const utterance: TranscriptUtterance = {
      callSessionId: this.stream.callSession.callSessionId,
      utteranceId: `${this.stream.speaker.toLowerCase()}-${itemId}`,
      speaker: this.stream.speaker,
      text,
      startedAt,
      endedAt,
      final,
      confidenceOrMetadata: {
        model: config.realtimeModel,
        source: "asterisk-snoop",
        audioSource: this.stream.source,
        participantId: this.stream.participantId,
        asteriskChannelId: this.stream.targetChannelId,
        asteriskUniqueId: this.stream.asteriskUniqueId,
        linkedId: this.stream.linkedId,
        campaignId: this.stream.callSession.campaignId,
        leadId: this.stream.callSession.vicidialLeadId,
        finalizedAt: final ? new Date().toISOString() : null,
      },
    };
    try {
      await internal("/api/ai/internal/transcript", {
        method: "POST",
        body: JSON.stringify(utterance),
      });
    } catch (error) {
      lastErrorCode = safeCode(error);
    }
  }

  async close(reason: string) {
    this.closing = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.socket?.close(1000, reason.slice(0, 100));
    const audioSeconds = this.audioBytes / 8_000;
    const usage: ArtemisUsageEvent = {
      usageEventId: randomUUID(),
      callSessionId: this.stream.callSession.callSessionId,
      timestamp: new Date().toISOString(),
      agentId: this.stream.callSession.agentId,
      campaignId: this.stream.callSession.campaignId,
      feature: "transcription",
      model: config.realtimeModel,
      requestCount: this.requestCount,
      inputTokens: 0,
      outputTokens: 0,
      audioSeconds,
      durationMs: Date.now() - this.openedAt,
      metadata: { speaker: this.stream.speaker, bytes: this.audioBytes },
    };
    await internal("/api/ai/internal/usage", {
      method: "POST",
      body: JSON.stringify(usage),
    }).catch(() => undefined);
  }
}

class MediaStream {
  private transcriber: RealtimeTranscriber;
  private closed = false;
  frameCount = 0;
  byteCount = 0;
  constructor(
    readonly expected: ExpectedStream,
    private readonly socket: WebSocket,
  ) {
    this.transcriber = new RealtimeTranscriber(expected);
  }
  push(frame: Buffer) {
    this.frameCount += 1;
    this.byteCount += frame.length;
    mediaFrames += 1;
    mediaBytes += frame.length;
    lastMediaAt = Date.now();
    this.transcriber.push(frame);
  }
  close(reason: string) {
    if (this.closed) return;
    this.closed = true;
    void this.transcriber.close(reason);
    if (this.socket.readyState === WebSocket.OPEN) this.socket.close(1000, reason.slice(0, 100));
    connectedStreams.delete(this.expected.streamId);
  }
}

const httpServer = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ state: gatewayState, observingStreams: connectedStreams.size }));
    return;
  }
  if (request.url === "/internal/test-stream" && request.method === "POST") {
    if (!internalAuthorized(request)) {
      response.writeHead(403).end();
      return;
    }
    const chunks: Buffer[] = [];
    request.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    request.on("end", async () => {
      try {
        const input = JSON.parse(Buffer.concat(chunks).toString()) as {
          targetChannelId: string;
          speaker: ArtemisSpeaker;
          spyDirection?: "in" | "out" | "both";
        };
        if (!input.targetChannelId || !["AGENT", "CUSTOMER"].includes(input.speaker))
          throw new Error("invalid test stream");
        const now = new Date().toISOString();
        const leg = await createObserverLeg(
          {
            callSessionId: `internal-test-${randomUUID()}`,
            leadId: null,
            artemisLeadId: null,
            agentId: "INTERNAL_TEST",
            phoneExtension: "LOCAL",
            campaignId: "INTERNAL_TEST",
            conferenceId: "9600999",
            callerCode: null,
            asteriskChannelIds: [input.targetChannelId],
            customerChannelId: input.speaker === "CUSTOMER" ? input.targetChannelId : null,
            agentChannelId: input.speaker === "AGENT" ? input.targetChannelId : null,
            startedAt: now,
            ringingAt: null,
            answeredAt: now,
            endedAt: null,
            disposition: null,
            recordingId: null,
            transcriptId: null,
            aiSessionId: null,
            state: "CONNECTED",
            policy: {
              transcription: true,
              whisperCoaching: false,
              objectionDna: false,
              momentumMeter: false,
              recording: false,
              aiSummary: false,
              replayCoach: false,
              aiProcessing: true,
              consentState: "GRANTED",
              policySource: "INTERNAL_TEST",
              updatedAt: now,
            },
          },
          input.speaker,
          input.targetChannelId,
          input.spyDirection ?? "both",
        );
        testLegs.set(leg.streamId, leg);
        response.writeHead(201, { "content-type": "application/json" });
        response.end(JSON.stringify({ streamId: leg.streamId }));
      } catch (error) {
        lastErrorCode = safeCode(error);
        response.writeHead(500).end();
      }
    });
    return;
  }
  if (request.url?.startsWith("/internal/test-stream/") && request.method === "DELETE") {
    if (!internalAuthorized(request)) {
      response.writeHead(403).end();
      return;
    }
    const streamId = decodeURIComponent(request.url.slice("/internal/test-stream/".length));
    const leg = testLegs.get(streamId);
    testLegs.delete(streamId);
    expectedStreams.delete(streamId);
    if (!leg) {
      response.writeHead(404).end();
      return;
    }
    void cleanupIds(leg).finally(() => response.writeHead(204).end());
    return;
  }
  response.writeHead(404).end();
});
const webSocketServer = new WebSocketServer({ server: httpServer, path: "/media", maxPayload: 64 * 1024 });
webSocketServer.on("connection", (socket, request) => {
  const remote = request.socket.remoteAddress || "";
  if (!isLoopbackAddress(remote)) {
    socket.close(1008, "loopback only");
    return;
  }
  let media: MediaStream | null = null;
  const earlyFrames: Buffer[] = [];
  socket.on("message", (data, isBinary) => {
    if (isBinary) {
      const frame = Buffer.from(data as Buffer);
      if (media) media.push(frame);
      else if (earlyFrames.length < 50) earlyFrames.push(frame);
      return;
    }
    try {
      const event = JSON.parse(data.toString()) as {
        event?: string;
        type?: string;
        channel_variables?: Record<string, string>;
      };
      const eventName = event.event || event.type;
      if (eventName !== "MEDIA_START") return;
      const streamId = event.channel_variables?.ARTEMIS_STREAM_ID || "";
      const expected = expectedStreams.get(streamId);
      if (!expected) {
        socket.close(1008, "unexpected stream");
        return;
      }
      media = new MediaStream(expected, socket);
      connectedStreams.set(streamId, media);
      for (const frame of earlyFrames) media.push(frame);
      earlyFrames.length = 0;
      gatewayState = "OBSERVING";
    } catch {
      socket.close(1003, "invalid control message");
    }
  });
  socket.on("close", () => {
    if (media) {
      connectedStreams.delete(media.expected.streamId);
      void media.close("asterisk-disconnected");
    }
  });
});

connectAriEvents();
httpServer.listen(config.port, config.bindHost, () => {
  console.info(`ARTEMIS_MEDIA_GATEWAY=READY port=${config.port}`);
});

let ticking = false;
setInterval(() => {
  if (ticking) return;
  ticking = true;
  void controllerTick().finally(() => {
    ticking = false;
  });
}, config.pollMs);
setInterval(writeHealth, 1_000);

async function shutdown(signal: string) {
  shuttingDown = true;
  gatewayState = "DISABLED";
  ariEventSocket?.close(1000, "shutdown");
  await detachObservation(signal);
  for (const [streamId, leg] of testLegs) {
    testLegs.delete(streamId);
    expectedStreams.delete(streamId);
    connectedStreams.get(streamId)?.close(`detach:${signal}`);
    await cleanupIds(leg);
  }
  writeHealth();
  webSocketServer.close();
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3_000).unref();
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("uncaughtException", (error) => {
  gatewayState = "FAILED";
  lastErrorCode = safeCode(error);
  writeHealth();
  process.exit(1);
});
process.on("unhandledRejection", (error) => {
  gatewayState = "DEGRADED";
  lastErrorCode = safeCode(error);
  writeHealth();
});
