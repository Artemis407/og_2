import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  ArtemisAiEvent,
  ArtemisAiFeature,
  ArtemisAiHealth,
  ArtemisAiSummary,
  ArtemisCallSession,
  CoachingEvent,
  MomentumSnapshot,
  ArtemisOrbState,
  TranscriptUtterance,
} from "./types";
import { useVicidialSession } from "@/lib/vicidial/session-context";

type IntelligenceContext = {
  health: ArtemisAiHealth | null;
  session: ArtemisCallSession | null;
  events: ArtemisAiEvent[];
  utterances: TranscriptUtterance[];
  coaching: CoachingEvent[];
  momentum: MomentumSnapshot | null;
  summary: ArtemisAiSummary | null;
  objection: Record<string, unknown> | null;
  streamState: "offline" | "connecting" | "listening" | "degraded";
  orbState: ArtemisOrbState;
  toggleFeature: (feature: ArtemisAiFeature, enabled: boolean) => Promise<void>;
};

const Context = createContext<IntelligenceContext | null>(null);
const DISCONNECTED: IntelligenceContext = {
  health: null,
  session: null,
  events: [],
  utterances: [],
  coaching: [],
  momentum: null,
  summary: null,
  objection: null,
  streamState: "offline",
  orbState: "DORMANT",
  toggleFeature: async () => {
    throw new Error("Artemis AI is unavailable in preview mode");
  },
};

export function ArtemisAiProvider({ children }: { children: ReactNode }) {
  const { bootstrap } = useVicidialSession();
  const [health, setHealth] = useState<ArtemisAiHealth | null>(null);
  const [session, setSession] = useState<ArtemisCallSession | null>(null);
  const [events, setEvents] = useState<ArtemisAiEvent[]>([]);
  const [streamState, setStreamState] = useState<IntelligenceContext["streamState"]>("offline");
  const correlation = `${bootstrap.session?.artemisSessionId ?? ""}:${bootstrap.runtime.lead?.leadId ?? ""}:${bootstrap.runtime.callerCode ?? ""}`;
  const callSessionId = session?.callSessionId ?? null;
  const transcriptionEnabled = session?.policy.transcription ?? false;

  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      void fetch("/api/ai/health", { cache: "no-store" })
        .then((r) => r.json())
        .then((value) => {
          if (!cancelled) setHealth(value);
        })
        .catch(() => {
          if (!cancelled) setHealth(null);
        });
    refresh();
    const timer = window.setInterval(refresh, 2_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!bootstrap.operational.liveSessionActive) {
      setSession(null);
      setEvents([]);
      return;
    }
    void fetch("/api/ai/session", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const body = (await r.json()) as { session: ArtemisCallSession };
        setSession(body.session);
      })
      .catch(() => setSession(null));
  }, [bootstrap.operational.liveSessionActive, correlation]);

  useEffect(() => {
    if (!callSessionId) {
      setStreamState("offline");
      return;
    }
    setStreamState("connecting");
    const stream = new EventSource(
      `/api/ai/events?callSessionId=${encodeURIComponent(callSessionId)}`,
    );
    stream.onopen = () => setStreamState(transcriptionEnabled ? "listening" : "offline");
    stream.onmessage = (message) => {
      const event = JSON.parse(message.data) as ArtemisAiEvent;
      setEvents((current) =>
        current.some((item) => item.eventId === event.eventId)
          ? current
          : [...current.slice(-499), event],
      );
    };
    stream.onerror = () => setStreamState("degraded");
    return () => stream.close();
  }, [callSessionId, transcriptionEnabled]);

  const toggleFeature = useCallback(async (feature: ArtemisAiFeature, enabled: boolean) => {
    const response = await fetch("/api/ai/session", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ feature, enabled }),
    });
    const body = (await response.json()) as {
      policy?: ArtemisCallSession["policy"];
      error?: string;
    };
    if (!response.ok || !body.policy) throw new Error(body.error || "Feature update failed");
    setSession((current) => (current ? { ...current, policy: body.policy! } : current));
  }, []);

  const utterances = useMemo(
    () =>
      events
        .flatMap((event) => {
          if (event.eventType !== "transcript.partial" && event.eventType !== "transcript.final")
            return [];
          return [event.payload.utterance as TranscriptUtterance];
        })
        .reduce<TranscriptUtterance[]>((all, item) => {
          const existing = all.findIndex((value) => value.utteranceId === item.utteranceId);
          if (existing >= 0) all[existing] = item;
          else all.push(item);
          return all;
        }, []),
    [events],
  );
  const coaching = useMemo(
    () =>
      events
        .filter((e) => e.eventType === "coaching")
        .map((e) => e.payload.coaching as CoachingEvent)
        .filter(Boolean),
    [events],
  );
  const momentum = useMemo(
    () =>
      [...events].reverse().find((e) => e.eventType === "momentum")?.payload.momentum as
        MomentumSnapshot | undefined,
    [events],
  );
  const summary = useMemo(
    () =>
      ([...events].reverse().find((e) => e.eventType === "summary")?.payload.summary as
        | ArtemisAiSummary
        | undefined) ?? null,
    [events],
  );
  const objection = useMemo(
    () =>
      ([...events].reverse().find((e) => e.eventType === "objection")?.payload.objection as
        | Record<string, unknown>
        | undefined) ?? null,
    [events],
  );
  const recentCoaching = coaching.some(
    (item) => Date.now() - new Date(item.createdAt).getTime() < 8_000,
  );
  const mediaState = health?.mediaGatewayState;
  const orbState: IntelligenceContext["orbState"] = !session
    ? "DORMANT"
    : !session.policy.transcription
      ? "PRIVACY_OFF"
      : streamState === "degraded" || mediaState === "FAILED" || mediaState === "DEGRADED"
        ? "DEGRADED"
        : recentCoaching
          ? "COACHING"
          : mediaState === "OBSERVING"
            ? "HEARING_CALL"
            : "READY";

  return (
    <Context.Provider
      value={{
        health,
        session,
        events,
        utterances,
        coaching,
        momentum: momentum ?? null,
        summary,
        objection,
        streamState,
        orbState,
        toggleFeature,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useArtemisAi() {
  return useContext(Context) ?? DISCONNECTED;
}
