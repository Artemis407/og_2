import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/designers")({
  head: () => ({
    meta: [
      { title: "Designer Roster · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Manage the Artemis designer roster, active claims, workload, and availability across the swimming pool design pipeline.",
      },
      { property: "og:title", content: "Designer Roster · Artemis Design Portal" },
      {
        property: "og:description",
        content:
          "Manage the Artemis designer roster, active claims, workload, and availability.",
      },
    ],
  }),
  component: () => (
    <PlaceholderPage
      title="Designer Roster"
      eyebrow="Operations · Designers"
      description="The designer workspace and roster surface. Once the service layer is wired, this page hosts claim history, active project locks, version uploads, and administrator overrides."
      milestones={[
        "Wire designer identity through BuddyBoss SSO adapter",
        "Expose /api/v1/designers and /api/v1/claims with matching webhooks",
        "Enforce single-active-claim rule in the service layer",
        "Ship designer workspace: timeline, messaging thread, version history",
      ]}
    />
  ),
});
