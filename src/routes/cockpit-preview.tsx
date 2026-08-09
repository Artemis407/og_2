import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { DialerProvider } from "@/lib/dialer/store";
import { CockpitShell } from "@/components/dialer/cockpit-shell";
import { VicidialSessionValueProvider } from "@/lib/vicidial/session-context";
import { PREVIEW_COCKPIT_BOOTSTRAP } from "@/lib/vicidial/preview-fixtures";
import { getCockpitPreviewEnabled } from "@/lib/dialer/preview-flag.functions";
import { ArtemisAudioDeviceProvider } from "@/lib/media/audio-device-manager";

/**
 * ISOLATED VISUAL-REVIEW ROUTE.
 *
 * Renders the same cockpit components as `/cockpit` with local demo fixtures.
 * It performs zero VICIdial reads and zero VICIdial writes: no live-agent row,
 * agent log, conference reservation, manager originate, dial log, hopper
 * change, originate, transfer, pause, or disposition ever leaves this route.
 * Availability is gated server-side by ARTEMIS_COCKPIT_PREVIEW_ENABLED.
 */
export const Route = createFileRoute("/cockpit-preview")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Cockpit Preview (Internal) · Artemis" },
      {
        name: "description",
        content:
          "Internal Artemis Agent Cockpit visual preview with simulated demonstration data. No telephony actions are performed.",
      },
      { property: "og:title", content: "Artemis Cockpit Preview" },
      {
        property: "og:description",
        content: "Internal visual review of the Artemis Agent Cockpit using simulated data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CockpitPreviewRoute,
});

function CockpitPreviewRoute() {
  const fetchFlag = useServerFn(getCockpitPreviewEnabled);
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["artemis", "cockpit-preview-enabled"],
    queryFn: () => fetchFlag(),
    staleTime: 0,
    retry: false,
  });

  const enabled = data?.enabled === true;

  useEffect(() => {
    if (!isLoading && !enabled) navigate({ to: "/", replace: true });
  }, [enabled, isLoading, navigate]);

  if (!enabled) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-gold/70" />
          {isLoading ? "Checking preview availability…" : "Preview mode is disabled."}
        </div>
      </div>
    );
  }

  return (
    <VicidialSessionValueProvider bootstrap={PREVIEW_COCKPIT_BOOTSTRAP}>
      <ArtemisAudioDeviceProvider><DialerProvider preview><CockpitShell /></DialerProvider></ArtemisAudioDeviceProvider>
    </VicidialSessionValueProvider>
  );
}
