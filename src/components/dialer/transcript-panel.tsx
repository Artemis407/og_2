import { useEffect, useRef } from "react";
import { Captions } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { Panel, PanelHeader } from "./primitives";
import { LiveBadge } from "./timeline-panel";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

export function TranscriptPanel() {
  const { transcript, isLive, autoScroll, setAutoScroll, demoMode, callStatus } = useDialer();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll) endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [transcript, autoScroll]);

  return (
    <Panel className="min-w-0 flex-1">
      <PanelHeader
        title="Live Transcript"
        icon={<Captions className="size-3.5" />}
        right={
          <span className="flex items-center gap-2.5">
            <LiveBadge active={isLive} />
            <label className="flex items-center gap-1.5 font-instrument text-[9px] uppercase tracking-[0.07em] text-muted-foreground">
              Auto Scroll
              <Switch
                checked={autoScroll}
                onCheckedChange={setAutoScroll}
                aria-label="Auto scroll transcript"
              />
            </label>
          </span>
        }
      />
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        {transcript.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            {demoMode === "neutral" && callStatus === "idle"
              ? "Transcription is armed. Lines will stream here as soon as the call connects."
              : "Waiting for the first spoken line…"}
          </p>
        ) : (
          transcript.map((l) => (
            <div key={l.id} className="animate-fade-up">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "font-instrument text-[9px] uppercase tracking-[0.08em]",
                    l.speaker === "Agent" ? "text-gold" : "text-live",
                  )}
                >
                  {l.speaker}
                </span>
                <span className="label-caps">{l.at}</span>
              </div>
              <p
                className={cn(
                  "text-[12.5px] leading-relaxed",
                  l.highlighted
                    ? "rounded-lg border border-gold/40 bg-gold/8 px-2 py-1 text-gold"
                    : "text-foreground",
                )}
              >
                {l.text}
              </p>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </Panel>
  );
}
