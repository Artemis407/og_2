import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AdminShell } from "@/components/admin/admin-shell";
import { CommandCenterView } from "@/components/admin/command-center-view";
import { operationsService } from "@/services/operations/mock-operations";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Real-Time Operations Center · Artemis Admin" },
      {
        name: "description",
        content:
          "Artemis Admin Command Center — live status for 50 AI calling agents, call outcomes, revenue and system health in one operations surface.",
      },
      { property: "og:title", content: "Artemis Real-Time Operations Center" },
      {
        property: "og:description",
        content:
          "Monitor 50 AI voice agents live: talking, listening, wrap-up and escalation states with call outcomes and revenue.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminCommandCenter,
});

function AdminCommandCenter() {
  const { data } = useQuery({
    queryKey: ["operations", "snapshot"],
    queryFn: () => operationsService.getSnapshot(),
    staleTime: 60_000,
  });

  const system = data?.system ?? {
    status: "Connecting…",
    credits: { used: 0, total: 3000 },
    integrations: { connected: 0, available: 0 },
    lastSync: "—",
    version: "2.1.0",
  };

  return (
    <AdminShell
      title="Real-Time Operations Center"
      subtitle="Live AI calling floor · 50 agents · updated every second"
      system={system}
    >
      {data ? (
        <CommandCenterView snapshot={data} />
      ) : (
        <p className="py-16 text-center text-[12.5px] text-cc-muted">Loading operations data…</p>
      )}
    </AdminShell>
  );
}
