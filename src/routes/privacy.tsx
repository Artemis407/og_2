import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";

const SECTIONS = [
  { h: "Information we collect", b: "Contact details you submit through our forms, account information when you sign in to the Artemis portal, and standard technical data such as IP address, browser type, and pages viewed." },
  { h: "How we use it", b: "To respond to enquiries, deliver and support contracted work, secure our systems, and improve our services. We do not sell personal information." },
  { h: "Legal bases", b: "We process data to perform a contract, to pursue legitimate business interests such as security and service improvement, and with your consent where required." },
  { h: "Sharing", b: "We share data only with processors that host or operate our infrastructure under contract, and where required by law." },
  { h: "Retention", b: "Enquiry data is retained for 24 months. Client project data is retained for the duration of the engagement plus any contractual archive period." },
  { h: "Your rights", b: "You may request access, correction, deletion, or export of your personal data by emailing privacy@artemisdev.com. We respond within 30 days." },
  { h: "Security", b: "Encryption in transit and at rest, least-privilege access controls, audit logging, and continuous dependency scanning." },
  { h: "Contact", b: "Artemis, Orlando, Florida. privacy@artemisdev.com · 407-450-0248." },
];

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Artemis" },
      { name: "description", content: "How Artemis collects, uses, shares, retains, and protects personal information." },
      { property: "og:title", content: "Privacy Policy — Artemis" },
      { property: "og:description", content: "Our commitments on data collection, retention, and your rights." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="Legal" title="Privacy Policy" lead="Last updated February 2026." />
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
