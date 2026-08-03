import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { ContactForm } from "@/components/site/contact-form";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support — Artemis" },
      { name: "description", content: "Support channels, response targets, and escalation for Artemis clients. Call 407-450-0248." },
      { property: "og:title", content: "Artemis Support" },
      { property: "og:description", content: "SLA-backed support with a real engineer on the other end." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="Support" title="A real engineer, not a TICKET QUEUE" gradientWord="TICKET QUEUE" lead="Production incidents reach an engineer who knows your system. Everything else is answered the same business day." />
      <section className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 lg:grid-cols-[1fr_1.1fr] lg:px-10">
        <div className="space-y-4">
          {[
            { t: "Production incident", d: "Call 407-450-0248 — 24/7 for clients on a support agreement. 15-minute response target." },
            { t: "Bug or defect", d: "Email support@artemisdev.com. Triaged same business day." },
            { t: "Change request", d: "Goes into the next delivery increment with an estimate inside 48 hours." },
          ].map((c) => (
            <div key={c.t} className="rounded-xl p-6 site-card">
              <h2 className="font-display text-lg font-medium">{c.t}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{c.d}</p>
            </div>
          ))}
          <a href="tel:+14074500248" className="inline-block rounded-md border border-violet-brand/50 px-5 py-3 font-instrument text-[11px] uppercase tracking-[0.16em] glow-brand">
            Call 407-450-0248
          </a>
        </div>
        <div className="rounded-xl p-7 site-card">
          <h2 className="font-display text-xl font-medium uppercase tracking-tight">Open a request</h2>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>
      </section>
    </SiteLayout>
  ),
});
