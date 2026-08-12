import { memo, useEffect, useRef, type CSSProperties } from "react";

import artemisOrbPoster from "@/assets/artemis-orb.png";
import { cn } from "@/lib/utils";
import { createOrbSignal, type ArtemisOrbState, type OrbSignalSource } from "./voice-signal";

export type ArtemisOrbProps = {
  signal?: OrbSignalSource;
  state?: ArtemisOrbState;
  className?: string;
  style?: CSSProperties;
  onRendererError?: () => void;
  onPerformanceSample?: (fps: number) => void;
};

type ArtemisOrbVideoProps = {
  onError?: () => void;
};

const ArtemisOrbVideo = memo(function ArtemisOrbVideo({ onError }: ArtemisOrbVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => {
      if (preference.matches) video.pause();
      else void video.play().catch(() => onError?.());
    };
    const recoverPlayback = () => {
      if (!preference.matches && video.paused) void video.play().catch(() => onError?.());
    };
    updatePreference();
    preference.addEventListener?.("change", updatePreference);
    window.addEventListener("pageshow", recoverPlayback);
    document.addEventListener("visibilitychange", recoverPlayback);
    return () => {
      preference.removeEventListener?.("change", updatePreference);
      window.removeEventListener("pageshow", recoverPlayback);
      document.removeEventListener("visibilitychange", recoverPlayback);
    };
  }, [onError]);

  return (
    <>
      <img src={artemisOrbPoster} alt="" className="artemis-command-orb-video absolute inset-0" />
      <video
        ref={videoRef}
        className="artemis-command-orb-video relative"
        src="/artemis-orb.mp4"
        poster={artemisOrbPoster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onError={onError}
        onStalled={onError}
        onEmptied={onError}
        aria-hidden="true"
      />
    </>
  );
});

function commandCenterOrbPresentationState(state: ArtemisOrbState): ArtemisOrbState {
  if (state === "interrupted") return "speaking";
  return state;
}

export function ArtemisOrb({
  signal,
  state = "idle",
  className,
  style,
  onRendererError,
}: ArtemisOrbProps) {
  const localSignal = useRef({ current: createOrbSignal() });
  const source = signal ?? localSignal.current;
  const orbRef = useRef<HTMLSpanElement>(null);

  // Keep the existing voice-state channel intact even though the approved
  // animation, rather than a WebGL shader, now owns the visual rendering.
  source.current.state = state;

  useEffect(() => {
    let frame = 0;
    const render = () => {
      const node = orbRef.current;
      if (node) {
        const input = source.current.inputAmplitude;
        const output = source.current.outputAmplitude;
        node.style.setProperty("--orb-input", input.toFixed(3));
        node.style.setProperty("--orb-output", output.toFixed(3));
        node.style.setProperty("--orb-energy", Math.max(input, output).toFixed(3));
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [source]);

  return (
    <span
      ref={orbRef}
      aria-hidden="true"
      data-state={commandCenterOrbPresentationState(state)}
      className={cn("artemis-command-orb pointer-events-none relative block aspect-square w-full overflow-visible", className)}
      style={style}
    >
      <span className="artemis-command-orb-halo absolute inset-0" />
      <span className="artemis-command-orb-video-shell absolute">
        <ArtemisOrbVideo onError={onRendererError} />
      </span>
    </span>
  );
}
