import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/webhooks")({
  head: () => ({
    meta: [
      { title: "Webhooks · Artemis Design Portal" },
      {
        name: "description",
        content:
          "Configure outbound webhook subscriptions for Artemis events: design requests, claims, completions, proposals, and closures.",
      },
      { property: "og:title", content: "Webhooks · Artemis Design Portal" },
      {
        property: "og:description",
        content:
          "Outbound webhook subscriptions for every major Artemis event.",
      },
    ],
  }),
  component: () => (
    <PlaceholderPage
      title="Webhooks"
      eyebrow="System · Events"
      description="Every major action in Artemis emits a signed outbound webhook. Subscribe your MCP server, GoHighLevel workflow, JobTread pipeline, or ElevenLabs voice agent to the events you care about."
      milestones={[
        "Subscription endpoints with HMAC-signed deliveries and retry policy",
        "Event catalog: design_request.created, project.claimed, information.requested, design.completed, proposal.sent, project.closed",
        "Per-endpoint delivery log with replay tooling",
        "Sandbox mode for testing without notifying end customers",
      ]}
    />
  ),
});
