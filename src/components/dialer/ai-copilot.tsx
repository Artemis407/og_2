import {
  Brain,
  MessageSquareText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { useArtemisAi } from "@/lib/artemis-ai/context";
import { useDialer } from "@/lib/dialer/store";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { CollapsiblePanel } from "./primitives";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function AiCopilotPanel() {
  const ai = useArtemisAi();
  const { bootstrap } = useVicidialSession();
  const { lead, hasLead, isLive } = useDialer();
  const policy = ai.session?.policy;
  const latest = ai.coaching.at(-1);
  const guidance = latest?.guidance;
  const waiting = bootstrap.runtime.callState === "ready";
  return (
    <CollapsiblePanel
      storageKey="copilot"
      className="min-w-0 flex-1"
      title="Artemis Copilot · Live Script"
      icon={<Sparkles className="size-3.5" />}
      right={
        <span
          className={cn(
            "label-caps",
            ai.health?.mode === "ready" ? "text-live" : "text-muted-foreground",
          )}
        >
          {ai.orbState === "LISTENING"
            ? "listening"
            : ai.orbState === "THINKING"
              ? "thinking"
              : ai.health?.mode ?? "checking"}
        </span>
      }
    >
      <details className="group border-b border-border">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2 text-[10.5px] text-muted-foreground">
          Intelligence settings <Settings2 className="size-3.5" />
        </summary>
        <div className="grid grid-cols-2 gap-px bg-border">
          <Feature
            label="Whisper coach"
            checked={policy?.whisperCoaching ?? false}
            onChange={(v) => ai.toggleFeature("whisperCoaching", v)}
          />
          <Feature
            label="Objection DNA"
            checked={policy?.objectionDna ?? false}
            onChange={(v) => ai.toggleFeature("objectionDna", v)}
          />
          <Feature
            label="Momentum"
            checked={policy?.momentumMeter ?? false}
            onChange={(v) => ai.toggleFeature("momentumMeter", v)}
          />
          <Feature
            label="Recording"
            checked={policy?.recording ?? false}
            onChange={(v) => ai.toggleFeature("recording", v)}
          />
        </div>
      </details>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {!ai.health?.openaiConfigured ? (
          <Notice icon={<ShieldCheck className="size-4" />} title="Safe degraded mode">
            OpenAI is not configured for this service. Calling and lead workflow remain unaffected.
          </Notice>
        ) : null}
        {!isLive && ai.summary ? (
          <section className="cc-ai-surface p-3.5">
            <div className="label-caps text-cc-violet">Post-call summary</div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-foreground">
              {ai.summary.reasonForCall || ai.summary.nextStep || "Call analysis is complete."}
            </p>
            <div className="mt-3 flex gap-2 text-[10px] font-medium uppercase tracking-wider text-gold">
              <button type="button">View summary</button>
              <span className="text-border">·</span>
              <button type="button" disabled={!ai.session?.recordingId}>
                {ai.session?.recordingId ? "Replay Coach" : "Replay unavailable"}
              </button>
            </div>
          </section>
        ) : hasLead ? (
          <section className="rounded-xl border border-border bg-panel-raised p-3">
            <div className="label-caps text-cc-violet">Current context</div>
            <p className="mt-1 text-[12.5px] text-foreground">{lead.name}</p>
            <p className="text-[11px] text-muted-foreground">
              {lead.address || "No property address"} · Lead {lead.id}
            </p>
          </section>
        ) : (
          <Notice icon={<Brain className="size-4" />} title="Context ready">
            Artemis will inherit the next lead selected by VICIdial automatically.
          </Notice>
        )}
        {isLive && guidance ? (
          <div className="grid gap-3 lg:grid-cols-2">
            <GuidanceCard label="Current script step" value={guidance.currentScriptStep || guidance.currentStage.replaceAll("_", " ")} accent prominent className="lg:col-span-2" />
            <GuidanceCard label="Current stage" value={guidance.currentStage.replaceAll("_", " ")} />
            <GuidanceCard label="Current objective" value={guidance.currentObjective} />
            <GuidanceCard label="Next question" value={guidance.nextQuestion ?? "Listen for the next useful opening."} prominent />
            <GuidanceCard
              label={ai.objection ? `Rebuttal · ${String(ai.objection.category ?? "Objection").replaceAll("_", " ")}` : "Suggested response"}
              value={guidance.suggestedResponse ?? (ai.objection ? "No approved rebuttal was retrieved. Do not improvise policy or product claims." : "No active rebuttal. Keep listening.")}
              prominent={Boolean(ai.objection)}
            />
            <GuidanceCard
              label="Appointment prompt"
              value={guidance.appointmentPrompt ?? (guidance.appointmentReady ? "Approved appointment wording is not available. Do not invent commitments." : "Continue discovery before advancing.")}
              prominent={guidance.appointmentReady}
              accent={guidance.appointmentReady}
            />
            <ListCard label="Important context" values={guidance.importantContext ?? []} />
            <ListCard label="Buying signals" values={guidance.buyingSignals} footer={`${guidance.buyingSignalScore}/100 · ${guidance.buyingSignalTrend}`} />
            <ListCard label="Missing discovery" values={guidance.missingDiscovery} />
            <GuidanceCard label="Next best action" value={guidance.nextBestAction} accent={guidance.appointmentReady} />
            <GuidanceCard
              label="Appointment opportunity"
              value={guidance.appointmentReady ? "READY TO SET APPOINTMENT" : "Continue discovery before advancing."}
              accent={guidance.appointmentReady}
            />
          </div>
        ) : latest ? (
          <section className="cc-ai-surface p-3.5">
            <div className="flex items-center gap-2"><MessageSquareText className="size-3.5 text-cc-violet" /><span className="label-caps text-cc-violet">Private coaching</span></div>
            <p className="mt-2 text-[13px] leading-relaxed text-foreground">{latest.text}</p>
          </section>
        ) : waiting ? (
          <Notice icon={<Target className="size-4" />} title="Pre-call coach">
            Stay dialed in. Smile and dial.
          </Notice>
        ) : (
          <Notice
            icon={<Target className="size-4" />}
            title={isLive ? "Listening for a useful moment" : "Pre-call intelligence"}
          >
            {isLive
              ? "Guidance appears only when grounded in conversation evidence."
              : "Lead, property, campaign and prior Artemis timeline context are assembled automatically."}
          </Notice>
        )}
        {ai.objection ? (
          <section className="rounded-xl border border-border bg-panel-raised p-3">
            <div className="label-caps text-cc-violet">Objection DNA</div>
            <p className="mt-1 text-[12px] text-foreground">
              {String(ai.objection.category ?? "Other").replaceAll("_", " ")} ·{" "}
              {String(ai.objection.lifecycle ?? "Detected").toLowerCase()}
            </p>
          </section>
        ) : null}
        {ai.momentum ? (
          <section className="rounded-xl border border-border bg-panel-raised p-3">
            <div className="flex items-center justify-between">
              <span className="label-caps">Momentum</span>
              <span className="font-numeric text-lg text-cc-violet">
                {ai.momentum.score}{" "}
                {ai.momentum.trend === "UP" ? "↑" : ai.momentum.trend === "DOWN" ? "↓" : "→"}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{ai.momentum.evidence}</p>
          </section>
        ) : null}
        {latest?.latency ? (
          <div className="font-numeric text-[9px] text-muted-foreground">
            Transcript {latest.latency.transcriptLatencyMs ?? "—"}ms · Detect {latest.latency.objectionDetectionMs}ms · Retrieve {latest.latency.knowledgeRetrievalMs ?? "—"}ms · Total {latest.latency.totalCoachingLatencyMs}ms
          </div>
        ) : null}
      </div>
    </CollapsiblePanel>
  );
}

function GuidanceCard({ label, value, accent = false, prominent = false, className }: { label: string; value: string; accent?: boolean; prominent?: boolean; className?: string }) {
  return (
    <section className={cn("rounded-xl border p-3.5", prominent ? "border-gold/45 bg-gold/[0.08]" : "border-border bg-panel-raised", className)}>
      <div className={cn("label-caps", accent ? "text-live" : "text-cc-violet")}>{label}</div>
      <p className={cn("mt-2 leading-relaxed text-foreground", prominent ? "text-[15px] font-medium" : "text-[13px]")}>{value}</p>
    </section>
  );
}

function ListCard({ label, values, footer }: { label: string; values: string[]; footer?: string }) {
  return (
    <section className="rounded-xl border border-border bg-panel-raised p-3.5">
      <div className="flex items-center justify-between"><span className="label-caps text-cc-violet">{label}</span>{footer ? <span className="font-numeric text-[11px] text-gold">{footer}</span> : null}</div>
      {values.length ? <ul className="mt-2 space-y-1 text-[12.5px] text-foreground">{values.map((value) => <li key={value}>• {value}</li>)}</ul> : <p className="mt-2 text-[12px] text-muted-foreground">None established yet.</p>}
    </section>
  );
}
function Feature({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => Promise<void>;
}) {
  return (
    <label className="flex items-center justify-between gap-2 bg-panel px-2.5 py-2 text-[10.5px] text-muted-foreground">
      {label}
      <Switch
        checked={checked}
        onCheckedChange={(v) => void onChange(v).catch((e) => toast.error(e.message))}
      />
    </label>
  );
}
function Notice({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-panel-raised p-3">
      <div className="flex items-center gap-2 text-cc-violet">
        {icon}
        <span className="label-caps text-cc-violet">{title}</span>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{children}</p>
    </section>
  );
}
