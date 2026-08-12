import { useCallback, useEffect, useRef, useState } from "react";
import {
  attachOrbAudioAnalysis,
  createOrbSignal,
  type ArtemisOrbState,
  type OrbSignalSource,
} from "@/components/artemis/orb/voice-signal";
import { executeArtemisEmailAction } from "@/lib/email/email.functions";
import type { EmailAction } from "@/services/email/contracts";
import { useServerFn } from "@tanstack/react-start";

export function useCommandCenterVoice() {
  const executeEmailAction = useServerFn(executeArtemisEmailAction);
  const signal = useRef(createOrbSignal()) as OrbSignalSource;
  const [state, setStateValue] = useState<ArtemisOrbState>("idle"),
    [error, setError] = useState(""),
    [muted, setMuted] = useState(false),
    [paused, setPaused] = useState(false);
  const peer = useRef<RTCPeerConnection | null>(null),
    data = useRef<RTCDataChannel | null>(null),
    media = useRef<MediaStream | null>(null),
    context = useRef<AudioContext | null>(null),
    gainNode = useRef<GainNode | null>(null),
    gainValue = useRef(1),
    mutedRef = useRef(false),
    pausedRef = useRef(false),
    audio = useRef<HTMLAudioElement | null>(null),
    stops = useRef<Array<() => void>>([]);
  const setState = useCallback(
    (next: ArtemisOrbState) => {
      signal.current.state = next;
      setStateValue(next);
    },
    [signal],
  );
  const teardown = useCallback(
    (next: ArtemisOrbState = "idle") => {
      stops.current.splice(0).forEach((stop) => stop());
      data.current?.close();
      data.current = null;
      peer.current?.close();
      peer.current = null;
      media.current?.getTracks().forEach((track) => track.stop());
      media.current = null;
      gainNode.current?.disconnect();
      gainNode.current = null;
      if (audio.current) {
        audio.current.pause();
        audio.current.srcObject = null;
      }
      void context.current?.close();
      context.current = null;
      signal.current.inputAmplitude = 0;
      signal.current.outputAmplitude = 0;
      signal.current.bass = 0;
      signal.current.mids = 0;
      signal.current.highs = 0;
      mutedRef.current = false;
      pausedRef.current = false;
      setMuted(false);
      setPaused(false);
      setState(next);
    },
    [setState, signal],
  );
  useEffect(() => () => teardown(), [teardown]);

  const onEvent = useCallback(
    async (raw: string) => {
      let event: Record<string, unknown>;
      try {
        event = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(event.type || "");
      if (pausedRef.current && type !== "error" && type !== "response.function_call_arguments.done") return;
      if (mutedRef.current && (type === "session.created" || type === "session.updated" || type === "response.done")) {
        setState("muted");
        return;
      }
      if (type === "session.created" || type === "session.updated") setState("listening");
      else if (type === "input_audio_buffer.speech_started") {
        if (signal.current.state === "speaking") {
          signal.current.interruption = 1;
          setState("interrupted");
          const channel = data.current;
          if (channel?.readyState === "open") {
            channel.send(JSON.stringify({ type: "response.cancel" }));
            channel.send(JSON.stringify({ type: "output_audio_buffer.clear" }));
          }
        }
        setState("listening");
      } else if (type === "input_audio_buffer.speech_stopped" || type === "response.created")
        setState("thinking");
      else if (
        type === "response.output_audio.delta" ||
        type === "response.output_audio_transcript.delta"
      )
        setState("speaking");
      else if (type === "response.done") setState("listening");
      else if (type === "response.function_call_arguments.done") {
        const channel = data.current;
        const callId = String(event.call_id || "");
        if (!callId || channel?.readyState !== "open") return;
        try {
          const args = JSON.parse(String(event.arguments || "{}")) as Record<string, unknown>;
          const action = { type: String(event.name || ""), ...args } as EmailAction;
          const result = await executeEmailAction({ data: { surface: "admin", action } });
          if (action.type === "open_email_composer") window.dispatchEvent(new CustomEvent("artemis:command-center-select", { detail: "email" }));
          channel.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(result) } }));
          channel.send(JSON.stringify({ type: "response.create" }));
        } catch (cause) {
          channel.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify({ ok: false, error: cause instanceof Error ? cause.message : "Email action failed" }) } }));
          channel.send(JSON.stringify({ type: "response.create" }));
        }
      }
      else if (type === "error") {
        setError("Voice connection interrupted — click to reconnect");
        teardown("error");
      }
    },
    [executeEmailAction, setState, signal, teardown],
  );

  const start = useCallback(async () => {
    if (peer.current) {
      setState("disconnecting");
      teardown("idle");
      setPaused(false);
      return;
    }
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
      setError("Voice is unavailable in this browser");
      setState("error");
      return;
    }
    setError("");
    setState("connecting");
    try {
      // Both calls begin directly inside the intentional orb gesture. The browser owns permission UI.
      const streamPromise = navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const outputContext = new AudioContext();
      context.current = outputContext;
      await outputContext.resume();
      const stream = await streamPromise;
      media.current = stream;
      stops.current.push(attachOrbAudioAnalysis(outputContext, stream, signal, "input"));
      const pc = new RTCPeerConnection();
      peer.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      const output = new Audio();
      output.autoplay = true;
      output.muted = true;
      audio.current = output;
      pc.ontrack = (event) => {
        const remote = event.streams[0] ?? new MediaStream([event.track]);
        output.srcObject = remote;
        const source = outputContext.createMediaStreamSource(remote),
          gain = outputContext.createGain();
        gainNode.current = gain;
        gain.gain.value = gainValue.current;
        source.connect(gain).connect(outputContext.destination);
        stops.current.push(attachOrbAudioAnalysis(outputContext, remote, signal, "output"));
        void outputContext.resume();
        void output.play().catch(() => undefined);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
          setError("Voice connection interrupted — click to reconnect");
          teardown("error");
        }
      };
      const channel = pc.createDataChannel("oai-events");
      data.current = channel;
      channel.onopen = () => {
        setState("listening");
        channel.send(
          JSON.stringify({
            type: "response.create",
            response: {
              instructions:
                "Greet the administrator as Artemis in one brief sentence, then invite them to speak.",
              max_output_tokens: 48,
            },
          }),
        );
      };
      channel.onmessage = (event) => onEvent(String(event.data));
      channel.onerror = () => {
        setError("Voice connection interrupted — click to reconnect");
        teardown("error");
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const response = await fetch("/api/ai/admin-voice/session", {
        method: "POST",
        headers: { "content-type": "application/sdp", "x-artemis-voice": "marin" },
        body: offer.sdp,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Artemis Voice could not connect");
      }
      const gain = Number(response.headers.get("x-artemis-output-gain"));
      if (Number.isFinite(gain) && gain >= 0.25 && gain <= 1) {
        gainValue.current = gain;
        if (gainNode.current) gainNode.current.gain.value = gain;
      }
      await pc.setRemoteDescription({ type: "answer", sdp: await response.text() });
    } catch (cause) {
      teardown("error");
      const denied = cause instanceof DOMException && cause.name === "NotAllowedError";
      setError(
        denied
          ? "Microphone access is required for voice."
          : cause instanceof Error
            ? cause.message
            : "Artemis Voice is unavailable",
      );
    }
  }, [onEvent, setState, signal, teardown]);
  const toggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (gainNode.current) gainNode.current.gain.value = next ? 0 : gainValue.current;
    setState(next ? "muted" : peer.current ? "listening" : "idle");
  }, [muted, setState]);
  const togglePause = useCallback(() => {
    const next = !paused;
    setPaused(next);
    pausedRef.current = next;
    media.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    if (gainNode.current) gainNode.current.gain.value = next || muted ? 0 : gainValue.current;
    const channel = data.current;
    const responseActive = signal.current.state === "speaking" || signal.current.state === "interrupted";
    if (next && responseActive && channel?.readyState === "open") {
      channel.send(JSON.stringify({ type: "response.cancel" }));
      channel.send(JSON.stringify({ type: "output_audio_buffer.clear" }));
    }
    setState(next ? "paused" : muted ? "muted" : peer.current ? "listening" : "idle");
  }, [muted, paused, setState, signal]);
  return { signal, state, error, active: Boolean(peer.current), muted, paused, activate: start, toggleMute, togglePause };
}
