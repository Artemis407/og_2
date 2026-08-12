import { useCallback, useRef, useState } from "react";
import { ArtemisOrb } from "@/components/artemis/orb/artemis-orb";
import { useCommandCenterVoice } from "./use-command-center-voice";
import { Mic, Pause, Play, Volume2, VolumeX } from "lucide-react";

export function CommandCenterAssistant() {
  const voice = useCommandCenterVoice();
  const stage = useRef<HTMLDivElement>(null);
  const [rendererFallback, setRendererFallback] = useState(false);
  const handleRendererError = useCallback(() => {
    stage.current?.setAttribute("data-renderer-error", "true");
    setRendererFallback(true);
  }, []);
  return (
    <div
      ref={stage}
      className="relative mx-auto flex min-h-[390px] w-full max-w-[560px] items-center justify-center overflow-visible sm:min-h-[460px]"
      data-command-center-orb
      data-orb-state={voice.state}
    >
      <button
        type="button"
        onClick={() => void voice.activate()}
        aria-label={voice.active ? "Deactivate Artemis" : "Activate Artemis"}
        aria-pressed={voice.active}
        className="group relative block w-full max-w-[500px] touch-manipulation rounded-[48%] bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-cc-cyan/70 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[17%] rounded-full bg-[radial-gradient(circle,rgba(87,72,255,0.13),rgba(33,93,255,0.045)_45%,transparent_72%)] blur-2xl transition-opacity duration-700 group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          data-orb-persistent-fallback
          className={`absolute inset-[13%] z-0 overflow-hidden rounded-[46%_54%_48%_52%/52%_44%_56%_48%] bg-[radial-gradient(circle_at_34%_28%,rgba(58,205,255,0.95),rgba(55,82,255,0.72)_23%,rgba(117,48,255,0.72)_48%,rgba(236,40,190,0.68)_70%,rgba(20,13,73,0.2)_88%,transparent_100%)] shadow-[0_0_55px_rgba(80,70,255,0.35),inset_-24px_-18px_48px_rgba(21,8,66,0.62)] transition-opacity duration-500 animate-[pulse_4.8s_ease-in-out_infinite] ${rendererFallback ? "opacity-100" : "opacity-70"}`}
        >
            <span className="absolute inset-[8%] rounded-[42%_58%_55%_45%/50%_42%_58%_50%] bg-[conic-gradient(from_25deg,transparent,rgba(40,210,255,0.62),transparent_24%,rgba(210,42,255,0.58),transparent_52%,rgba(62,106,255,0.7),transparent_78%)] mix-blend-screen blur-[2px] animate-[spin_13s_linear_infinite]" />
            <span className="absolute inset-[19%] rounded-full bg-[radial-gradient(circle_at_58%_42%,rgba(255,80,220,0.7),rgba(60,110,255,0.46)_42%,transparent_72%)] blur-md" />
        </span>
        <ArtemisOrb
          signal={voice.signal}
          state={voice.state}
          className={rendererFallback ? "opacity-0" : undefined}
          onRendererError={handleRendererError}
          onPerformanceSample={(fps) => stage.current?.setAttribute("data-orb-fps", fps.toFixed(1))}
        />
      </button>
      {voice.error ? (
        <p
          role="status"
          className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-cc-violet/20 bg-cc-bg/85 px-3 py-1.5 text-[11px] text-cc-muted shadow-lg backdrop-blur-sm"
        >
          {voice.error}
        </p>
      ) : null}
      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cc-border-soft bg-cc-bg/88 p-1.5 shadow-lg backdrop-blur-md">
        <span className="flex items-center gap-1.5 px-2 text-[10px] uppercase tracking-[0.12em] text-cc-muted">
          {voice.state === "listening" ? <Mic className="size-3 text-cc-cyan" /> : voice.state === "speaking" ? <Volume2 className="size-3 text-cc-pink" /> : null}
          {voice.state}
        </span>
        <button type="button" onClick={voice.toggleMute} disabled={!voice.active} aria-label={voice.muted ? "Unmute Artemis voice" : "Mute Artemis voice"} className="grid size-8 place-items-center rounded-full text-cc-muted transition-colors hover:bg-white/[0.06] hover:text-cc-text disabled:opacity-35">
          {voice.muted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
        </button>
        <button type="button" onClick={voice.togglePause} disabled={!voice.active} aria-label={voice.paused ? "Resume Artemis voice interaction" : "Pause Artemis voice interaction"} className="grid size-8 place-items-center rounded-full text-cc-muted transition-colors hover:bg-white/[0.06] hover:text-cc-text disabled:opacity-35">
          {voice.paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}
