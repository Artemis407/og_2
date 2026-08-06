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
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
        {transcript.length === 0 ? (
          <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
            {demoMode === "neutral" && callStatus === "idle"
              ? "Transcription is armed. Lines will stream here as soon as the call connects."
              : "Waiting for the first spoken line…"}
          </p>
        ) : (
          transcript.map((l) => {
            const agent = l.speaker === "Agent";
            return (
              <div
                key={l.id}
                className={cn(
                  "group animate-fade-up rounded-lg border px-3 py-2.5 transition-colors",
                  l.highlighted
                    ? "border-gold/35 bg-gold/[0.07]"
                    : agent
                      ? "border-border/70 panel-raised-surface"
                      : "border-transparent bg-live/[0.045] hover:border-live/20",
                )}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 font-instrument text-[10px] uppercase tracking-[0.07em]",
                      agent ? "text-gold/90" : "text-live/90",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1 rounded-full",
                        agent ? "bg-gold/80" : "bg-live/80",
                      )}
                    />
                    {l.speaker}
                  </span>
                  <span className="font-numeric text-[10px] text-muted-foreground/70">{l.at}</span>
                  {l.highlighted ? (
                    <span className="ml-auto rounded-md border border-gold/30 bg-gold/10 px-1.5 py-0.5 font-instrument text-[9px] uppercase tracking-[0.07em] text-gold">
                      Copilot
                    </span>
                  ) : null}
                </div>
                <p
                  className={cn(
                    "text-[13px] leading-[1.65]",
                    l.highlighted ? "text-gold" : "text-foreground/90",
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
    </Panel>
  );
}
