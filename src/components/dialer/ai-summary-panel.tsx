import { useState } from "react";
import { BrainCircuit, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { ArtemisAiSummary } from "@/lib/artemis-ai/types";
import { useArtemisAi } from "@/lib/artemis-ai/context";
import { useDialer } from "@/lib/dialer/store";
import { CollapsiblePanel, MetaRow, ToolButton } from "./primitives";
import { Switch } from "@/components/ui/switch";

export function AiSummaryPanel() {
  const ai = useArtemisAi();
  const { callStatus, hasLead } = useDialer();
  const [summary, setSummary] = useState<ArtemisAiSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const enabled = ai.session?.policy.aiSummary ?? false;
  const generate = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/ai/summary", { method: "POST" });
      const body = (await response.json()) as { summary?: ArtemisAiSummary; error?: string };
      if (!response.ok || !body.summary) throw new Error(body.error || "Summary unavailable");
      setSummary(body.summary);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Summary unavailable");
    } finally {
      setLoading(false);
    }
  };
  return (
    <CollapsiblePanel
      storageKey="summary"
      className="w-[300px] shrink-0"
      title="AI Summary"
      icon={<BrainCircuit className="size-3.5" />}
      right={
        <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          Enabled{" "}
          <Switch
            checked={enabled}
            onCheckedChange={(v) =>
              void ai.toggleFeature("aiSummary", v).catch((e) => toast.error(e.message))
            }
          />
        </label>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {summary ? (
          <dl className="space-y-1">
            <MetaRow label="Reason" value={summary.reasonForCall ?? "Not stated"} />
            <MetaRow label="Budget" value={summary.budget ?? "Not stated"} />
            <MetaRow label="Timeline" value={summary.timeline ?? "Not stated"} />
            <MetaRow label="Next step" value={summary.nextStep ?? "Not stated"} />
            <List title="Needs" values={summary.needs} />
            <List title="Objections" values={summary.objections} />
            <List title="Unresolved" values={summary.unresolvedQuestions} />
          </dl>
        ) : (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            Structured summaries are grounded only in finalized transcript and active lead context.
            Missing facts remain empty.
          </p>
        )}
      </div>
      <footer className="space-y-2 border-t border-border p-3">
        <div className="grid grid-cols-2 gap-2">
          <Policy label="Recording" feature="recording" />
          <Policy label="Replay Coach" feature="replayCoach" />
        </div>
        <ToolButton
          tone="gold"
          className="w-full"
          disabled={
            !enabled ||
            !hasLead ||
            callStatus === "connected" ||
            loading ||
            !ai.health?.openaiConfigured
          }
          onClick={() => void generate()}
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : null} Generate grounded summary
        </ToolButton>
      </footer>
    </CollapsiblePanel>
  );
}
function Policy({ label, feature }: { label: string; feature: "recording" | "replayCoach" }) {
  const ai = useArtemisAi();
  const checked = ai.session?.policy[feature] ?? false;
  return (
    <label className="flex items-center justify-between rounded-lg border border-border px-2 py-1.5 text-[10px] text-muted-foreground">
      {label}
      <Switch
        checked={checked}
        onCheckedChange={(v) =>
          void ai.toggleFeature(feature, v).catch((e) => toast.error(e.message))
        }
      />
    </label>
  );
}
function List({ title, values }: { title: string; values: string[] }) {
  return (
    <div className="py-1">
      <span className="label-caps">{title}</span>
      {values.length ? (
        <ul className="mt-1 space-y-0.5">
          {values.map((value) => (
            <li key={value} className="text-[12px] text-foreground">
              · {value}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11px] text-muted-foreground">None observed</p>
      )}
    </div>
  );
}
