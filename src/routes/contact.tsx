import { createFileRoute } from "@tanstack/react-router";
import { Phone, Mail, MapPin } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { ContactForm } from "@/components/site/contact-form";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Artemis — Start a Project" },
      { name: "description", content: "Talk to Artemis about custom software, cloud, or AI engineering. Call 407-450-0248 or send project details." },
      { property: "og:title", content: "Contact Artemis" },
      { property: "og:description", content: "Orlando, Florida. Replies within one business day." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero
        eyebrow="Contact"
        title="Let's turn your idea into REALITY."
        gradientWord="REALITY."
        lead="Tell us what you're building and we'll come back with an architecture-first point of view — not a generic proposal."
      />
      <section className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 lg:grid-cols-[1.2fr_1fr] lg:px-10">
        <div className="rounded-xl p-7 site-card">
          <ContactForm />
        </div>
        <div className="space-y-4">
          <a href="tel:+14074500248" className="flex items-center gap-3 rounded-xl p-6 site-card hover:border-violet-brand/45">
            <Phone className="size-5 shrink-0 text-violet-brand" />
            <span>
              <span className="block font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Call</span>
              407-450-0248
            </span>
          </a>
          <a href="mailto:hello@artemisdev.com" className="flex items-center gap-3 rounded-xl p-6 site-card hover:border-violet-brand/45">
            <Mail className="size-5 shrink-0 text-violet-brand" />
            <span>
              <span className="block font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Email</span>
              hello@artemisdev.com
            </span>
          </a>
          <div className="flex items-center gap-3 rounded-xl p-6 site-card">
            <MapPin className="size-5 shrink-0 text-violet-brand" />
            <span>
              <span className="block font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Studio</span>
              Orlando, Florida
            </span>
          </div>
        </div>
      </section>
    </SiteLayout>
  ),
});
