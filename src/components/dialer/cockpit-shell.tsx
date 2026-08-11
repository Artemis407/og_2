import { SideNav } from "@/components/dialer/side-nav";
import { CockpitHeader } from "@/components/dialer/cockpit-header";
import { ContactPanel } from "@/components/dialer/contact-panel";
import { CenterWorkspace } from "@/components/dialer/center-tabs";
import { RightRail } from "@/components/dialer/right-rail";
import { AiCopilotPanel } from "@/components/dialer/ai-copilot";
import { TranscriptPanel } from "@/components/dialer/transcript-panel";
import { TimelinePanel } from "@/components/dialer/timeline-panel";
import { StatusBar } from "@/components/dialer/status-bar";
import { ComingSoonDialog } from "@/components/dialer/primitives";
import { VicidialSessionStrip } from "@/components/dialer/vicidial-session-strip";
import { VicidialWebphone } from "@/components/dialer/vicidial-webphone";
import { useDialer } from "@/lib/dialer/store";
import { AgentOperationBar } from "@/components/dialer/agent-operation-bar";

/**
 * The single Agent Cockpit UI implementation.
 *
 * Both the production `/cockpit` route and the isolated `/cockpit-preview`
 * route render this shell — only the surrounding state providers differ, so any
 * layout change appears in both automatically.
 */
export function CockpitShell({ commandCenterAccess = false }: { commandCenterAccess?: boolean }) {
  const { comingSoon, closeComingSoon } = useDialer();

  return (
    <div className="cc-root cc-theme flex h-screen w-full overflow-hidden bg-background">
      <SideNav commandCenterAccess={commandCenterAccess} />

      <div className="flex min-w-0 flex-1 flex-col">
        <CockpitHeader />

        <main className="ambient-gold flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden bg-background p-3.5">
          <h1 className="sr-only">Artemis Power Dialer cockpit</h1>

          <div className="shrink-0 rounded-xl border border-border bg-panel/70 px-4 py-2.5">
            <VicidialSessionStrip />
          </div>

          <VicidialWebphone />

          <AgentOperationBar />

          <div className="relative flex min-h-0 flex-[1.75] gap-3.5">
            <ContactPanel />
            <CenterWorkspace />
            <RightRail />
          </div>

          <div className="relative flex min-h-[228px] flex-1 gap-3.5">
            <TranscriptPanel />
            <AiCopilotPanel />
            <TimelinePanel />
          </div>
        </main>

        <StatusBar />
      </div>

      <ComingSoonDialog
        open={!!comingSoon}
        title={comingSoon?.title ?? ""}
        body={comingSoon?.body ?? ""}
        onClose={closeComingSoon}
      />
    </div>
  );
}
