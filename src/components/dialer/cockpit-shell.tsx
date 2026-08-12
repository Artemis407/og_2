import { useState } from "react";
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
import { VicidialWebphone } from "@/components/dialer/vicidial-webphone";
import { useDialer } from "@/lib/dialer/store";
import { AgentOperationBar } from "@/components/dialer/agent-operation-bar";
import { ArtemisPremiumCalendar } from "@/components/admin/calendar/premium-calendar";
import { ManagementTasks } from "@/components/tasks/management-tasks";
import { TaskProvider } from "@/lib/tasks/store";

/**
 * The single Agent Cockpit UI implementation.
 *
 * Both the production `/cockpit` route and the isolated `/cockpit-preview`
 * route render this shell — only the surrounding state providers differ, so any
 * layout change appears in both automatically.
 */
export function CockpitShell({ commandCenterAccess = false }: { commandCenterAccess?: boolean }) {
  const { comingSoon, closeComingSoon } = useDialer();
  const [workspace, setWorkspace] = useState("power-dialer");

  return (
    <div className="cc-root cc-theme flex h-screen w-full overflow-hidden bg-background">
      <SideNav commandCenterAccess={commandCenterAccess} activeWorkspace={workspace} onWorkspaceSelect={setWorkspace} />

      <div className="flex min-w-0 flex-1 flex-col">
        <CockpitHeader />

        {workspace === "calendar" ? (
          <main className="ambient-gold min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-background p-3.5" aria-label="Cockpit Calendar workspace">
            <ArtemisPremiumCalendar surface="admin" />
          </main>
        ) : workspace === "tasks" ? (
          <main className="ambient-gold min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-background p-3.5" aria-label="Cockpit Task Management workspace">
            <TaskProvider><ManagementTasks /></TaskProvider>
          </main>
        ) : (
        <main className="ambient-gold flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden bg-background p-3.5">
          <h1 className="sr-only">Artemis Power Dialer cockpit</h1>

          <VicidialWebphone />

          <AgentOperationBar />

          <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overflow-x-hidden [overflow-anchor:none]">
          <div className="relative flex h-[500px] min-h-[500px] max-h-[500px] shrink-0 gap-3.5">
            <ContactPanel />
            <CenterWorkspace />
            <RightRail onOpenCalendar={() => setWorkspace("calendar")} />
          </div>

          <div className="relative flex min-h-[228px] flex-1 gap-3.5">
            <TranscriptPanel />
            <AiCopilotPanel />
            <TimelinePanel />
          </div>
          </div>
        </main>
        )}

        <StatusBar onOpenCalendar={() => setWorkspace("calendar")} />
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
