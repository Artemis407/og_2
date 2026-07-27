import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/sales")({
  head: () => ({
    meta: [
      { title: "Sales Pipeline · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Review completed designs, generate proposals, and track proposal status across the Artemis sales pipeline.",
      },
      { property: "og:title", content: "Sales Pipeline · Artemis Design Portal" },
      {
        property: "og:description",
        content: "Review designs, generate and send proposals, and track pipeline status.",
      },
    ],
  }),
  component: () => (
    <PlaceholderPage
      title="Sales Pipeline"
      eyebrow="Operations · Sales"
      description="The sales operator surface for reviewing completed designs and moving customers from proposal to close. Backed by the same service layer that powers the future GoHighLevel and JobTread integrations."
      milestones={[
        "Notify Sales when a designer marks a project complete",
        "Proposal generator with template blocks and version tracking",
        "Outbound webhooks: proposal.sent, proposal.viewed, project.closed",
        "Bi-directional sync surface for GoHighLevel and JobTread",
      ]}
    />
  ),
});
