import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Construction } from "lucide-react";

import { CommandProvider } from "@/lib/command/store";
import { CommandSidebar, CommandTopBar } from "@/components/command/command-shell";
import { ArtemisPremiumCalendar } from "@/components/admin/calendar/premium-calendar";
import { ManagementTasks } from "@/components/tasks/management-tasks";
import { TaskProvider } from "@/lib/tasks/store";
import { CommandCenterAssistant } from "@/components/admin/command-center-assistant";
import { AiAgentDialingDemo } from "@/components/admin/ai-agent-dialing-demo";
import { EmailWorkspace } from "@/components/admin/email-workspace";
import {
  ActivityPanel,
  AgentsPanel,
  AlertsPanel,
  ClonePanel,
  CommandStatusBar,
  CurrentFocusPanel,
  MetricStrip,
  PipelinePanel,
  PropertyIntelligencePanel,
  QuickActionsPanel,
  RecommendationsPanel,
  SchedulePanel,
} from "@/components/command/widgets";
import { NAV_SECTIONS, SECONDARY_NAV } from "@/lib/command/data";
import { getCommandCenterAccess } from "@/lib/auth/auth.functions";
import { getCurrentArtemisAdmin } from "@/lib/vicidial/admin.functions";

export const Route = createFileRoute("/command-center")({
  beforeLoad: async () => {
    const [access, admin] = await Promise.all([getCommandCenterAccess(), getCurrentArtemisAdmin()]);
    if (!access.authorized && !admin.authenticated) throw redirect({ to: "/admin-login" });
    return { access };
  },
  head: () => ({
    meta: [
      { title: "Command Center · Artemis Admin" },
      {
        name: "description",
        content:
          "Artemis Command Center — the administrator control surface for AI agents, pipeline, revenue, schedule and property intelligence.",
      },
      { property: "og:title", content: "Artemis Command Center" },
      {
        property: "og:description",
        content:
          "Live AI operations dashboard: agent status, pipeline value, recommendations and daily focus.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommandCenterPage,
});

const SECTION_LABEL: Record<string, string> = Object.fromEntries(
  [...NAV_SECTIONS, ...SECONDARY_NAV].map((s) => [s.id, s.label]),
);

function ComingSoon({ id, onBack }: { id: string; onBack: () => void }) {
  return (
    <div className="grid flex-1 place-items-center px-8 py-16">
      <div className="cc-panel max-w-md p-8 text-center">
        <span className="mx-auto grid size-11 place-items-center rounded-[12px] bg-cc-violet/14 text-cc-violet">
          <Construction className="size-5" />
        </span>
        <h2 className="mt-4 text-[20px] font-semibold text-cc-text">
          {SECTION_LABEL[id] ?? "Module"} is coming soon
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-cc-muted">
          This administrator module is scheduled for the next Artemis release. All live data feeding it
          is already flowing through the Command Center.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 rounded-[10px] border border-cc-violet/35 bg-cc-violet/12 px-4 py-2.5 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/20"
        >
          <ArrowLeft className="size-4" /> Back to Command Center
        </button>
      </div>
    </div>
  );
}

function CommandCenterPage() {
  const [active, setActive] = useState<string>("command-center");
  useEffect(() => {
    const select = (event: Event) => {
      const target = (event as CustomEvent<string>).detail;
      if (target === "email") setActive("email");
    };
    window.addEventListener("artemis:command-center-select", select);
    return () => window.removeEventListener("artemis:command-center-select", select);
  }, []);

  return (
    <CommandProvider>
      <div className="cc-root flex h-screen overflow-hidden bg-cc-bg text-cc-text">
        <CommandSidebar active={active} onSelect={setActive} />

        <div className="cc-command-surface flex min-w-0 flex-1 flex-col">
          <CommandTopBar onSelect={setActive} />

          {active === "command-center" ? (
            <main className="cc-command-content flex-1 overflow-y-auto px-4 py-5 md:px-6">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <CurrentFocusPanel />
                <RecommendationsPanel />
              </div>

              <div className="mt-4">
                <CommandCenterAssistant />
              </div>

              <div className="mt-4">
                <MetricStrip />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-4">
                  <AgentsPanel />
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <PipelinePanel />
                    <ActivityPanel />
                  </div>
                  <PropertyIntelligencePanel />
                </div>

                <div className="space-y-4">
                  <SchedulePanel />
                  <AlertsPanel />
                  <ClonePanel />
                  <QuickActionsPanel onSelect={setActive} />
                </div>
              </div>

              <AiAgentDialingDemo />

              <div className="mt-5 flex justify-center">
                <Link
                  to="/cockpit"
                  className="text-[12px] text-cc-muted transition-colors hover:text-cc-text"
                >
                  Back to Cockpit
                </Link>
              </div>
            </main>
          ) : active === "calendar" ? (
            <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-6">
              <ArtemisPremiumCalendar surface="admin" />
            </main>
          ) : active === "tasks" ? (
            <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-6">
              <TaskProvider>
                <ManagementTasks />
              </TaskProvider>
            </main>
          ) : active === "email" ? (
            <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-6">
              <EmailWorkspace surface="admin" />
            </main>
          ) : (
            <ComingSoon id={active} onBack={() => setActive("command-center")} />
          )}

          <CommandStatusBar onSelect={setActive} />
        </div>
      </div>
    </CommandProvider>
  );
}
