import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { Reveal } from "@/components/site/reveal";
import { PROJECTS, PROJECT_CATEGORIES } from "@/lib/site-content";

export const Route = createFileRoute("/work/")({
  head: () => ({
    meta: [
      { title: "Work & Case Studies — Artemis" },
      {
        name: "description",
        content: "Portfolio of Artemis projects: custom software, AI automation, cloud systems, mobile apps, CRM and API work.",
      },
      { property: "og:title", content: "Work & Case Studies — Artemis" },
      { property: "og:description", content: "Selected Artemis engineering work and measured results." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkIndex,
});

function WorkIndex() {
  const [filter, setFilter] = useState<string>("All");
  const items = filter === "All" ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Our Work"
        title="Systems that shipped and kept RUNNING"
        gradientWord="RUNNING"
        lead="Websites, AI automation, custom platforms, mobile apps, cloud systems, CRM integrations, and public APIs."
      />
      <section className="mx-auto max-w-[1400px] px-5 py-16 lg:px-10">
        <div className="flex flex-wrap gap-2">
          {PROJECT_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              aria-pressed={filter === c}
              className={`rounded-md border px-3.5 py-2 font-instrument text-[10.5px] uppercase tracking-[0.16em] transition-colors ${
                filter === c
                  ? "border-violet-brand/60 bg-violet-brand/10 text-foreground"
                  : "border-site-line text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {items.map((p, i) => (
            <Reveal key={p.slug} delay={i * 60}>
              <Link
                to="/work/$slug"
                params={{ slug: p.slug }}
                className="group flex h-full flex-col overflow-hidden rounded-xl outline-none site-card hover:-translate-y-1.5 hover:border-violet-brand/45 focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
              >
                <div
                  className="relative h-52 w-full grid-backdrop"
                  style={{ background: "linear-gradient(140deg, hsl(232 90% 20% / 0.7), hsl(262 90% 22% / 0.5))" }}
                >
                  <div className="absolute inset-0 scanlines opacity-50" />
                  <span className="absolute bottom-4 left-5 font-display text-xl font-semibold uppercase tracking-tight">
                    {p.client}
                  </span>
                  {p.featured ? (
                    <span className="absolute right-4 top-4 rounded-full border border-cyan-brand/40 px-2.5 py-1 font-instrument text-[9px] uppercase tracking-[0.18em] text-cyan-brand">
                      Featured
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    {p.industry} · {p.category}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-medium">{p.name}</h2>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted-foreground">{p.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.stack.map((t) => (
                      <span key={t} className="rounded border border-site-line px-2 py-1 font-instrument text-[10px] text-muted-foreground">
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-[13px] text-cyan-brand">{p.results[0]}</p>
                  <span className="mt-5 font-instrument text-[10px] uppercase tracking-[0.18em] text-foreground">
                    Case Study →
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
