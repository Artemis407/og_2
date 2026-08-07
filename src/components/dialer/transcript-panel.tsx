import { useEffect, useRef } from "react";
import { Captions } from "lucide-react";

import { useDialer } from "@/lib/dialer/store";
import { CollapsiblePanel } from "./primitives";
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
    <CollapsiblePanel
      storageKey="transcript"
      className="min-w-0 flex-1"
      title="Live Transcript"
      icon={<Captions className="size-3.5" />}
      right={
        <span className="flex items-center gap-2.5">
          <LiveBadge active={isLive} />
          <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            Auto scroll
            <Switch
              checked={autoScroll}
              onCheckedChange={setAutoScroll}
              aria-label="Auto scroll transcript"
            />
          </label>
        </span>
      }
    >
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
        {transcript.length === 0 ? (
          <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
            {callStatus === "idle"
              ? "No active call. Live transcription starts when a VICIdial call connects — real-time speech-to-text is not connected yet."
              : "Waiting for the first spoken line…"}
          </p>
        ) : (
          transcript.map((l) => {
            const agent = l.speaker === "Agent";
            return (
              <div
                key={l.id}
                className={cn(
                  "group animate-fade-up border-l-2 pl-3 pr-1 py-1.5 transition-colors rounded-r-md hover:bg-white/[0.018]",
                  l.highlighted
                    ? "border-l-gold/70 bg-gold/[0.05]"
                    : agent
                      ? "border-l-gold/35"
                      : "border-l-[#6f91b8]/45",
                )}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-[11px] font-medium",
                      agent ? "text-gold/85" : "text-[#8fa9c6]",
                    )}
                  >
                    {l.speaker}
                  </span>
                  <span className="font-numeric text-[10px] text-muted-foreground/70">{l.at}</span>
                  {l.highlighted ? (
                    <span className="ml-auto rounded-md border border-gold/25 bg-gold/10 px-1.5 py-0.5 text-[10px] font-medium text-gold">
                      Copilot
                    </span>
                  ) : null}
                </div>
                <p
                  className={cn(
                    "text-[13px] leading-[1.65]",
                    l.highlighted ? "text-gold-soft" : "text-foreground/85",
                  )}
                >
                  {l.text}
                </p>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </CollapsiblePanel>
  );
}
