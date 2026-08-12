import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { VicidialSessionProvider, useVicidialSession } from "@/lib/vicidial/session-context";
import { DialerProvider } from "@/lib/dialer/store";
import { ArtemisAiProvider } from "@/lib/artemis-ai/context";
import { ArtemisAudioDeviceProvider } from "@/lib/media/audio-device-manager";
import { SideNav } from "@/components/dialer/side-nav";
import { EmailWorkspace } from "@/components/admin/email-workspace";
import { getCurrentArtemisUser } from "@/lib/auth/auth.functions";

export const Route = createFileRoute("/email")({
  beforeLoad: async () => {
    const identity = await getCurrentArtemisUser();
    if (!identity.authenticated || !identity.user?.permissions.includes("shared_services.manage"))
      throw redirect({ to: "/" });
    return { identity };
  },
  validateSearch: (search: Record<string, unknown>) => ({
    leadId: typeof search.leadId === "string" ? search.leadId.slice(0, 100) : "",
  }),
  head: () => ({ meta: [{ title: "Email · Artemis" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <VicidialSessionProvider>
      <EmailGate />
    </VicidialSessionProvider>
  ),
});

function EmailGate() {
  const { bootstrap, isLoading } = useVicidialSession();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { identity } = Route.useRouteContext();
  const ready = identity.authenticated || (bootstrap.mode === "vicidial" &&
    bootstrap.operational.authenticated &&
    bootstrap.operational.liveSessionActive);
  useEffect(() => {
    if (!isLoading && !ready) void navigate({ to: "/", replace: true });
  }, [isLoading, ready, navigate]);
  if (isLoading || !ready)
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="mr-2 size-4 animate-spin" /> Verifying agent session…
      </div>
    );
  return (
    <ArtemisAudioDeviceProvider>
      <ArtemisAiProvider>
        <DialerProvider>
          <div className="cc-root cc-theme flex h-screen overflow-hidden bg-background">
            <SideNav />
            <main className="min-w-0 flex-1 overflow-y-auto p-5">
              <button
                type="button"
                onClick={() => void navigate({ to: "/cockpit" })}
                className="mb-4 flex items-center gap-2 text-[12px] text-cc-muted hover:text-cc-text"
              >
                <ArrowLeft className="size-3.5" /> Back to cockpit
              </button>
              <EmailWorkspace
                surface="agent"
                entityIds={search.leadId ? { leadId: search.leadId } : undefined}
              />
            </main>
          </div>
        </DialerProvider>
      </ArtemisAiProvider>
    </ArtemisAudioDeviceProvider>
  );
}
