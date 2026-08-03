import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";

const ENDPOINTS = [
  { m: "POST", p: "/api/v1/design-requests", d: "Create a design request with intake data and attachments." },
  { m: "GET", p: "/api/v1/projects", d: "List projects with status, assignment, and readiness score." },
  { m: "POST", p: "/api/v1/queue/{id}/claim", d: "Claim a queued project. Enforces one active project per designer." },
  { m: "POST", p: "/api/v1/proposals/{id}/send", d: "Send a proposal and emit the Proposal.Sent webhook." },
  { m: "GET", p: "/api/v1/permits/dashboard", d: "Permit bucket counts plus the ranked action queue." },
  { m: "GET", p: "/api/v1/projects/{id}/events", d: "Immutable event timeline for a project." },
];

export const Route = createFileRoute("/api-reference")({
  head: () => ({
    meta: [
      { title: "API Reference — Artemis" },
      { name: "description", content: "Versioned REST API reference for Artemis platforms, with OpenAPI 3.1 specification." },
      { property: "og:title", content: "Artemis API Reference" },
      { property: "og:description", content: "Every business action available over HTTP." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="API Reference" title="Every action available over HTTP" lead="Artemis platforms are API-first: the console, partner integrations, and AI agents all call the same versioned surface." />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="overflow-hidden rounded-xl site-card">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-site-line font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Method</th>
                <th className="px-5 py-3">Endpoint</th>
                <th className="px-5 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--site-line)]">
              {ENDPOINTS.map((e) => (
                <tr key={e.p}>
                  <td className="px-5 py-3 font-instrument text-cyan-brand">{e.m}</td>
                  <td className="px-5 py-3 font-instrument">{e.p}</td>
                  <td className="px-5 py-3 text-muted-foreground">{e.d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <a href="/api/v1/openapi.json" className="mt-8 inline-block font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          Download OpenAPI 3.1 spec →
        </a>
      </section>
    </SiteLayout>
  ),
});
