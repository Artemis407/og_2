import { useState } from "react";
import { Sparkles, Volume2, VolumeX } from "lucide-react";

import { AI_SUGGESTION } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { Panel, PanelHeader, ToolButton } from "./primitives";
import { LiveBadge } from "./timeline-panel";
import { cn } from "@/lib/utils";

export function AiCopilotPanel() {
  const { demoMode, setDemoMode, isLive, insertResponse, openComingSoon } = useDialer();
  const [audio, setAudio] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const live = demoMode === "live";

  return (
    <Panel className="w-[318px] shrink-0">
      <PanelHeader
        title="AI Copilot"
        icon={<Sparkles className="size-3.5" />}
        right={
          <span className="flex items-center gap-1.5">
            <LiveBadge active={isLive} />
            <button
              type="button"
              onClick={() => setDemoMode(live ? "neutral" : "live")}
              className="font-instrument text-[9px] uppercase tracking-[0.07em] text-gold hover:underline"
            >
              {live ? "Neutral" : "Live Example"}
            </button>
          </span>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!live ? (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            AI Copilot is listening. Suggestions will appear when a customer question or objection is
            detected.
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-gold/35 bg-gold/8 p-2.5">
              <div className="flex items-center justify-between">
                <span className="label-caps text-gold">{AI_SUGGESTION.label}</span>
                <span className="font-instrument text-[10px] text-gold">
                  {AI_SUGGESTION.confidence}% confidence
                </span>
              </div>
              <p className="mt-1 text-[12px] italic text-foreground">{AI_SUGGESTION.trigger}</p>
            </div>

            <div>
              <div className="label-caps mb-1">Suggested response</div>
              <p className="rounded-lg border border-border bg-panel-raised p-2.5 text-[12.5px] leading-relaxed text-foreground">
                {AI_SUGGESTION.response}
              </p>
              <ToolButton
                tone="gold"
                className="mt-1.5 w-full"
                onClick={() => insertResponse(AI_SUGGESTION.response)}
              >
                Use This Response
              </ToolButton>
            </div>

            <div>
              <div className="label-caps mb-1">Alternative angles</div>
              <ul className="space-y-1.5">
                {AI_SUGGESTION.alternatives
                  .slice(0, expanded ? undefined : 2)
                  .map((a) => (
                    <li
                      key={a.id}
                      className="rounded-lg border border-border bg-panel-raised p-2.5"
                    >
                      <div className="label-caps text-gold">{a.angle}</div>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                        {a.text}
                      </p>
                      <button
                        type="button"
                        onClick={() => insertResponse(a.text)}
                        className="mt-1.5 font-instrument text-[9px] uppercase tracking-[0.07em] text-gold hover:underline"
                      >
                        Use this response
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={() =>
            live
              ? setExpanded((v) => !v)
              : openComingSoon(
                  "AI Suggestion Library",
                  "The full objection library opens once a live call is in progress. Start dialing to see suggestions.",
                )
          }
          className="font-instrument text-[9px] uppercase tracking-[0.07em] text-gold hover:underline"
        >
          {expanded ? "Show fewer suggestions" : "View More Suggestions"}
        </button>
        <button
          type="button"
          aria-pressed={audio}
          aria-label="Toggle copilot audio cues"
          onClick={() => setAudio((a) => !a)}
          className={cn(
            "grid size-7 place-items-center rounded-lg border transition-colors",
            audio
              ? "border-gold/45 bg-gold/10 text-gold"
              : "border-border bg-panel-raised text-muted-foreground",
          )}
        >
          {audio ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
        </button>
      </footer>
    </Panel>
  );
}
