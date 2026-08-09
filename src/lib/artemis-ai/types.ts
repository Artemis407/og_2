export type ArtemisSpeaker = "AGENT" | "CUSTOMER" | "UNKNOWN";

export type ArtemisAiFeature =
  | "transcription"
  | "whisperCoaching"
  | "objectionDna"
  | "momentumMeter"
  | "recording"
  | "aiSummary"
  | "replayCoach";

export type ArtemisFeaturePolicy = Record<ArtemisAiFeature, boolean> & {
  source: "organization" | "campaign" | "agent" | "call" | "default";
  consent: "granted" | "denied" | "unknown";
};

export type ArtemisCallSession = {
  callSessionId: string;
  artemisAgentSessionId: string;
  vicidialLeadId: string | null;
  artemisLeadId: string | null;
  agentId: string;
  salesRepDisplayName: string;
  phoneExtension: string;
  campaignId: string;
  conferenceId: string | null;
  callerCode: string | null;
  agentChannelId: string | null;
  customerChannelId: string | null;
  asteriskUniqueIds: string[];
  startedAt: string;
  ringingAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  disposition: string | null;
  recordingId: string | null;
  transcriptId: string;
  aiSessionId: string | null;
  policy: ArtemisFeaturePolicy;
};

export type TranscriptUtterance = {
  callSessionId: string;
  utteranceId: string;
  speaker: ArtemisSpeaker;
  text: string;
  startedAt: string;
  endedAt: string | null;
  final: boolean;
  confidenceOrMetadata?: Record<string, unknown>;
};

export type ObjectionCategory =
  | "PRICE"
  | "TIMING"
  | "SPOUSE_PARTNER"
  | "TRUST"
  | "COMPETITOR"
  | "FINANCING"
  | "DESIGN"
  | "PERMIT"
  | "SPACE"
  | "DECISION_DELAY"
  | "DECISION_MAKER"
  | "NOT_INTERESTED"
  | "THINK_ABOUT_IT"
  | "CALL_ME_LATER"
  | "INSTALLATION"
  | "OTHER";
export type ObjectionLifecycle = "DETECTED" | "EXPLORED" | "ANSWERED" | "UNRESOLVED" | "RESURFACED";

export type ArtemisAiEvent = {
  eventId: string;
  callSessionId: string;
  timestamp: string;
  eventType:
    | "call.session"
    | "transcript.partial"
    | "transcript.final"
    | "coaching"
    | "objection"
    | "momentum"
    | "fact"
    | "summary"
    | "media.status"
    | "transcription.status"
    | "recording.status"
    | "audit"
    | "error";
  source: "VICIDIAL" | "ASTERISK" | "MEDIA_GATEWAY" | "OPENAI" | "ARTEMIS";
  payload: Record<string, unknown>;
};

export type CoachingEvent = {
  coachingId: string;
  callSessionId: string;
  text: string;
  evidenceUtteranceIds: string[];
  createdAt: string;
  dismissed: boolean;
  guidance?: LiveSalesGuidance;
  latency?: {
    transcriptLatencyMs: number | null;
    objectionDetectionMs: number;
    knowledgeRetrievalMs: number | null;
    totalCoachingLatencyMs: number;
  };
};

export type LiveSalesGuidance = {
  currentStage: "OPENING" | "RAPPORT" | "DISCOVERY" | "QUALIFICATION" | "OBJECTION" | "APPOINTMENT" | "CLOSING";
  currentScriptStep: string;
  currentObjective: string;
  nextQuestion: string | null;
  suggestedResponse: string | null;
  appointmentPrompt: string | null;
  importantContext: string[];
  missingDiscovery: string[];
  buyingSignals: string[];
  buyingSignalScore: number;
  buyingSignalTrend: "UP" | "FLAT" | "DOWN";
  nextBestAction: string;
  appointmentReady: boolean;
  voiceCue: string | null;
  tonalityCue: string | null;
  positiveReinforcement: string | null;
};

export type MomentumSnapshot = {
  score: number;
  trend: "UP" | "FLAT" | "DOWN";
  evidence: string;
  timestamp: string;
};

export type ArtemisAiHealth = {
  ok: boolean;
  openaiConfigured: boolean;
  aiEnabled: boolean;
  mediaGatewayEnabled: boolean;
  model: string;
  realtimeModel: string;
  eventStream: "ready";
  mode: "ready" | "degraded" | "disabled";
  mediaGatewayState: "DISABLED" | "STARTING" | "READY" | "OBSERVING" | "DEGRADED" | "FAILED";
  observingStreams: number;
  mediaLatencyMs: number | null;
  audioStreams?: Array<{
    source: "CALL_AGENT" | "CALL_CUSTOMER";
    speaker: ArtemisSpeaker;
    targetChannelId: string;
    spyDirection: "in" | "out";
    frames: number;
    audioSeconds: number;
    transcriptFinals: number;
    participantId: string | null;
    linkedId: string | null;
  }>;
};

export type ArtemisOrbState =
  | "DORMANT"
  | "READY"
  | "LISTENING"
  | "HEARING_CALL"
  | "OBSERVING"
  | "PRIVATE_CONVERSATION"
  | "THINKING"
  | "COACHING"
  | "SPEAKING"
  | "INTERRUPTED"
  | "MUTED"
  | "DEGRADED"
  | "ERROR"
  | "PRIVACY_OFF";

export type ArtemisUsageEvent = {
  usageEventId: string;
  callSessionId: string;
  timestamp: string;
  agentId: string;
  campaignId: string;
  feature: "transcription" | "coaching" | "summary" | "media" | "voice" | "knowledge" | "replay";
  model: string;
  requestCount: number;
  inputTokens: number;
  outputTokens: number;
  audioSeconds: number;
  durationMs: number;
  metadata?: Record<string, string | number | boolean | null>;
};

export type ArtemisAiSummary = {
  reasonForCall: string | null;
  needs: string[];
  propertyContext: string | null;
  budget: string | null;
  timeline: string | null;
  decisionMakers: string[];
  objections: string[];
  commitments: string[];
  nextStep: string | null;
  followUpDate: string | null;
  appointment: string | null;
  dispositionSuggestion: string | null;
  unresolvedQuestions: string[];
};
