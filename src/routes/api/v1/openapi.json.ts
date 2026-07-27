import { createFileRoute } from "@tanstack/react-router";

// OpenAPI 3.1 — hand-generated to avoid pulling in zod-to-openapi.
// Every endpoint here maps to a service function in
// src/server/services/artemis.server.ts and is also callable via the
// TanStack server-function RPC layer used by the frontend.

function build(baseUrl: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Artemis Design Portal API",
      version: "1.0.0",
      description:
        "REST API for the Artemis swimming-pool design workflow. All actions are also exposed via TanStack server functions for the web console, and are structured so an MCP server can wrap each as a tool without additional business logic.",
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        Project: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            number: { type: "string" },
            title: { type: "string" },
            status: {
              type: "string",
              enum: [
                "draft", "waiting_for_designer", "in_progress", "design_complete",
                "proposal_sent", "accepted", "rejected", "closed", "archived", "info_requested",
              ],
            },
            readiness_score: { type: "integer" },
            claimed_by: { type: "string", format: "uuid", nullable: true },
            created_at: { type: "string", format: "date-time" },
          },
        },
        ProjectEvent: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            project_id: { type: "string", format: "uuid", nullable: true },
            type: { type: "string" },
            actor_label: { type: "string" },
            payload: { type: "object", additionalProperties: true },
            created_at: { type: "string", format: "date-time" },
          },
        },
        DesignRequestInput: {
          type: "object",
          required: ["customerName", "customerEmail", "readinessScore"],
          properties: {
            customerName: { type: "string", maxLength: 100 },
            customerEmail: { type: "string", format: "email" },
            address: { type: "string" },
            projectType: { type: "string" },
            complexity: { type: "string" },
            budgetRange: { type: "string" },
            desiredDate: { type: "string" },
            description: { type: "string" },
            fileNames: { type: "array", items: { type: "string" } },
            readinessScore: { type: "integer", minimum: 0, maximum: 100 },
          },
        },
        Error: {
          type: "object",
          properties: {
            error: {
              type: "object",
              properties: { code: { type: "string" }, message: { type: "string" } },
            },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      "/api/v1/auth/me": { get: { summary: "Current user", responses: { "200": { description: "OK" } } } },
      "/api/v1/homeowners": {
        get: { summary: "List homeowners", responses: { "200": { description: "OK" } } },
        post: { summary: "Create homeowner", responses: { "201": { description: "Created" } } },
      },
      "/api/v1/homeowners/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: { summary: "Get homeowner", responses: { "200": { description: "OK" } } },
        patch: { summary: "Update homeowner", responses: { "200": { description: "OK" } } },
      },
      "/api/v1/design-requests": {
        post: {
          summary: "Create + submit a design request",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DesignRequestInput" },
              },
            },
          },
          responses: {
            "201": {
              description: "Created",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      project_id: { type: "string" },
                      request_id: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/v1/design-requests/{id}/request-info": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Request more information from homeowner" },
      },
      "/api/v1/projects": {
        get: {
          summary: "List projects",
          responses: {
            "200": {
              description: "OK",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/Project" } },
                },
              },
            },
          },
        },
      },
      "/api/v1/projects/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: { summary: "Get project + timeline" },
        patch: { summary: "Update project" },
      },
      "/api/v1/projects/{id}/status": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Change project status" },
      },
      "/api/v1/projects/{id}/archive": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Archive project" },
      },
      "/api/v1/projects/{id}/assign-designer": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Assign designer (admin)" },
      },
      "/api/v1/projects/{id}/assign-sales": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Assign salesperson (admin)" },
      },
      "/api/v1/projects/{id}/events": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          summary: "Project event timeline (immutable)",
          responses: {
            "200": {
              description: "OK",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/ProjectEvent" } },
                },
              },
            },
          },
        },
      },
      "/api/v1/queue": { get: { summary: "Available designer queue" } },
      "/api/v1/queue/{id}/claim": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Claim project (one-active rule)" },
      },
      "/api/v1/queue/{id}/release": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Release claim" },
      },
      "/api/v1/queue/{id}/complete": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Complete design" },
      },
      "/api/v1/queue/{id}/return": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Return to queue" },
      },
      "/api/v1/proposals": { post: { summary: "Save proposal" } },
      "/api/v1/proposals/{id}/send": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Send proposal to homeowner" },
      },
      "/api/v1/proposals/{id}/accept": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Accept proposal" },
      },
      "/api/v1/proposals/{id}/reject": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        post: { summary: "Reject proposal" },
      },
      "/api/v1/webhooks": {
        get: { summary: "List webhook endpoints" },
        post: { summary: "Register webhook endpoint" },
      },
      "/api/v1/webhooks/deliveries": { get: { summary: "Webhook delivery log" } },
    },
  };
}

export const Route = createFileRoute("/api/v1/openapi/json")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const base = new URL(request.url).origin;
        return Response.json(build(base));
      },
    },
  },
});
