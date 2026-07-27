// Artemis REST API v1 — endpoint index.
// External callers hit these routes; the frontend uses createServerFn wrappers
// (which wrap the exact same service layer).

import { createFileRoute } from "@tanstack/react-router";

const CATALOG = {
  name: "Artemis Design Portal API",
  version: "v1",
  openapi: "/api/v1/openapi.json",
  endpoints: {
    auth: {
      "GET  /api/v1/auth/me": "Current user + roles",
      "POST /api/v1/auth/logout": "End session",
    },
    homeowners: {
      "GET    /api/v1/homeowners": "List homeowners",
      "POST   /api/v1/homeowners": "Create homeowner",
      "GET    /api/v1/homeowners/:id": "Get homeowner",
      "PATCH  /api/v1/homeowners/:id": "Update homeowner",
    },
    designRequests: {
      "POST /api/v1/design-requests": "Create/submit a design request (public intake)",
      "GET  /api/v1/design-requests/:id": "Get design request",
      "POST /api/v1/design-requests/:id/request-info": "Request additional information",
    },
    projects: {
      "GET   /api/v1/projects": "List projects",
      "GET   /api/v1/projects/:id": "Get project + timeline",
      "PATCH /api/v1/projects/:id": "Update project",
      "POST  /api/v1/projects/:id/archive": "Archive project",
      "POST  /api/v1/projects/:id/status": "Change status",
      "POST  /api/v1/projects/:id/assign-designer": "Admin assign designer",
      "POST  /api/v1/projects/:id/assign-sales": "Admin assign salesperson",
    },
    queue: {
      "GET  /api/v1/queue": "Available projects for designers",
      "POST /api/v1/queue/:id/claim": "Claim a project (one active per designer)",
      "POST /api/v1/queue/:id/release": "Release own claim",
      "POST /api/v1/queue/:id/complete": "Mark design complete",
      "POST /api/v1/queue/:id/return": "Return to queue",
    },
    proposals: {
      "POST /api/v1/proposals": "Save a proposal",
      "POST /api/v1/proposals/:id/send": "Send proposal to homeowner",
      "POST /api/v1/proposals/:id/accept": "Accept proposal",
      "POST /api/v1/proposals/:id/reject": "Reject proposal",
    },
    events: {
      "GET /api/v1/projects/:id/events": "Immutable project event timeline",
    },
    webhooks: {
      "GET    /api/v1/webhooks": "List webhook endpoints",
      "POST   /api/v1/webhooks": "Register endpoint",
      "DELETE /api/v1/webhooks/:id": "Delete endpoint",
      "GET    /api/v1/webhooks/deliveries": "Delivery log",
    },
  },
  events: [
    "DesignRequest.Created",
    "Information.Requested",
    "Project.Created",
    "Project.Claimed",
    "Project.Released",
    "Project.Assigned",
    "Project.StatusChanged",
    "Project.Completed",
    "Project.Archived",
    "Files.Uploaded",
    "Proposal.Sent",
    "Proposal.Accepted",
    "Proposal.Rejected",
  ],
};

export const Route = createFileRoute("/api/v1/")({
  server: {
    handlers: {
      GET: async () => Response.json(CATALOG),
    },
  },
});
