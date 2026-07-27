import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/api-config")({
  head: () => ({
    meta: [
      { title: "API Configuration · Artemis Design Portal" },
      {
        name: "description",
        content:
          "REST API keys, OpenAPI documentation, and MCP tool catalog for the Artemis Design Portal.",
      },
      { property: "og:title", content: "API Configuration · Artemis Design Portal" },
      {
        property: "og:description",
        content: "REST API keys, OpenAPI docs, and MCP tool catalog.",
      },
    ],
  }),
  component: () => (
    <PlaceholderPage
      title="API Configuration"
      eyebrow="System · API"
      description="Artemis is architected API-first. Every operator action in the console is also a documented REST endpoint and a future MCP tool, so AI agents and third-party systems can drive the platform without touching the UI."
      milestones={[
        "API key issuance, rotation, and per-key rate limits",
        "OpenAPI 3.1 specification served at /api/v1/openapi.json",
        "MCP tool catalog: CreateDesignRequest, ClaimProject, UploadRendering, GenerateProposal, NotifyHomeowner, UpdateProjectStatus, GenerateMorningReport, SummarizeProject",
        "Signed request verification for JobTread, GoHighLevel, and ElevenLabs bridges",
      ]}
    />
  ),
});
