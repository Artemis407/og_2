import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { DialerProvider } from "@/lib/dialer/store";
import { CockpitShell } from "@/components/dialer/cockpit-shell";
import { VicidialSessionProvider, useVicidialSession } from "@/lib/vicidial/session-context";
import { ArtemisAiProvider } from "@/lib/artemis-ai/context";
import { ArtemisAudioDeviceProvider } from "@/lib/media/audio-device-manager";
import { getCurrentArtemisUser, prepareArtemisCockpit } from "@/lib/auth/auth.functions";

export const Route = createFileRoute("/cockpit")({
  beforeLoad: async () => {
    const identity = await getCurrentArtemisUser();
    if (!identity.authenticated || !identity.user?.permissions.includes("cockpit.access"))
      throw redirect({ to: "/login" });
    await prepareArtemisCockpit();
    return { identity };
  },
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
  component: CockpitRoute,
});

function CockpitRoute() {
  const { identity } = Route.useRouteContext();
  return (
    <VicidialSessionProvider>
      <AuthenticatedCockpitGate personAuthenticated={identity.authenticated}>
        <ArtemisAudioDeviceProvider>
          <ArtemisAiProvider>
            <DialerProvider>
              <Cockpit
                commandCenterAccess={Boolean(
                  identity.user?.permissions.includes("command_center.access"),
                )}
              />
            </DialerProvider>
          </ArtemisAiProvider>
        </ArtemisAudioDeviceProvider>
      </AuthenticatedCockpitGate>
    </VicidialSessionProvider>
  );
}

/**
 * Only a real, authenticated VICIdial/Artemis session may render the cockpit.
 * Anyone else is returned to the login screen — no prototype fallback.
 */
function AuthenticatedCockpitGate({
  children,
  personAuthenticated,
}: {
  children: React.ReactNode;
  personAuthenticated: boolean;
}) {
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
  const accessReady = personAuthenticated || sessionReady;

  useEffect(() => {
    if (!isLoading && !accessReady) {
      navigate({ to: "/login", replace: true });
    }
  }, [accessReady, isLoading, navigate]);

  if (isLoading || !accessReady) {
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

function Cockpit({ commandCenterAccess }: { commandCenterAccess: boolean }) {
  return <CockpitShell commandCenterAccess={commandCenterAccess} />;
}
