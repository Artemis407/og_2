import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Administrator reporting for the Artemis Design Portal — turnaround, workload, sales pipeline, and upcoming due dates.",
      },
      { property: "og:title", content: "Reports · Artemis Design Portal" },
      {
        property: "og:description",
        content: "Administrator reporting for turnaround, workload, and pipeline.",
      },
    ],
  }),
  component: () => (
    <PlaceholderPage
      title="Reports"
      eyebrow="Operations · Reporting"
      description="Administrator reporting surface. Aggregates the same events emitted by the service layer, so every chart maps back to a documented REST endpoint and webhook event."
      milestones={[
        "Projects waiting, in progress, and completed roll-ups",
        "Average turnaround time and designer workload histograms",
        "Sales pipeline funnel and upcoming due dates",
        "Morning report generator (future MCP tool)",
      ]}
    />
  ),
});
