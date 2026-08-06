import { createFileRoute } from "@tanstack/react-router";

import type { VicidialHealth } from "@/server/vicidial/connector.server";

const STATUS_CODES: Record<VicidialHealth["status"], number> = {
  healthy: 200,
  degraded: 200,
  not_configured: 503,
  unhealthy: 503,
};

export const Route = createFileRoute("/api/vicidial/health")({
  server: {
    handlers: {
      GET: async () => {
        // Imported inside the handler so the server-only connector (and the
        // MariaDB driver) never enters a client bundle.
        const { checkVicidialHealth } = await import("@/server/vicidial/connector.server");
        const health = await checkVicidialHealth();
        return Response.json(health, {
          status: STATUS_CODES[health.status],
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
