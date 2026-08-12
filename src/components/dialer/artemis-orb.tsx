import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Settings2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useArtemisAi } from "@/lib/artemis-ai/context";
import type { ArtemisOrbState } from "@/lib/artemis-ai/types";
import { voiceTransition } from "@/lib/artemis-ai/voice-runtime";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useArtemisAudioDevices } from "@/lib/media/audio-device-manager";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { ARTEMIS_REALTIME_VOICES, type ArtemisRealtimeVoice } from "@/lib/artemis-ai/voice-config";
import { executeArtemisEmailAction } from "@/lib/email/email.functions";
import type { EmailAction } from "@/services/email/contracts";
import { useServerFn } from "@tanstack/react-start";
import artemisOrbPoster from "@/assets/artemis-orb.png";

type VoiceLine = { id: string; role: "USER" | "ARTEMIS"; text: string; final: boolean };
type VoiceMetrics = {
  startedAt: number;
  connectedAt?: number;
  firstInputAt?: number;
  firstResponseAt?: number;
  firstAudioAt?: number;
  interruptions: number;
  reconnects: number;
};

export function ArtemisOrb({ collapsed }: { collapsed: boolean }) {
  const ai = useArtemisAi();
  const { bootstrap } = useVicidialSession();
  const { acquire: acquireAudio, release: releaseAudio, applySpeaker } = useArtemisAudioDevices();
  const executeEmailAction = useServerFn(executeArtemisEmailAction);
  const [open, setOpen] = useState(false);
  const [voiceState, setVoiceState] = useState<ArtemisOrbState | null>(null);
  const voiceStateRef = useRef<ArtemisOrbState | null>(null);
  const [permission, setPermission] = useState<"required" | "ready" | "active" | "muted" | "unavailable">("required");
  const [lines, setLines] = useState<VoiceLine[]>([]);
  const [textInput, setTextInput] = useState("");
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [outputMuted, setOutputMuted] = useState(false);
  const [playbackBlocked, setPlaybackBlocked] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [styleGain, setStyleGain] = useState(1);
  const [diagnostics, setDiagnostics] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<ArtemisRealtimeVoice>(() => {
    if (typeof window === "undefined") return "marin";
    const saved = window.localStorage.getItem("artemis.voice");
    return (ARTEMIS_REALTIME_VOICES as readonly string[]).includes(saved || "")
      ? saved as ArtemisRealtimeVoice
      : "marin";
  });
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const analyserStops = useRef<Array<() => void>>([]);
  const metrics = useRef<VoiceMetrics>({ startedAt: 0, interruptions: 0, reconnects: 0 });
  const mutedRef = useRef(false);
  const lastSpokenCoachingId = useRef<string | null>(null);
  const state = voiceState ?? ai.orbState;
  // Browser mic isolation is driven by authoritative VICIdial call state, never
  // observer health. A degraded observer must not re-enable the room microphone.
  const callCoachActive = bootstrap.runtime.callState === "incall";
  const latestCoaching = ai.coaching.at(-1);
  const energy = state === "SPEAKING" ? outputLevel : state === "LISTENING" ? inputLevel : 0;

  useEffect(() => {
    voiceStateRef.current = voiceState;
  }, [voiceState]);

  const stopAnalysers = () => {
    analyserStops.current.splice(0).forEach((stop) => stop());
    setInputLevel(0);
    setOutputLevel(0);
  };

  const endVoice = useCallback(() => {
    stopAnalysers();
    dcRef.current?.close();
    pcRef.current?.close();
    releaseAudio("DIRECT_ARTEMIS_MIC");
    dcRef.current = null;
    pcRef.current = null;
    streamRef.current = null;
    void outputContextRef.current?.close();
    outputContextRef.current = null;
    outputGainRef.current = null;
    mutedRef.current = false;
    if (audioRef.current) audioRef.current.srcObject = null;
    setPlaybackBlocked(false);
    setVoiceState(null);
    setPermission("required");
  }, [releaseAudio]);

  useEffect(() => endVoice, [endVoice]);
  useEffect(() => {
    if (!callCoachActive || !pcRef.current || permission === "required") return;
    endVoice();
    setVoiceState("OBSERVING");
    toast.info("Customer call connected — Artemis switched to passive observer mode");
  }, [callCoachActive, endVoice, permission]);
  useEffect(() => {
    if (!callCoachActive && voiceState === "OBSERVING") setVoiceState(null);
  }, [callCoachActive, voiceState]);
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = true;
      audioRef.current.volume = volume;
      void applySpeaker(audioRef.current);
    }
    if (outputGainRef.current) outputGainRef.current.gain.value = outputMuted ? 0 : volume * styleGain;
  }, [applySpeaker, outputMuted, styleGain, volume]);

  const cancelResponse = useCallback(() => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== "open") return;
    dc.send(JSON.stringify({ type: "response.cancel" }));
    dc.send(JSON.stringify({ type: "output_audio_buffer.clear" }));
    metrics.current.interruptions += 1;
  }, []);

  const handleRealtimeEvent = useCallback(
    async (raw: string) => {
      let event: Record<string, unknown>;
      try {
        event = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(event.type || "");
      const transition = voiceTransition(type, voiceStateRef.current ?? "READY", mutedRef.current);
      if (transition?.cancelResponse) cancelResponse();
      if (transition) setVoiceState(transition.state);
      if (type === "session.created" || type === "session.updated") {
        metrics.current.connectedAt ??= performance.now();
        setVoiceState(callCoachActive ? "PRIVATE_CONVERSATION" : "LISTENING");
      } else if (type === "input_audio_buffer.speech_started") {
        metrics.current.firstInputAt ??= performance.now();
      } else if (type === "response.created") {
        metrics.current.firstResponseAt ??= performance.now();
      } else if (type === "response.output_audio.delta") {
        metrics.current.firstAudioAt ??= performance.now();
      } else if (type === "response.done") {
        const usage = (event.response as { usage?: { input_tokens?: number; output_tokens?: number } } | undefined)?.usage;
        void fetch("/api/ai/voice/usage", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            inputTokens: usage?.input_tokens ?? 0,
            outputTokens: usage?.output_tokens ?? 0,
            durationMs: performance.now() - metrics.current.startedAt,
          }),
        }).catch(() => undefined);
      } else if (type === "conversation.item.input_audio_transcription.completed") {
        const text = String(event.transcript || "").trim();
        if (text)
          setLines((current) => [
            ...current,
            { id: String(event.item_id || crypto.randomUUID()), role: "USER", text, final: true },
          ]);
      } else if (
        type === "response.output_audio_transcript.delta" ||
        type === "response.output_text.delta"
      ) {
        const id = String(event.response_id || event.item_id || "artemis-current");
        const delta = String(event.delta || "");
        setLines((current) => {
          const index = current.findIndex((line) => line.id === id);
          if (index < 0)
            return [...current, { id, role: "ARTEMIS", text: delta, final: false }];
          const next = [...current];
          next[index] = { ...next[index], text: next[index].text + delta };
          return next;
        });
      } else if (
        type === "response.output_audio_transcript.done" ||
        type === "response.output_text.done"
      ) {
        const id = String(event.response_id || event.item_id || "artemis-current");
        setLines((current) =>
          current.map((line) => (line.id === id ? { ...line, final: true } : line)),
        );
      } else if (type === "response.function_call_arguments.done") {
        const name = String(event.name || "");
        const callId = String(event.call_id || "");
        const dc = dcRef.current;
        if (!callId || !dc || dc.readyState !== "open") return;
        try {
          const args = JSON.parse(String(event.arguments || "{}")) as Record<string, unknown>;
          const action = { type: name, ...args } as EmailAction;
          const result = await executeEmailAction({ data: { surface: "agent", action } });
          if (action.type === "open_email_composer" && "href" in result) window.location.assign(String(result.href));
          dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(result) } }));
          dc.send(JSON.stringify({ type: "response.create" }));
        } catch (error) {
          dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Email action failed" }) } }));
          dc.send(JSON.stringify({ type: "response.create" }));
        }
      } else if (type === "error") {
      }
    },
    [callCoachActive, cancelResponse, executeEmailAction],
  );

  const startVoice = useCallback(async () => {
    if (!window.RTCPeerConnection) {
      setPermission("unavailable");
      return;
    }
    endVoice();
    setPermission("ready");
    setVoiceState("THINKING");
    metrics.current = { startedAt: performance.now(), interruptions: 0, reconnects: 0 };
    try {
      const outputContext = new AudioContext();
      await outputContext.resume();
      const outputGain = outputContext.createGain();
      outputGain.gain.value = outputMuted ? 0 : volume * styleGain;
      outputGain.connect(outputContext.destination);
      outputContextRef.current = outputContext;
      outputGainRef.current = outputGain;
      let stream: MediaStream | null = null;
      if (!callCoachActive) try {
        stream = await acquireAudio("DIRECT_ARTEMIS_MIC");
        if (!stream) throw new Error("Microphone unavailable");
        streamRef.current = stream;
        mutedRef.current = false;
        setPermission("active");
        analyserStops.current.push(analyse(stream, setInputLevel));
      } catch {
        setPermission("unavailable");
      }
      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      if (stream) stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      else pc.addTransceiver("audio", { direction: "recvonly" });
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected")
          setVoiceState("DEGRADED");
      };
      pc.ontrack = (event) => {
        const remote = event.streams[0] ?? new MediaStream([event.track]);
        if (!audioRef.current) return;
        audioRef.current.srcObject = remote;
        // The element retains the remote track for browser/WebRTC lifecycle,
        // while Web Audio provides an explicitly unlocked, controllable output.
        audioRef.current.muted = true;
        audioRef.current.volume = volume;
        const context = outputContextRef.current;
        const gain = outputGainRef.current;
        if (context && gain) {
          context.createMediaStreamSource(remote).connect(gain);
          void context.resume().then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true));
        }
        void audioRef.current.play().catch(() => undefined);
        analyserStops.current.push(analyse(remote, setOutputLevel));
      };
      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.onmessage = (event) => handleRealtimeEvent(String(event.data));
      dc.onerror = () => setVoiceState("DEGRADED");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const response = await fetch("/api/ai/voice/session", {
        method: "POST",
        headers: {
          "content-type": "application/sdp",
          "x-artemis-voice": selectedVoice,
          "x-artemis-voice-mode": callCoachActive ? "private-text" : "direct",
        },
        body: offer.sdp,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Artemis Voice could not connect");
      }
      const configuredGain = Number(response.headers.get("x-artemis-output-gain"));
      if (Number.isFinite(configuredGain) && configuredGain >= 0.25 && configuredGain <= 1) {
        setStyleGain(configuredGain);
        outputGain.gain.value = outputMuted ? 0 : volume * configuredGain;
      }
      await pc.setRemoteDescription({ type: "answer", sdp: await response.text() });
      if (audioRef.current)
        void applySpeaker(audioRef.current).then(() => audioRef.current?.play()).then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true));
    } catch (error) {
      endVoice();
      setVoiceState("DEGRADED");
      toast.error(error instanceof Error ? error.message : "Artemis Voice unavailable");
    }
  }, [acquireAudio, applySpeaker, callCoachActive, endVoice, handleRealtimeEvent, outputMuted, selectedVoice, styleGain, volume]);

  const toggleMute = () => {
    const muted = permission !== "muted";
    mutedRef.current = muted;
    streamRef.current?.getAudioTracks().forEach((track) => (track.enabled = !muted));
    setPermission(muted ? "muted" : "active");
    setVoiceState(muted ? "MUTED" : "LISTENING");
  };
  const enablePlayback = () => {
    setOutputMuted(false);
    if (outputGainRef.current) outputGainRef.current.gain.value = volume * styleGain;
    void outputContextRef.current?.resume().then(() => {
      setPlaybackBlocked(false);
      toast.success("Artemis audio enabled");
    }).catch(() => toast.error("Browser blocked audio. Check the site's sound permission and output device"));
  };
  const testOutput = () => {
    const context = outputContextRef.current;
    const gain = outputGainRef.current;
    if (!context || !gain) return toast.error("Start Artemis Voice before testing output");
    void context.resume();
    const oscillator = context.createOscillator();
    const testGain = context.createGain();
    oscillator.frequency.value = 440;
    testGain.gain.setValueAtTime(0.0001, context.currentTime);
    testGain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.03);
    testGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.28);
    oscillator.connect(testGain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.3);
  };
  const sendText = () => {
    const text = textInput.trim();
    const dc = dcRef.current;
    if (!text || !dc || dc.readyState !== "open") return;
    const id = crypto.randomUUID();
    setLines((current) => [...current, { id, role: "USER", text, final: true }]);
    dc.send(
      JSON.stringify({
        type: "conversation.item.create",
        item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
      }),
    );
    dc.send(JSON.stringify({ type: "response.create" }));
    setTextInput("");
  };

  useEffect(() => {
    const cue = latestCoaching?.guidance?.voiceCue?.trim();
    const dc = dcRef.current;
    if (!callCoachActive || !cue || !latestCoaching || dc?.readyState !== "open") return;
    if (lastSpokenCoachingId.current === latestCoaching.coachingId) return;
    const approvedCues = new Set([
      "Read the script.", "Slow down.", "Let them finish.", "Good question.", "Nice.",
      "Good job.", "Keep going.", "Ask about timing.", "Clarify budget.",
      "Set the appointment.", "Lower your voice.", "Stay with them.", "Good tone.",
    ]);
    if (!approvedCues.has(cue)) return;
    lastSpokenCoachingId.current = latestCoaching.coachingId;
    dc.send(JSON.stringify({
      type: "session.update",
      session: {
        instructions: `Private live-call state: stage=${latestCoaching.guidance?.currentStage}; objective=${latestCoaching.guidance?.currentObjective}; objection=${String(ai.objection?.category ?? "none")}; nextAction=${latestCoaching.guidance?.nextBestAction}. Never address the customer.`,
      },
    }));
    dc.send(JSON.stringify({
      type: "response.create",
      response: { instructions: `Speak exactly this private cue and nothing else: ${cue}`, max_output_tokens: 16 },
    }));
  }, [ai.objection, callCoachActive, latestCoaching]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group mx-2 mb-3 flex items-center rounded-2xl border border-cc-violet/25 bg-black/25 p-2.5 text-left transition hover:border-cc-violet/50",
          collapsed ? "justify-center" : "gap-3",
        )}
        aria-label={`Artemis Voice: ${state}`}
      >
        <OrbVisual state={state} energy={energy} size={collapsed ? 48 : 76} />
        {!collapsed ? (
          <span className="min-w-0">
            <span className="block font-display text-[14px] font-semibold tracking-[0.12em] text-foreground">
              ARTEMIS
            </span>
            <span className="label-caps mt-1 block text-cc-violet">{labelState(state)}</span>
          </span>
        ) : null}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="overflow-hidden border-cc-violet/25 bg-[#07060b]/[0.98] p-0 sm:max-w-2xl"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogTitle className="sr-only">Artemis Voice</DialogTitle>
          <audio ref={audioRef} autoPlay playsInline className="hidden" />
          <div className="relative flex min-h-[620px] flex-col items-center px-6 pb-5 pt-8">
            <div className="absolute right-4 top-4 flex gap-2">
              <button className="voice-icon-button" onClick={() => setDiagnostics((value) => !value)} aria-label="Voice settings">
                <Settings2 className="size-4" />
              </button>
              <button className="voice-icon-button" onClick={() => setOpen(false)} aria-label="Minimize Artemis Voice">
                <Minimize2 className="size-4" />
              </button>
            </div>

            <OrbVisual state={state} energy={energy} size={220} expanded />
            <div className="mt-5 text-center">
              <div className="font-display text-xl tracking-[0.18em] text-foreground">ARTEMIS VOICE</div>
              <div className="label-caps mt-2 text-cc-violet">{labelState(state)}</div>
              {callCoachActive ? (
                <div className="mt-2 inline-flex rounded-full border border-gold/25 bg-gold/[0.06] px-3 py-1 text-[10px] uppercase tracking-wider text-gold">
                  Call listening · passive observer
                </div>
              ) : null}
            </div>

            <div className="mt-5 min-h-0 w-full max-w-xl flex-1 overflow-y-auto rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
              {lines.length ? (
                <div className="space-y-3">
                  {lines.map((line) => (
                    <div key={line.id} className="grid grid-cols-[72px_1fr] gap-3 text-[13px] leading-relaxed">
                      <span className={cn("label-caps pt-0.5", line.role === "ARTEMIS" ? "text-cc-violet" : "text-gold")}>{line.role === "ARTEMIS" ? "Artemis" : "You"}</span>
                      <span className={cn("text-foreground/85", !line.final && "opacity-65")}>{line.text}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-[13px] leading-relaxed text-muted-foreground">
                  {permission === "required"
                    ? callCoachActive
                      ? "Artemis is observing silently. Connect Private Ask to type a question; normal call speech will not activate Artemis."
                      : "Start a deliberate private voice session. Artemis does not listen until you press Start voice."
                    : "Speak naturally. Artemis already has your current cockpit context."}
                </p>
              )}
            </div>

            {diagnostics ? (
              <VoiceSettings ai={ai} metrics={metrics.current} outputMuted={outputMuted} setOutputMuted={setOutputMuted} volume={volume} setVolume={setVolume} selectedVoice={selectedVoice} setSelectedVoice={(voice) => { setSelectedVoice(voice); window.localStorage.setItem("artemis.voice", voice); }} testOutput={testOutput} />
            ) : null}

            <div className="mt-4 flex w-full max-w-xl items-center gap-2">
              {(playbackBlocked || (pcRef.current && outputMuted)) ? (
                <button type="button" onClick={enablePlayback} className="voice-control border-gold/40 text-gold">
                  <Volume2 className="size-4" /> Enable Artemis audio
                </button>
              ) : null}
              <button
                type="button"
                onClick={pcRef.current ? toggleMute : () => void startVoice()}
                disabled={Boolean(pcRef.current && callCoachActive)}
                className={cn("voice-control", permission === "muted" && "border-gold/40 text-gold")}
              >
                {permission === "muted" ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {pcRef.current ? (callCoachActive ? "Mic locked" : permission === "muted" ? "Unmute" : "Mute") : callCoachActive ? "Connect private text" : "Start voice"}
              </button>
              <div className="flex min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.035] p-1">
                <input
                  value={textInput}
                  onChange={(event) => setTextInput(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && sendText()}
                  placeholder={dcRef.current?.readyState === "open" ? "Type to Artemis…" : "Connect voice to type…"}
                  disabled={dcRef.current?.readyState !== "open"}
                  className="min-w-0 flex-1 bg-transparent px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button onClick={sendText} disabled={!textInput.trim()} className="voice-icon-button disabled:opacity-30" aria-label="Send typed message">
                  <Send className="size-4" />
                </button>
              </div>
              <button onClick={endVoice} disabled={!pcRef.current} className="voice-control border-destructive/25 text-destructive disabled:opacity-35">
                <X className="size-4" /> End
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function OrbVisual({ state, energy, size, expanded = false }: { state: ArtemisOrbState; energy: number; size: number; expanded?: boolean }) {
  const scale = 1 + Math.min(0.16, energy * 0.22);
  return (
    <span
      data-state={cockpitOrbPresentationState(state)}
      className={cn("artemis-voice-orb relative grid shrink-0 place-items-center rounded-full", expanded && "artemis-voice-orb-expanded")}
      style={{ width: size, height: size, transform: `scale(${scale})`, "--voice-energy": String(energy) } as React.CSSProperties}
      aria-hidden="true"
    >
      <ArtemisOrbVideo />
    </span>
  );
}

type CockpitOrbPresentationState = "idle" | "listening" | "thinking" | "speaking" | "connected" | "coaching" | "muted" | "degraded";

function cockpitOrbPresentationState(state: ArtemisOrbState): CockpitOrbPresentationState {
  if (state === "LISTENING") return "listening";
  if (state === "THINKING") return "thinking";
  if (state === "SPEAKING" || state === "INTERRUPTED") return "speaking";
  if (state === "HEARING_CALL" || state === "OBSERVING" || state === "PRIVATE_CONVERSATION") return "connected";
  if (state === "COACHING") return "coaching";
  if (state === "MUTED" || state === "PRIVACY_OFF") return "muted";
  if (state === "DEGRADED" || state === "ERROR") return "degraded";
  return "idle";
}

const ArtemisOrbVideo = memo(function ArtemisOrbVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotionPreference = () => {
      if (reducedMotion.matches) video.pause();
      else void video.play().catch(() => undefined);
    };
    applyMotionPreference();
    reducedMotion.addEventListener("change", applyMotionPreference);
    return () => reducedMotion.removeEventListener("change", applyMotionPreference);
  }, []);
  return (
    <span className="artemis-orb-video-shell absolute inset-0" aria-hidden="true">
      <video ref={videoRef} className="artemis-orb-video" src="/artemis-orb.mp4" poster={artemisOrbPoster} autoPlay muted loop playsInline preload="metadata" disablePictureInPicture tabIndex={-1} />
    </span>
  );
});

function VoiceSettings({ ai, metrics, outputMuted, setOutputMuted, volume, setVolume, selectedVoice, setSelectedVoice, testOutput }: { ai: ReturnType<typeof useArtemisAi>; metrics: VoiceMetrics; outputMuted: boolean; setOutputMuted: (value: boolean) => void; volume: number; setVolume: (value: number) => void; selectedVoice: ArtemisRealtimeVoice; setSelectedVoice: (value: ArtemisRealtimeVoice) => void; testOutput: () => void }) {
  return (
    <div className="mt-4 w-full max-w-xl rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="grid grid-cols-2 gap-2 text-[10.5px] text-muted-foreground sm:grid-cols-4">
        {(["transcription", "whisperCoaching", "objectionDna", "momentumMeter", "recording", "replayCoach"] as const).map((feature) => (
          <label key={feature} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] px-2 py-1.5">
            {feature.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase())}
            <Switch checked={ai.session?.policy[feature] ?? false} onCheckedChange={(value) => void ai.toggleFeature(feature, value)} />
          </label>
        ))}
        <button className="flex items-center justify-between rounded-lg border border-white/[0.06] px-2 py-1.5" onClick={() => setOutputMuted(!outputMuted)}>
          Output {outputMuted ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
        </button>
        <button className="flex items-center justify-between rounded-lg border border-white/[0.06] px-2 py-1.5" onClick={testOutput}>
          Test output <AudioLines className="size-3" />
        </button>
        <label className="flex items-center gap-2 rounded-lg border border-white/[0.06] px-2 py-1.5">
          Volume <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => setVolume(Number(event.target.value))} className="min-w-0 flex-1" />
        </label>
        <label className="col-span-2 flex items-center gap-2 rounded-lg border border-white/[0.06] px-2 py-1.5">
          Voice
          <select value={selectedVoice} onChange={(event) => setSelectedVoice(event.target.value as ArtemisRealtimeVoice)} className="min-w-0 flex-1 bg-transparent text-foreground">
            {ARTEMIS_REALTIME_VOICES.map((voice) => <option key={voice} value={voice} className="bg-panel text-foreground">{voice[0].toUpperCase() + voice.slice(1)}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-2 text-[9px] text-muted-foreground/60">
        Session {metrics.connectedAt ? `${Math.round(metrics.connectedAt - metrics.startedAt)}ms` : "not connected"} · interruptions {metrics.interruptions} · recording remains policy-controlled
      </div>
    </div>
  );
}

function analyse(stream: MediaStream, onLevel: (level: number) => void) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 256;
  context.createMediaStreamSource(stream).connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  let frame = 0;
  let smoothed = 0;
  const tick = () => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const value of data) sum += ((value - 128) / 128) ** 2;
    const measured = currentLevel(sum / data.length);
    smoothed = smoothed * 0.76 + measured * 0.24;
    onLevel(smoothed);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    void context.close();
  };
}

function currentLevel(meanSquare: number) {
  return Math.min(1, Math.sqrt(meanSquare) * 3.2);
}

function labelState(state: ArtemisOrbState) {
  if (state === "HEARING_CALL") return "CALL LISTENING";
  if (state === "OBSERVING") return "OBSERVING";
  if (state === "PRIVATE_CONVERSATION") return "PRIVATE CONVERSATION";
  return state.replaceAll("_", " ");
}
