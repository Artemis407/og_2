import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { Reveal } from "@/components/site/reveal";
import { SERVICES } from "@/lib/site-content";

export const Route = createFileRoute("/services/")({
  head: () => ({
    meta: [
      { title: "Services — Software, Cloud, Security & AI | Artemis" },
      {
        name: "description",
        content:
          "Custom software development, cloud and DevOps engineering, web and mobile apps, cybersecurity, and AI engineering from Artemis.",
      },
      { property: "og:title", content: "Services — Artemis" },
      { property: "og:description", content: "Five engineering practices, one delivery standard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicesIndex,
});

function ServicesIndex() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="What We Do"
        title="Solutions built with precision, engineered for IMPACT"
        gradientWord="IMPACT"
        lead="Five practices that ship together. Every engagement starts with architecture and ends with a system your team can operate."
      />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => (
            <Reveal key={s.slug} delay={i * 70}>
              <Link
                to="/services/$slug"
                params={{ slug: s.slug }}
                className="group flex h-full flex-col rounded-xl p-7 outline-none site-card hover:-translate-y-1.5 hover:border-violet-brand/45 focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
              >
                <span className="grid size-12 place-items-center rounded-lg border border-violet-brand/30 bg-violet-brand/5 text-cyan-brand">
                  <s.icon className="size-5" strokeWidth={1.4} />
                </span>
                <h2 className="mt-6 font-display text-lg font-medium">{s.title}</h2>
                <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-muted-foreground">{s.short}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 font-instrument text-[10px] uppercase tracking-[0.18em] text-cyan-brand">
                  View service
                  <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
