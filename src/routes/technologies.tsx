import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { Reveal } from "@/components/site/reveal";
import { TECH_CATEGORIES } from "@/lib/site-content";

export const Route = createFileRoute("/technologies")({
  head: () => ({
    meta: [
      { title: "Technologies We Build With — Artemis" },
      {
        name: "description",
        content: "React, TypeScript, Node, Python, Postgres, AWS, Vercel, Docker, OpenAI, GoHighLevel, Supabase and more.",
      },
      { property: "og:title", content: "Technologies — Artemis" },
      { property: "og:description", content: "The stack behind every Artemis build." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TechnologiesPage,
});

function TechnologiesPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Our Stack"
        title="Tools chosen for outcomes, not FASHION"
        gradientWord="FASHION"
        lead="Every technology here is in production on a project we support today."
      />
      <section className="mx-auto max-w-[1400px] space-y-16 px-5 py-20 lg:px-10">
        {TECH_CATEGORIES.map((cat, ci) => (
          <Reveal key={cat.name} delay={ci * 50}>
            <h2 className="font-display text-xl font-medium uppercase tracking-tight">
              <span className="text-gradient-brand">{cat.name}</span>
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cat.items.map((item) => (
                <Link
                  key={cat.name + item.name}
                  to="/work/$slug"
                  params={{ slug: item.projectSlug }}
                  className="group rounded-xl p-5 outline-none site-card hover:-translate-y-1 hover:border-violet-brand/45 focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md border border-violet-brand/30 bg-violet-brand/5 font-instrument text-[11px] text-cyan-brand">
                      {item.name.slice(0, 2).toUpperCase()}
                    </span>
                    <h3 className="min-w-0 truncate font-medium">{item.name}</h3>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{item.note}</p>
                  <span className="mt-3 inline-block font-instrument text-[10px] uppercase tracking-[0.16em] text-cyan-brand opacity-0 transition-opacity group-hover:opacity-100">
                    Related project →
                  </span>
                </Link>
              ))}
            </div>
          </Reveal>
        ))}
      </section>
    </SiteLayout>
  );
}
