import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { queryMicrophonePermission, type MicrophonePermissionState } from "./browser-microphone";

export type AudioConsumer = "PHONE" | "DIRECT_ARTEMIS_MIC";
type TrackDiagnostic = { owner: AudioConsumer; label: string; deviceIdShort: string; readyState: MediaStreamTrackState; enabled: boolean; muted: boolean };
type AudioDeviceContextValue = {
  inputs: MediaDeviceInfo[];
  outputs: MediaDeviceInfo[];
  selectedMicrophoneId: string | null;
  selectedSpeakerId: string | null;
  permission: MicrophonePermissionState;
  disconnected: boolean;
  tracks: TrackDiagnostic[];
  acquire: (owner: AudioConsumer) => Promise<MediaStream>;
  release: (owner: AudioConsumer) => void;
  selectMicrophone: (deviceId: string) => void;
  selectSpeaker: (deviceId: string) => void;
  applySpeaker: (element: HTMLMediaElement | null) => Promise<void>;
  refresh: () => Promise<void>;
};

const MIC_KEY = "artemis.audio.microphoneDeviceId";
const SPEAKER_KEY = "artemis.audio.speakerDeviceId";
const Context = createContext<AudioDeviceContextValue | null>(null);

function shortId(value: string) {
  if (!value) return "unknown";
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0").slice(0, 8);
}

export function ArtemisAudioDeviceProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicrophoneId, setSelectedMicrophoneId] = useState<string | null>(() => typeof window === "undefined" ? null : localStorage.getItem(MIC_KEY));
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string | null>(() => typeof window === "undefined" ? null : localStorage.getItem(SPEAKER_KEY));
  const [permission, setPermission] = useState<MicrophonePermissionState>("unsupported");
  const [disconnected, setDisconnected] = useState(false);
  const [revision, setRevision] = useState(0);
  const physical = useRef<MediaStream | null>(null);
  const consumers = useRef(new Map<AudioConsumer, MediaStream>());

  const stopAll = useCallback(() => {
    consumers.current.forEach((stream) => stream.getTracks().forEach((track) => track.stop()));
    consumers.current.clear();
    physical.current?.getTracks().forEach((track) => track.stop());
    physical.current = null;
    setRevision((value) => value + 1);
  }, []);

  const refresh = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const nextInputs = devices.filter((device) => device.kind === "audioinput");
    setInputs(nextInputs);
    setOutputs(devices.filter((device) => device.kind === "audiooutput"));
    setPermission(await queryMicrophonePermission());
    if (selectedMicrophoneId && !nextInputs.some((device) => device.deviceId === selectedMicrophoneId)) {
      stopAll();
      setDisconnected(true);
    } else setDisconnected(false);
  }, [selectedMicrophoneId, stopAll]);

  useEffect(() => {
    void refresh();
    const changed = () => void refresh();
    navigator.mediaDevices?.addEventListener?.("devicechange", changed);
    return () => { navigator.mediaDevices?.removeEventListener?.("devicechange", changed); };
  }, [refresh]);
  useEffect(() => () => stopAll(), [stopAll]);

  const acquire = useCallback(async (owner: AudioConsumer) => {
    const existing = consumers.current.get(owner);
    if (existing?.getAudioTracks().some((track) => track.readyState === "live")) return existing;
    if (disconnected) throw new DOMException("Selected headset microphone is disconnected", "NotFoundError");
    let source = physical.current;
    if (!source?.getAudioTracks().some((track) => track.readyState === "live")) {
      if (!selectedMicrophoneId) {
        // This is the sole bootstrap request. Its resolved physical device becomes authoritative.
        source = await navigator.mediaDevices.getUserMedia({ audio: true });
        const resolved = source.getAudioTracks()[0]?.getSettings().deviceId;
        if (!resolved) { source.getTracks().forEach((track) => track.stop()); throw new DOMException("Select a headset microphone", "NotFoundError"); }
        localStorage.setItem(MIC_KEY, resolved);
        setSelectedMicrophoneId(resolved);
      } else {
        source = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: selectedMicrophoneId } } });
      }
      physical.current = source;
      await refresh();
    }
    const sourceTrack = source.getAudioTracks()[0];
    if (!sourceTrack || sourceTrack.readyState !== "live") throw new DOMException("Selected headset did not return live audio", "NotReadableError");
    const stream = new MediaStream([sourceTrack.clone()]);
    consumers.current.set(owner, stream);
    stream.getAudioTracks()[0]!.onended = () => { consumers.current.delete(owner); setRevision((value) => value + 1); };
    setRevision((value) => value + 1);
    return stream;
  }, [disconnected, refresh, selectedMicrophoneId]);

  const release = useCallback((owner: AudioConsumer) => {
    consumers.current.get(owner)?.getTracks().forEach((track) => track.stop());
    consumers.current.delete(owner);
    if (consumers.current.size === 0) {
      physical.current?.getTracks().forEach((track) => track.stop());
      physical.current = null;
    }
    setRevision((value) => value + 1);
  }, []);

  const selectMicrophone = useCallback((deviceId: string) => {
    stopAll();
    localStorage.setItem(MIC_KEY, deviceId);
    setSelectedMicrophoneId(deviceId);
    setDisconnected(false);
  }, [stopAll]);
  const selectSpeaker = useCallback((deviceId: string) => {
    localStorage.setItem(SPEAKER_KEY, deviceId);
    setSelectedSpeakerId(deviceId);
  }, []);
  const applySpeaker = useCallback(async (element: HTMLMediaElement | null) => {
    if (!element || !selectedSpeakerId || !("setSinkId" in element)) return;
    await (element as HTMLMediaElement & { setSinkId(id: string): Promise<void> }).setSinkId(selectedSpeakerId);
  }, [selectedSpeakerId]);
  const tracks = useMemo(() => {
    void revision;
    return [...consumers.current.entries()].flatMap(([owner, stream]) => stream.getAudioTracks().map((track) => ({
      owner, label: track.label || "Audio input", deviceIdShort: shortId(track.getSettings().deviceId || ""), readyState: track.readyState, enabled: track.enabled, muted: track.muted,
    })));
  }, [revision]);

  return <Context.Provider value={{ inputs, outputs, selectedMicrophoneId, selectedSpeakerId, permission, disconnected, tracks, acquire, release, selectMicrophone, selectSpeaker, applySpeaker, refresh }}>{children}</Context.Provider>;
}

export function useArtemisAudioDevices() {
  const value = useContext(Context);
  if (!value) throw new Error("useArtemisAudioDevices requires ArtemisAudioDeviceProvider");
  return value;
}
