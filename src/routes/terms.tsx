import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";

const SECTIONS = [
  { h: "Agreement", b: "By accessing this website or the Artemis portal you agree to these terms. Contracted work is additionally governed by the signed statement of work, which prevails on conflict." },
  { h: "Use of the service", b: "You agree not to attempt unauthorized access, disrupt availability, reverse engineer protected components, or use the service unlawfully." },
  { h: "Accounts", b: "You are responsible for safeguarding credentials and for activity under your account. Notify us immediately of suspected compromise." },
  { h: "Intellectual property", b: "Site content and the Artemis name are our property. Deliverables transfer to the client per the terms of the applicable statement of work." },
  { h: "Warranties and liability", b: "The website is provided as is. To the fullest extent permitted by law, our aggregate liability arising from website use is limited to fees paid in the prior twelve months." },
  { h: "Termination", b: "We may suspend access for breach of these terms. Contractual termination rights are set out in the statement of work." },
  { h: "Governing law", b: "These terms are governed by the laws of the State of Florida, United States." },
  { h: "Contact", b: "legal@artemisdev.com · 407-450-0248 · Orlando, Florida." },
];

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Artemis" },
      { name: "description", content: "Terms governing use of the Artemis website and client portal." },
      { property: "og:title", content: "Terms of Service — Artemis" },
      { property: "og:description", content: "Website and portal usage terms." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="Legal" title="Terms of Service" lead="Last updated February 2026." />
      <section className="mx-auto max-w-3xl space-y-8 px-5 py-20 lg:px-10">
        {SECTIONS.map((s) => (
          <div key={s.h}>
            <h2 className="font-display text-lg font-medium">{s.h}</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{s.b}</p>
          </div>
        ))}
      </section>
    </SiteLayout>
  ),
});
