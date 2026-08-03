import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — Artemis Platform" },
      { name: "description", content: "Getting started, architecture conventions, and integration guides for platforms built by Artemis." },
      { property: "og:title", content: "Artemis Documentation" },
      { property: "og:description", content: "Guides for working with Artemis-built platforms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="Documentation" title="Everything you need to INTEGRATE" gradientWord="INTEGRATE" lead="Conventions we apply to every platform we deliver, so your team can extend it without archaeology." />
      <section className="mx-auto grid max-w-[1400px] gap-5 px-5 py-20 sm:grid-cols-2 lg:grid-cols-3 lg:px-10">
        {[
          { t: "Getting started", d: "Environment setup, secrets handling, and running a project locally in under ten minutes." },
          { t: "Architecture", d: "Service layer, thin HTTP adapters, and where business rules are allowed to live." },
          { t: "Authentication", d: "SSO, session handling, roles, and least-privilege data access patterns." },
          { t: "Webhooks", d: "Signed, idempotent delivery with replay protection and retry semantics." },
          { t: "Events", d: "Immutable project timelines and how to consume them for reporting or AI summaries." },
          { t: "Deployment", d: "Preview environments, migrations, and one-command rollback." },
        ].map((c) => (
          <div key={c.t} className="rounded-xl p-6 site-card">
            <h2 className="font-display text-lg font-medium">{c.t}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{c.d}</p>
          </div>
        ))}
      </section>
      <div className="mx-auto max-w-[1400px] px-5 pb-24 lg:px-10">
        <Link to="/api-reference" className="font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          API reference →
        </Link>
      </div>
    </SiteLayout>
  ),
});
