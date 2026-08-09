import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { AdminShell } from "@/components/admin/admin-shell";
import { resolveAdminModule } from "@/components/admin/modules";
import { operationsService } from "@/services/operations/mock-operations";

/**
 * Every Artemis admin module below `/admin/` resolves through this splat
 * route against the registry in `components/admin/modules.tsx`, so adding a
 * module never requires a new route file.
 */
export const Route = createFileRoute("/admin/$")({
  head: () => ({
    meta: [
      { title: "Artemis Admin Console" },
      {
        name: "description",
        content:
          "Artemis Admin Console modules: conversations, SMS, email, calling, CRM, marketing, automation, reporting and system settings.",
      },
      { property: "og:title", content: "Artemis Admin Console" },
      {
        property: "og:description",
        content:
          "Operate the full Artemis stack: unified inbox, AI agents, CRM records, provider configuration and reporting.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminModuleRoute,
});

function AdminModuleRoute() {
  const { _splat } = Route.useParams();
  const module = resolveAdminModule(_splat ?? "");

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
    <AdminShell title={module.title} subtitle={module.subtitle} system={system}>
      {module.content}
    </AdminShell>
  );
}
