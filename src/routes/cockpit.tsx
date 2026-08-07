import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { DialerProvider, useDialer } from "@/lib/dialer/store";
import { SideNav } from "@/components/dialer/side-nav";
import { CockpitHeader } from "@/components/dialer/cockpit-header";
import { ContactPanel } from "@/components/dialer/contact-panel";
import { CenterWorkspace } from "@/components/dialer/center-tabs";
import { RightRail } from "@/components/dialer/right-rail";
import { AiCopilotPanel } from "@/components/dialer/ai-copilot";
import { TranscriptPanel } from "@/components/dialer/transcript-panel";
import { AiSummaryPanel } from "@/components/dialer/ai-summary-panel";
import { TimelinePanel } from "@/components/dialer/timeline-panel";
import { StatusBar } from "@/components/dialer/status-bar";
import { ComingSoonDialog } from "@/components/dialer/primitives";
import { VicidialSessionProvider, useVicidialSession } from "@/lib/vicidial/session-context";
import { VicidialSessionStrip } from "@/components/dialer/vicidial-session-strip";

export const Route = createFileRoute("/cockpit")({
  head: () => ({
    meta: [
      { title: "Power Dialer Cockpit · Artemis" },
      {
        name: "description",
        content:
          "Artemis AI sales cockpit — live call controls, property intelligence, AI copilot, transcript, and appointment booking in one screen.",
      },
      { property: "og:title", content: "Artemis Power Dialer Cockpit" },
      {
        property: "og:description",
        content:
          "Premium AI-assisted outbound calling cockpit with live transcript, objection handling, and instant appointment booking.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <VicidialSessionProvider>
      <AuthenticatedCockpitGate>
        <DialerProvider>
          <Cockpit />
        </DialerProvider>
      </AuthenticatedCockpitGate>
    </VicidialSessionProvider>
  ),
});

/**
 * Only a real, authenticated VICIdial/Artemis session may render the cockpit.
 * Anyone else is returned to the login screen — no prototype fallback.
 */
function AuthenticatedCockpitGate({ children }: { children: React.ReactNode }) {
  const { bootstrap, isLoading } = useVicidialSession();
  const navigate = useNavigate();
  // Production gate: phone stage + authenticated agent + selected permitted
  // campaign + Artemis session + a REAL vicidial_live_agents row.
  const sessionReady =
    bootstrap.mode === "vicidial" &&
    bootstrap.operational.authenticated &&
    bootstrap.operational.liveSessionActive &&
    !!bootstrap.session?.campaign &&
    !!bootstrap.session?.liveAgent;

  useEffect(() => {
    if (!isLoading && !sessionReady) {
      navigate({ to: "/", replace: true });
    }
  }, [sessionReady, isLoading, navigate]);

  if (isLoading || !sessionReady) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-gold/70" />
          {isLoading ? "Verifying agent session…" : "Redirecting to sign-in…"}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function Cockpit() {
  const { comingSoon, closeComingSoon } = useDialer();

  return (
    <div className="cc-root cc-theme flex h-screen w-full overflow-hidden bg-background">
      <SideNav />

      <div className="flex min-w-0 flex-1 flex-col">
        <CockpitHeader />

        <main className="ambient-gold flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden bg-background p-3.5">
          <h1 className="sr-only">Artemis Power Dialer cockpit</h1>

          <div className="shrink-0 rounded-xl border border-border bg-panel/70 px-4 py-2.5">
            <VicidialSessionStrip />
          </div>

          <div className="relative flex min-h-0 flex-[1.75] gap-3.5">
            <ContactPanel />
            <CenterWorkspace />
            <RightRail />
          </div>

          <div className="relative flex min-h-[228px] flex-1 gap-3.5">
            <AiCopilotPanel />
            <TranscriptPanel />
            <AiSummaryPanel />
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
