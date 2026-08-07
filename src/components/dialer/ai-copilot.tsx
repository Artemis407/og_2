import { useState } from "react";
import { Sparkles, Volume2, VolumeX } from "lucide-react";

import { AI_SUGGESTION } from "@/lib/dialer/data";
import { useDialer } from "@/lib/dialer/store";
import { CollapsiblePanel, ToolButton } from "./primitives";
import { LiveBadge } from "./timeline-panel";
import { cn } from "@/lib/utils";

export function AiCopilotPanel() {
  const { demoMode, setDemoMode, isLive, insertResponse, openComingSoon, demoDataEnabled } =
    useDialer();
  const [audio, setAudio] = useState(true);
  const [expanded, setExpanded] = useState(false);
  /* Example suggestions exist only in an opted-in development build. */
  const live = demoDataEnabled && demoMode === "live";

  return (
    <CollapsiblePanel
      storageKey="copilot"
      className="w-[318px] shrink-0"
      title="AI Copilot"
      icon={<Sparkles className="size-3.5" />}
      right={
        <span className="flex items-center gap-1.5">
          <LiveBadge active={isLive} />
          {demoDataEnabled ? (
            <button
              type="button"
              onClick={() => setDemoMode(live ? "neutral" : "live")}
              className="text-[10.5px] font-medium text-gold/90 hover:text-gold"
            >
              {live ? "Neutral" : "Live Example"}
            </button>
          ) : null}
        </span>
      }
    >
      <AiCapabilityStrip live={live} />

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {!live ? (
          <div className="flex flex-col items-start gap-3">
            <span className="relative grid size-9 place-items-center rounded-full border border-cc-violet/30 bg-cc-violet/[0.1] text-cc-violet">
              <span className="absolute inset-0 animate-halo rounded-full bg-cc-violet/25" />
              <Sparkles className="relative size-4" />
            </span>
            <p className="text-[13px] leading-[1.65] text-muted-foreground">
              {isLive
                ? "Waiting for the first customer question or objection…"
                : "No active call. AI Copilot suggestions require a live VICIdial call — real-time conversation intelligence is not connected yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="cc-ai-surface p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="label-caps text-cc-violet">{AI_SUGGESTION.label}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cc-violet/35 bg-cc-violet/12 px-2 py-0.5">
                  <span className="size-1 rounded-full bg-cc-violet cc-animate-dot text-cc-violet" />
                  <span className="font-numeric text-[10px] text-cc-violet">
                    {AI_SUGGESTION.confidence}%
                  </span>
                </span>
              </div>
              <p className="mt-2 border-l-2 border-cc-violet/45 pl-2.5 text-[13px] leading-relaxed italic text-foreground">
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
                        className="mt-2 text-[11px] font-medium text-gold hover:underline"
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
          className="text-[11px] font-medium text-gold hover:underline"
        >
          {expanded ? "Show fewer suggestions" : "View more suggestions"}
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
    </CollapsiblePanel>
  );
}

/**
 * Visual-only strip that surfaces the AI capabilities already wired into the
 * cockpit (knowledge base, next best action, objection handling, follow-ups,
 * conversation intelligence) so the AI layer reads as first-class.
 */
const AI_CAPABILITIES = [
  { label: "Assist", title: "AI Assist", tone: "violet" as const },
  { label: "Knowledge", title: "Knowledge Base", tone: "cyan" as const },
  { label: "Next Best", title: "Next Best Action", tone: "green" as const },
  { label: "Objections", title: "Objection Handling", tone: "amber" as const },
  { label: "Responses", title: "Suggested Responses", tone: "violet" as const },
  { label: "Follow-ups", title: "Follow-up Suggestions", tone: "cyan" as const },
  { label: "Intel", title: "Conversation Intelligence", tone: "violet" as const },
];

const CAP_TONE = {
  violet: "border-cc-violet/30 bg-cc-violet/10 text-cc-violet",
  cyan: "border-cc-cyan/30 bg-cc-cyan/10 text-cc-cyan",
  green: "border-cc-green/30 bg-cc-green/10 text-cc-green",
  amber: "border-cc-amber/30 bg-cc-amber/10 text-cc-amber",
} as const;

function AiCapabilityStrip({ live }: { live: boolean }) {
  return (
    <div className="shrink-0 border-b border-border px-3 py-1.5">
      <div className="flex flex-wrap gap-1">
        {AI_CAPABILITIES.map((c) => (
          <span
            key={c.label}
            title={c.title}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.05em] transition-opacity",
              CAP_TONE[c.tone],
              !live && "opacity-55",
            )}
          >
            <span
              className={cn("size-[3px] rounded-full bg-current", live && "cc-animate-dot")}
            />
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}
