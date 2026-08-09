import type { ArtemisAiHealth } from "@/lib/artemis-ai/types";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readArtemisModelRouting, type ArtemisModelRouting } from "./model-routing.server";
import { readVoiceStyleConfig, type ArtemisVoiceStyle } from "./voice-style.server";

const truthy = (value: string | undefined) => /^(1|true|yes|on)$/i.test(value ?? "");

export type ArtemisAiConfig = {
  apiKey: string | null;
  model: string;
  summaryModel: string;
  realtimeModel: string;
  voiceModel: string;
  voice: string;
  voiceStyle: ArtemisVoiceStyle;
  voiceOutputGain: number;
  models: ArtemisModelRouting;
  aiEnabled: boolean;
  mediaGatewayEnabled: boolean;
  dataDir: string;
};

export function readArtemisAiConfig(): ArtemisAiConfig {
  const models = readArtemisModelRouting();
  const voiceStyle = readVoiceStyleConfig();
  return {
    apiKey: process.env["OPENAI_API_KEY"]?.trim() || null,
    model: models.liveCoaching,
    summaryModel: models.postCallSummary,
    realtimeModel: models.transcription,
    voiceModel: models.realtimeVoice,
    voice: process.env["ARTEMIS_AI_VOICE"]?.trim() || "marin",
    voiceStyle: voiceStyle.style,
    voiceOutputGain: voiceStyle.outputGain,
    models,
    aiEnabled: truthy(process.env["ARTEMIS_AI_ENABLED"]),
    mediaGatewayEnabled: truthy(process.env["ARTEMIS_MEDIA_GATEWAY_ENABLED"]),
    dataDir: process.env["ARTEMIS_AI_DATA_DIR"]?.trim() || "/var/lib/artemis-ai",
  };
}

export function getArtemisAiHealth(): ArtemisAiHealth {
  const config = readArtemisAiConfig();
  const configured = Boolean(config.apiKey);
  let media: Pick<ArtemisAiHealth, "mediaGatewayState" | "observingStreams" | "mediaLatencyMs" | "audioStreams"> = {
    mediaGatewayState: config.mediaGatewayEnabled ? "STARTING" : "DISABLED",
    observingStreams: 0,
    mediaLatencyMs: null,
    audioStreams: [],
  };
  if (config.mediaGatewayEnabled) {
    try {
      const parsed = JSON.parse(readFileSync(join(config.dataDir, "media-health.json"), "utf8")) as {
        state?: ArtemisAiHealth["mediaGatewayState"];
        observingStreams?: number;
        mediaLatencyMs?: number | null;
        updatedAt?: string;
        streams?: ArtemisAiHealth["audioStreams"];
      };
      const fresh = parsed.updatedAt && Date.now() - Date.parse(parsed.updatedAt) < 10_000;
      media = {
        mediaGatewayState: fresh && parsed.state ? parsed.state : "DEGRADED",
        observingStreams: fresh ? Number(parsed.observingStreams || 0) : 0,
        mediaLatencyMs: fresh && typeof parsed.mediaLatencyMs === "number" ? parsed.mediaLatencyMs : null,
        audioStreams: fresh ? parsed.streams ?? [] : [],
      };
    } catch {
      media.mediaGatewayState = "STARTING";
    }
  }
  return {
    ok: configured && config.aiEnabled,
    openaiConfigured: configured,
    aiEnabled: config.aiEnabled,
    mediaGatewayEnabled: config.mediaGatewayEnabled,
    model: config.model,
    realtimeModel: config.realtimeModel,
    eventStream: "ready",
    mode: !config.aiEnabled ? "disabled" : configured ? "ready" : "degraded",
    ...media,
  };
}
