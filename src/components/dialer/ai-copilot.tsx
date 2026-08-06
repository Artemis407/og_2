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
          <div className="flex flex-col items-start gap-3">
            <span className="relative grid size-9 place-items-center rounded-full border border-gold/25 bg-gold/[0.07] text-gold">
              <span className="absolute inset-0 animate-halo rounded-full bg-gold/20" />
              <Sparkles className="relative size-4" />
            </span>
            <p className="text-[13px] leading-[1.65] text-muted-foreground">
              AI Copilot is listening. Suggestions will appear when a customer question or objection
              is detected.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-gold/25 bg-gold/[0.06] p-3.5 shadow-raised">
              <div className="flex items-center justify-between gap-2">
                <span className="label-caps text-gold">{AI_SUGGESTION.label}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5">
                  <span className="size-1 rounded-full bg-gold animate-live-dot" />
                  <span className="font-numeric text-[10px] text-gold">
                    {AI_SUGGESTION.confidence}%
                  </span>
                </span>
              </div>
              <p className="mt-2 border-l-2 border-gold/40 pl-2.5 text-[13px] leading-relaxed italic text-foreground">
                {AI_SUGGESTION.trigger}
              </p>
            </div>

            <div>
              <div className="label-caps mb-2">Suggested response</div>
              <p className="rounded-xl border border-border panel-raised-surface p-3.5 text-[13px] leading-[1.7] text-foreground shadow-raised">
                {AI_SUGGESTION.response}
              </p>
              <ToolButton
                tone="gold"
                className="mt-2.5 w-full"
                onClick={() => insertResponse(AI_SUGGESTION.response)}
              >
                Use This Response
              </ToolButton>
            </div>

            <div>
              <div className="label-caps mb-2">Alternative angles</div>
              <ul className="space-y-2">
                {AI_SUGGESTION.alternatives
                  .slice(0, expanded ? undefined : 2)
                  .map((a) => (
                    <li
                      key={a.id}
                      className="hover-lift rounded-xl border border-border panel-raised-surface p-3.5 hover:border-gold/25"
                    >
                      <div className="label-caps text-gold">{a.angle}</div>
                      <p className="mt-1.5 text-[12.5px] leading-[1.65] text-muted-foreground">
                        {a.text}
                      </p>
                      <button
                        type="button"
                        onClick={() => insertResponse(a.text)}
                        className="mt-2 font-instrument text-[9.5px] uppercase tracking-[0.07em] text-gold hover:underline"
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

      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-4 py-2.5">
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
            "press grid size-8 place-items-center rounded-lg border active:scale-95",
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
