import { useQuery } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { CommandCenterView } from "./command-center-view";
import { operationsService } from "@/services/operations/mock-operations";

/** Isolated presentation dataset. Never represented as production telemetry. */
export function AiAgentDialingDemo() {
  const snapshot = useQuery({ queryKey: ["operations", "ai-agent-demonstration"], queryFn: () => operationsService.getSnapshot(), staleTime: Infinity });
  return (
    <section className="mt-6" aria-labelledby="ai-agent-demo-title">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="cc-label text-cc-violet">Presentation mode</p>
          <h2 id="ai-agent-demo-title" className="mt-1 flex items-center gap-2 text-[17px] font-semibold text-cc-text"><Sparkles className="size-4 text-cc-cyan" /> AI Agent Dialing Demonstration</h2>
          <p className="mt-1 text-[12px] text-cc-muted">A deterministic 50-agent simulation demonstrating concurrent dialing, conversations, qualification, wrap-up, and appointment setting.</p>
        </div>
        <span className="rounded-full border border-cc-amber/30 bg-cc-amber/10 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-cc-amber">Simulated demo · not live telemetry</span>
      </div>
      {snapshot.data ? <CommandCenterView snapshot={snapshot.data} /> : <div className="cc-panel flex items-center gap-2 p-6 text-[12px] text-cc-muted"><Loader2 className="size-4 animate-spin" /> Preparing demonstration…</div>}
    </section>
  );
}
