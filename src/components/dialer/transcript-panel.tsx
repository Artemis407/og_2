import { useEffect, useMemo, useRef } from "react";
import { Captions, CircleOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useDialer } from "@/lib/dialer/store";
import { useArtemisAi } from "@/lib/artemis-ai/context";
import { CollapsiblePanel } from "./primitives";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { useVicidialSession } from "@/lib/vicidial/session-context";

export function TranscriptPanel() {
  const { bootstrap } = useVicidialSession();
  const {
    transcript: previewTranscript,
    autoScroll,
    setAutoScroll,
    callStatus,
    previewMode,
  } = useDialer();
  const ai = useArtemisAi();
  const endRef = useRef<HTMLDivElement>(null);
  const enabled = ai.session?.policy.transcription ?? false;
  const repName =
    bootstrap.session?.user.fullName?.trim() ||
    (bootstrap.session?.user.user ? `Agent ${bootstrap.session.user.user}` : "Agent");
  const lines = useMemo(
    () =>
      previewMode
        ? previewTranscript.map((line) => ({
            id: line.id,
            speaker: line.speaker.toUpperCase(),
            text: line.text,
            at: line.at,
            final: true,
          }))
        : ai.utterances.map((line) => ({
            id: line.utteranceId,
            speaker: line.speaker,
            text: line.text,
            at: new Date(line.startedAt).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            }),
            final: line.final,
          })),
    [previewMode, previewTranscript, ai.utterances],
  );

  useEffect(() => {
    if (autoScroll) endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [lines, autoScroll]);
  const status = !enabled
    ? "Off"
    : ai.streamState === "degraded"
      ? "Reconnecting"
      : ai.health?.mediaGatewayEnabled
        ? "Listening"
        : "Awaiting media gateway";

  return (
    <CollapsiblePanel
      storageKey="transcript"
      className="w-[360px] shrink-0"
      title="Live Transcript"
      icon={<Captions className="size-3.5" />}
      right={
        <span className="flex items-center gap-2.5">
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[10px]",
              enabled ? "text-live" : "text-muted-foreground",
            )}
          >
            {ai.streamState === "connecting" ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <span
                className={cn("size-1.5 rounded-full", enabled ? "bg-live" : "bg-muted-foreground")}
              />
            )}{" "}
            {status}
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            Transcription{" "}
            <Switch
              checked={enabled}
              onCheckedChange={(value) =>
                void ai.toggleFeature("transcription", value).catch((e) => toast.error(e.message))
              }
              aria-label="Toggle transcription processing"
            />
          </label>
        </span>
      }
    >
      <div
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4"
        onWheel={() => setAutoScroll(false)}
      >
        {!enabled && !previewMode ? (
          <Empty
            icon={<CircleOff className="size-4" />}
            text="Transcription is off. No new call audio is sent for speech processing."
          />
        ) : lines.length === 0 ? (
          <Empty
            text={
              callStatus === "idle"
                ? "Transcript will begin when an eligible call connects."
                : "Waiting for the first finalized utterance…"
            }
          />
        ) : (
          lines.map((line) => {
            const agent = line.speaker === "AGENT";
            return (
              <div
                key={line.id}
                className={cn(
                  "animate-fade-up rounded-r-md border-l-2 py-1.5 pl-3 pr-1",
                  agent
                    ? "border-l-gold/40"
                    : line.speaker === "CUSTOMER"
                      ? "border-l-[#6f91b8]/50"
                      : "border-l-muted",
                )}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      agent ? "text-gold/85" : "text-[#8fa9c6]",
                    )}
                  >
                    {line.speaker === "UNKNOWN"
                      ? "Speaker"
                      : line.speaker === "AGENT"
                        ? repName
                        : "Customer"}
                  </span>
                  <span className="font-numeric text-[10px] text-muted-foreground/70">
                    {line.at}
                  </span>
                  {!line.final ? (
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                      live
                    </span>
                  ) : null}
                </div>
                <p
                  className={cn(
                    "text-[13px] leading-[1.65] text-foreground/85",
                    !line.final && "opacity-65",
                  )}
                >
                  {line.text}
                </p>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <footer className="flex items-center justify-between border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
        <span>Final utterances are retained; transient partials are not archived.</span>
        <button type="button" className="text-gold" onClick={() => setAutoScroll(true)}>
          Follow live
        </button>
      </footer>
    </CollapsiblePanel>
  );
}
function Empty({ text, icon }: { text: string; icon?: React.ReactNode }) {
  return (
    <div className="flex max-w-md items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
      {icon}
      {text}
    </div>
  );
}
