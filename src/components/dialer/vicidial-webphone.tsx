import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Grid3x3,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  queryMicrophonePermission,
  safeMicrophoneError,
  type MicrophonePermissionState,
  type MicrophoneState,
} from "@/lib/media/browser-microphone";
import { useArtemisAudioDevices } from "@/lib/media/audio-device-manager";
import { useArtemisAi } from "@/lib/artemis-ai/context";
import { VicidialSessionStrip } from "./vicidial-session-strip";

type PhoneState =
  | "offline"
  | "registering"
  | "ready"
  | "incoming"
  | "connected"
  | "muted"
  | "disconnected"
  | "error";
type PhoneEvent = {
  type: "artemis-phone-state";
  state: PhoneState;
  caller?: string;
  muted?: boolean;
  message?: string;
};
type ViciPhoneEngine = Window & {
  ua?: { isRegistered?: () => boolean; register?: () => void };
  my_session?: { dtmf?: (digit: string) => void } | false;
  ringing?: boolean;
  incall?: boolean;
  muted?: boolean;
  caller?: string;
  mediaStream?: MediaStream;
  uiElements?: { audio?: HTMLAudioElement };
  dialButton?: () => void;
  hangupCall?: () => void;
  muteButton?: () => void;
  __artemisInstallMicrophone?: (stream: MediaStream) => boolean;
  __artemisPhoneMedia?: {
    providerInstalled?: boolean;
    senderExists?: boolean;
    trackAttached?: boolean;
    connectionState?: RTCPeerConnectionState | "unavailable";
  };
};
type ArtemisWindow = Window & { __artemisPhoneSourceStream?: MediaStream | null };
const LABEL: Record<PhoneState, string> = {
  offline: "Phone offline",
  registering: "Connecting phone",
  ready: "Phone ready",
  incoming: "Incoming agent call",
  connected: "Connected",
  muted: "Muted",
  disconnected: "Disconnected",
  error: "Phone error",
};
const DTMF = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const MIC_LABEL: Record<MicrophoneState, string> = {
  "not-enabled": "Microphone not enabled",
  requesting: "Requesting microphone",
  ready: "Microphone ready",
  muted: "Microphone muted",
  blocked: "Microphone blocked",
  "not-found": "No microphone found",
  error: "Microphone error",
};
const PREFERRED_MIC_KEY = "artemis.phone.microphoneDeviceId";

export function VicidialWebphone() {
  const { bootstrap } = useVicidialSession();
  const audioDevices = useArtemisAudioDevices();
  const artemisAi = useArtemisAi();
  const frame = useRef<HTMLIFrameElement>(null);
  const phoneMicStream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<PhoneState>("registering");
  const [caller, setCaller] = useState("");
  const [message, setMessage] = useState("");
  const [keypad, setKeypad] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [micState, setMicState] = useState<MicrophoneState>("not-enabled");
  const [permissionState, setPermissionState] = useState<MicrophonePermissionState>("unsupported");
  const [audioInputCount, setAudioInputCount] = useState<number | null>(null);
  const [safeError, setSafeError] = useState<{ name: string; message: string } | null>(null);
  const [staleDeviceRecovered, setStaleDeviceRecovered] = useState(false);
  const [audioTrackLive, setAudioTrackLive] = useState(false);
  const [audioTrackEnabled, setAudioTrackEnabled] = useState(false);
  const [selectedDeviceValid, setSelectedDeviceValid] = useState<boolean | null>(null);
  const [phoneMediaAttached, setPhoneMediaAttached] = useState(false);
  const [buttonHandlerCalled, setButtonHandlerCalled] = useState(false);
  const [getUserMediaCalled, setGetUserMediaCalled] = useState(false);
  const [mediaStreamCreated, setMediaStreamCreated] = useState(false);
  const [audioTrackCount, setAudioTrackCount] = useState(0);
  const [audioTrackReadyState, setAudioTrackReadyState] = useState<MediaStreamTrackState | "none">("none");
  const [audioTrackMuted, setAudioTrackMuted] = useState(false);
  const [phoneMediaSenderExists, setPhoneMediaSenderExists] = useState(false);
  const [webrtcConnectionState, setWebrtcConnectionState] = useState<RTCPeerConnectionState | "unavailable">("unavailable");
  const [phoneEngineEnabled, setPhoneEngineEnabled] = useState(false);
  const shouldLaunch =
    bootstrap.mode === "vicidial" &&
    bootstrap.operational.authenticated &&
    bootstrap.operational.liveSessionActive;
  const releasePhoneAudio = audioDevices.release;
  const command = useCallback((name: string, value?: string) => {
    const engine = frame.current?.contentWindow as ViciPhoneEngine | null;
    if (!engine) return;
    try {
      // The proxy is same-origin, so invoke the installed VICIphone functions
      // synchronously from this click. This preserves browser user activation
      // for WebRTC accept/audio and avoids simulating any SIP behavior.
      if (name === "answer" && engine.ringing) engine.dialButton?.();
      else if (name === "hangup" && engine.incall) engine.hangupCall?.();
      else if (name === "mute" && engine.incall) engine.muteButton?.();
      else if (name === "dtmf" && engine.incall && value && /^[0-9*#]$/.test(value))
        engine.my_session && engine.my_session.dtmf?.(value);
      else if (name === "reconnect") engine.ua?.register?.();
      else
        engine.postMessage(
          { type: "artemis-phone-command", command: name, value },
          window.location.origin,
        );
    } catch {
      engine.postMessage(
        { type: "artemis-phone-command", command: name, value },
        window.location.origin,
      );
    }
  }, []);

  const enableMedia = useCallback(async () => {
    setButtonHandlerCalled(true);
    // Keep getUserMedia on the explicit click's user-activation stack. Permission
    // probing happens independently and must not consume the gesture first.
    if (permissionState === "denied") {
      const refreshedPermission = await queryMicrophonePermission();
      setPermissionState(refreshedPermission);
      if (refreshedPermission === "denied") {
        setMicState("blocked");
        setMessage(`Microphone access is blocked for ${window.location.hostname}. Enable Microphone in your browser's site settings, then try again.`);
        return false;
      }
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      const detail = safeMicrophoneError(
        !window.isSecureContext
          ? new DOMException("Microphone requires a secure context", "SecurityError")
          : new TypeError("navigator.mediaDevices.getUserMedia is unavailable"),
        window.location.hostname,
      );
      setMicState(detail.state);
      setSafeError({ name: detail.name, message: detail.message });
      setMessage(detail.actionableMessage);
      return false;
    }
    setMediaBusy(true);
    setMicState("requesting");
    setSafeError(null);
    try {
      setGetUserMediaCalled(true);
      // Gate A is deliberately the browser's simplest modern acquisition path.
      // No VICIphone, SIP, device preference, or processing constraint runs first.
      const stream = await audioDevices.acquire("PHONE");
      const track = stream.getAudioTracks()[0];
      setMediaStreamCreated(true);
      setAudioTrackCount(stream.getAudioTracks().length);
      if (!track || track.readyState !== "live") throw new DOMException("No live microphone track was returned", "NotReadableError");
      phoneMicStream.current?.getTracks().forEach((oldTrack) => oldTrack.stop());
      phoneMicStream.current = stream;
      (window as ArtemisWindow).__artemisPhoneSourceStream = stream;
      const deviceId = track.getSettings().deviceId;
      const availableInputs = audioDevices.inputs;
      const effectiveDeviceValid = deviceId
        ? availableInputs.some((device) => device.deviceId === deviceId)
        : availableInputs.length > 0;
      if (deviceId) window.localStorage.setItem(PREFERRED_MIC_KEY, deviceId);
      setAudioInputCount(availableInputs.length);
      setStaleDeviceRecovered(false);
      setAudioTrackLive(track.readyState === "live");
      setAudioTrackEnabled(track.enabled);
      setAudioTrackReadyState(track.readyState);
      setAudioTrackMuted(track.muted);
      setSelectedDeviceValid(effectiveDeviceValid);
      setPhoneMediaAttached(false);
      setPhoneMediaSenderExists(false);
      setWebrtcConnectionState("unavailable");
      setMediaReady(false);
      setMicState("requesting");
      setPhoneEngineEnabled(true);
      track.onended = () => {
        setAudioTrackLive(false);
        setAudioTrackEnabled(false);
        setAudioTrackReadyState("ended");
        setPhoneMediaAttached(false);
        setMediaReady(false);
        setMicState("not-enabled");
        setMessage("The microphone stopped. Retry microphone.");
      };
      setPermissionState(await queryMicrophonePermission());
      setMessage("Raw microphone ready. Attaching to phone…");
      return true;
    } catch (error) {
      const detail = safeMicrophoneError(error, window.location.hostname);
      console.warn("[artemis-phone] microphone acquisition failed", {
        name: detail.name,
        message: detail.message,
      });
      setMediaReady(false);
      setAudioTrackLive(false);
      setAudioTrackEnabled(false);
      setMediaStreamCreated(false);
      setAudioTrackCount(0);
      setAudioTrackReadyState("none");
      setAudioTrackMuted(false);
      setSelectedDeviceValid(false);
      setPhoneMediaAttached(false);
      setMicState(detail.state);
      setSafeError({ name: detail.name, message: detail.message });
      setMessage(detail.actionableMessage);
      setPermissionState(await queryMicrophonePermission());
      return false;
    } finally {
      setMediaBusy(false);
    }
  }, [audioDevices, permissionState]);

  const attachMicrophoneToPhone = useCallback(() => {
    const engine = frame.current?.contentWindow as ViciPhoneEngine | null;
    const stream = phoneMicStream.current;
    const track = stream?.getAudioTracks()[0];
    if (!engine || !stream || !track || track.readyState !== "live") return false;
    try {
      const installed = engine.__artemisInstallMicrophone?.(stream) === true;
      if (!installed) throw new DOMException("VICIphone microphone provider is unavailable", "NotReadableError");
      if (engine.uiElements?.audio) {
        engine.uiElements.audio.muted = false;
        engine.uiElements.audio.volume = 1;
        void audioDevices.applySpeaker(engine.uiElements.audio);
      }
      setPhoneMediaAttached(true);
      setMediaReady(true);
      setMicState(track.enabled ? "ready" : "muted");
      setMessage("");
      return true;
    } catch (error) {
      const detail = safeMicrophoneError(error, window.location.hostname);
      setPhoneMediaAttached(false);
      setMediaReady(false);
      setMicState("error");
      setSafeError({ name: detail.name, message: detail.message });
      setMessage("Phone media attachment failed. Open Diagnostics for the exact error.");
      return false;
    }
  }, [audioDevices]);

  const toggleMicrophone = useCallback(() => {
    const track = phoneMicStream.current?.getAudioTracks()[0];
    if (!track || track.readyState !== "live") return;
    track.enabled = !track.enabled;
    setAudioTrackEnabled(track.enabled);
    setMicState(track.enabled ? "ready" : "muted");
  }, []);

  useEffect(() => {
    let active = true;
    void queryMicrophonePermission().then((permission) => {
      if (!active) return;
      setPermissionState(permission);
      if (permission === "denied") setMicState("blocked");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const refreshPermission = () => {
      if (document.visibilityState !== "visible") return;
      void queryMicrophonePermission().then(setPermissionState);
    };
    document.addEventListener("visibilitychange", refreshPermission);
    navigator.mediaDevices?.addEventListener?.("devicechange", refreshPermission);
    return () => {
      document.removeEventListener("visibilitychange", refreshPermission);
      navigator.mediaDevices?.removeEventListener?.("devicechange", refreshPermission);
    };
  }, []);

  useEffect(() => () => {
    phoneMicStream.current?.getTracks().forEach((track) => track.stop());
    phoneMicStream.current = null;
    releasePhoneAudio("PHONE");
    (window as ArtemisWindow).__artemisPhoneSourceStream = null;
  }, [releasePhoneAudio]);

  useEffect(() => {
    const receive = (event: MessageEvent<PhoneEvent>) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.type !== "artemis-phone-state"
      )
        return;
      setState(event.data.state);
      setCaller(event.data.caller || "");
      setMessage(event.data.message || "");
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (!shouldLaunch) return;
    const timer = window.setInterval(() => {
      try {
        const engine = frame.current?.contentWindow as ViciPhoneEngine | null;
        if (!engine?.ua) return;
        const registered = engine.ua.isRegistered?.() === true;
        const next: PhoneState = engine.ringing
          ? "incoming"
          : engine.incall
            ? engine.muted
              ? "muted"
              : "connected"
            : registered
              ? "ready"
              : "disconnected";
        setState(next);
        setCaller(engine.caller || "");
        setPhoneMediaAttached(engine.__artemisPhoneMedia?.providerInstalled === true);
        setPhoneMediaSenderExists(engine.__artemisPhoneMedia?.senderExists === true);
        setWebrtcConnectionState(engine.__artemisPhoneMedia?.connectionState ?? "unavailable");
      } catch {
        // The message bridge remains the fallback during initial iframe load.
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [shouldLaunch]);
  useEffect(() => {
    const engine = frame.current?.contentWindow as ViciPhoneEngine | null;
    if (engine?.uiElements?.audio) void audioDevices.applySpeaker(engine.uiElements.audio);
  }, [audioDevices.selectedSpeakerId, audioDevices.applySpeaker]);
  if (!shouldLaunch) return null;
  const live = state === "connected" || state === "muted";
  const troubled = state === "error" || state === "disconnected";

  return (
    <section
      className={`relative shrink-0 overflow-hidden rounded-xl border px-3 py-2 ${state === "incoming" ? "animate-pulse border-live/60 bg-live/[0.08]" : troubled ? "border-destructive/40 bg-destructive/[0.06]" : "border-border bg-panel/80"}`}
      aria-label="Artemis phone"
    >
      {phoneEngineEnabled ? <iframe
          ref={frame}
          src="/api/vicidial/webphone"
          title="Artemis SIP engine"
          allow="microphone; autoplay"
          onLoad={() => { attachMicrophoneToPhone(); }}
          className={
            diagnostics
              ? "mt-3 h-[220px] w-[380px] border border-border"
              : "pointer-events-none fixed -left-[9999px] top-0 size-px opacity-0"
          }
        /> : null}
      {audioDevices.disconnected ? (
        <div className="mb-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          HEADSET MICROPHONE DISCONNECTED — select another microphone in Audio Devices.
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[260px] border-r border-border/70 pr-3"><VicidialSessionStrip /></div>
        <span
          className={`grid size-10 place-items-center rounded-xl border ${state === "ready" || live ? "border-live/40 bg-live/10 text-live" : troubled ? "border-destructive/40 text-destructive" : "border-gold/30 bg-gold/10 text-gold"}`}
        >
          {state === "registering" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : troubled ? (
            <AlertTriangle className="size-4" />
          ) : (
            <PhoneCall className="size-4" />
          )}
        </span>
        <div>
          <div className="label-caps">
            Artemis phone · Ext {bootstrap.session?.phone?.extension ?? "—"}
          </div>
          <div className="mt-1 grid gap-0.5 text-[11px]">
            <div><span className="text-muted-foreground">PHONE:</span> <span className={state === "ready" || live ? "text-live" : "text-foreground"}>{state === "registering" ? "Registering" : state === "offline" || state === "disconnected" || state === "error" ? "Not registered" : "Registered"}</span></div>
            <div><span className="text-muted-foreground">MICROPHONE:</span> <span className={micState === "ready" ? "text-live" : micState === "blocked" || micState === "not-found" || micState === "error" ? "text-destructive" : "text-foreground"}>{MIC_LABEL[micState].replace("Microphone ", "")}</span></div>
            <div><span className="text-muted-foreground">CALL:</span> <span className="text-foreground">{state === "incoming" ? "Ringing" : live ? state === "muted" ? "Connected · Muted" : "Connected" : "Idle"}</span></div>
          </div>
          {caller && <div className="text-[11px] text-muted-foreground">{caller}</div>}
          {message && <div className="text-[11px] text-destructive">{message}</div>}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!mediaReady && (
            <button
              type="button"
              onClick={() => void enableMedia()}
              disabled={mediaBusy}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-gold/50 bg-gold/10 px-3 text-[12px] font-semibold text-gold hover:bg-gold/15 disabled:opacity-60"
            >
              {mediaBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Mic className="size-3.5" />}
              {micState === "blocked" || micState === "not-found" || micState === "error" ? "Retry microphone" : "Enable microphone for calls"}
            </button>
          )}
          {state === "incoming" && (
            <Button
              onClick={() => {
                if (mediaReady) command("answer");
                else void enableMedia().then((ready) => { if (ready) command("answer"); });
              }}
              className="h-11 bg-live px-6 text-black hover:bg-live/80"
            >
              <PhoneCall /> Answer
            </Button>
          )}
          {live && (
            <Button onClick={() => command("hangup")} variant="destructive" className="h-10">
              <PhoneOff /> End call
            </Button>
          )}
          <Button
            onClick={() => live ? command("mute") : toggleMicrophone()}
            variant="outline"
            disabled={!live && !mediaReady}
            className="border-border"
          >
            {state === "muted" || micState === "muted" ? <MicOff /> : <Mic />}
            {state === "muted" || micState === "muted" ? "Unmute" : "Mute"}
          </Button>
          <Button
            onClick={() => setKeypad(true)}
            variant="outline"
            disabled={!live}
            className="border-border"
          >
            <Grid3x3 /> Keypad
          </Button>
          {troubled && (
            <Button
              onClick={() => command("reconnect")}
              variant="outline"
              className="border-gold/40 text-gold"
            >
              <RefreshCw /> Reconnect
            </Button>
          )}
          <button
            type="button"
            onClick={() => setDiagnostics((v) => !v)}
            className="inline-flex items-center gap-1 px-2 text-[10px] text-muted-foreground hover:text-gold"
            title="Admin phone diagnostics"
          >
            <ShieldCheck className="size-3" /> Diagnostics <ChevronDown className="size-3" />
          </button>
        </div>
      </div>
      {diagnostics ? (
        <div className="mt-3 grid gap-1 rounded-lg border border-border bg-black/20 p-2 font-mono text-[10px] text-muted-foreground">
          <div className="mb-2 grid gap-2 font-sans text-[11px] sm:grid-cols-2">
            <label>AUDIO DEVICES · MICROPHONE
              <select value={audioDevices.selectedMicrophoneId ?? ""} onChange={(event) => { audioDevices.selectMicrophone(event.target.value); setMediaReady(false); setPhoneEngineEnabled(false); setMicState("not-enabled"); }} className="mt-1 w-full rounded border border-border bg-panel p-1.5 text-foreground">
                <option value="" disabled>Select headset microphone</option>
                {audioDevices.inputs.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{device.label || `Microphone ${index + 1}`}</option>)}
              </select>
            </label>
            <label>AUDIO DEVICES · SPEAKER
              <select value={audioDevices.selectedSpeakerId ?? ""} onChange={(event) => audioDevices.selectSpeaker(event.target.value)} disabled={!audioDevices.outputs.length} className="mt-1 w-full rounded border border-border bg-panel p-1.5 text-foreground disabled:opacity-50">
                <option value="">{audioDevices.outputs.length ? "Select headset speaker" : "Output selection unsupported"}</option>
                {audioDevices.outputs.map((device, index) => <option value={device.deviceId} key={device.deviceId}>{device.label || `Speaker ${index + 1}`}</option>)}
              </select>
            </label>
          </div>
          <span>SELECTED_MICROPHONE={audioDevices.inputs.find((device) => device.deviceId === audioDevices.selectedMicrophoneId)?.label || "none"}</span>
          <span>SELECTED_SPEAKER={audioDevices.outputs.find((device) => device.deviceId === audioDevices.selectedSpeakerId)?.label || "default/unsupported"}</span>
          <span>HEADSET_DISCONNECTED={String(audioDevices.disconnected)}</span>
          {audioDevices.tracks.map((track) => <span key={`${track.owner}-${track.deviceIdShort}`}>BROWSER_TRACK owner={track.owner} label={track.label} device={track.deviceIdShort} state={track.readyState} enabled={String(track.enabled)} muted={String(track.muted)}</span>)}
          <span>DIRECT_ARTEMIS_MIC={audioDevices.tracks.some((track) => track.owner === "DIRECT_ARTEMIS_MIC") ? "ACTIVE" : "INACTIVE"}</span>
          <span>ARTEMIS_PRIVATE_OUTPUT={artemisAi.orbState === "SPEAKING" ? "ACTIVE" : "INACTIVE"}</span>
          {(artemisAi.health?.audioStreams ?? []).map((stream) => <span key={stream.source}>{stream.source} channel={stream.targetChannelId} direction={stream.spyDirection} frames={stream.frames} seconds={stream.audioSeconds.toFixed(1)} finals={stream.transcriptFinals} participant={stream.participantId ?? "unknown"} linked={stream.linkedId ?? "unknown"}</span>)}
          <span>ARTEMIS_OUTPUT_TO_CUSTOMER=false</span>
          <span>SECURE_CONTEXT={String(window.isSecureContext)}</span>
          <span>MEDIA_DEVICES_AVAILABLE={String(Boolean(navigator.mediaDevices))}</span>
          <span>GETUSERMEDIA_AVAILABLE={String(Boolean(navigator.mediaDevices?.getUserMedia))}</span>
          <span>PERMISSIONS_API_AVAILABLE={String(Boolean(navigator.permissions?.query))}</span>
          <span>BUTTON_HANDLER_CALLED={String(buttonHandlerCalled)}</span>
          <span>GETUSERMEDIA_CALLED={String(getUserMediaCalled)}</span>
          <span>GUM_STARTED={String(getUserMediaCalled)}</span>
          <span>GUM_RESOLVED={String(mediaStreamCreated)}</span>
          <span>GUM_REJECTED={String(getUserMediaCalled && !mediaStreamCreated && safeError !== null)}</span>
          <span>PERMISSION_STATE={permissionState}</span>
          <span>MIC_PERMISSION={permissionState}</span>
          <span>GETUSERMEDIA_ERROR_NAME={safeError?.name ?? "none"}</span>
          <span>GETUSERMEDIA_ERROR_MESSAGE={safeError?.message ?? "none"}</span>
          <span>AUDIO_INPUT_COUNT={audioInputCount ?? "unknown"}</span>
          <span>MEDIASTREAM_CREATED={String(mediaStreamCreated)}</span>
          <span>AUDIO_TRACK_COUNT={audioTrackCount}</span>
          <span>AUDIO_TRACK_READY_STATE={audioTrackReadyState}</span>
          <span>AUDIO_TRACK_LIVE={String(audioTrackLive)}</span>
          <span>AUDIO_TRACK_ENABLED={String(audioTrackEnabled)}</span>
          <span>AUDIO_TRACK_MUTED={String(audioTrackMuted)}</span>
          <span>SELECTED_DEVICE_VALID={selectedDeviceValid === null ? "unknown" : String(selectedDeviceValid)}</span>
          <span>PHONE_MEDIA_SENDER_EXISTS={String(phoneMediaSenderExists)}</span>
          <span>PHONE_MEDIA_ATTACHED={String(phoneMediaAttached)}</span>
          <span>TRACK_ATTACHED_TO_PHONE={String(phoneMediaAttached)}</span>
          <span>WEBRTC_CONNECTION_STATE={webrtcConnectionState}</span>
          <span>STALE_DEVICE_RECOVERED={String(staleDeviceRecovered)}</span>
          <span>ORIGIN={window.location.origin}</span>
          <span>VISIBILITY={document.visibilityState}</span>
        </div>
      ) : null}
      <Dialog open={keypad} onOpenChange={setKeypad}>
        <DialogContent className="border-border bg-panel sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="font-display">DTMF keypad</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {DTMF.map((digit) => (
              <button
                key={digit}
                onClick={() => command("dtmf", digit)}
                className="rounded-lg border border-border bg-panel-raised py-3 font-numeric text-lg text-foreground hover:border-gold/50 hover:text-gold"
              >
                {digit}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
