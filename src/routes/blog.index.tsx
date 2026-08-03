import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { POSTS } from "@/lib/site-content";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog — Engineering Notes | Artemis" },
      { name: "description", content: "Field notes on AI in production, API-first architecture, DevOps, and product engineering." },
      { property: "og:title", content: "Artemis Blog" },
      { property: "og:description", content: "Engineering notes from the Artemis team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero eyebrow="Blog" title="Notes from the BUILD" gradientWord="BUILD" lead="What we learn shipping systems that have to stay up." />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="grid gap-5 lg:grid-cols-2">
          {POSTS.map((p) => (
            <Link
              key={p.slug}
              to="/blog/$slug"
              params={{ slug: p.slug }}
              className="group rounded-xl p-7 outline-none site-card hover:-translate-y-1.5 hover:border-violet-brand/45 focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
            >
              <p className="font-instrument text-[10px] uppercase tracking-[0.18em] text-cyan-brand">
                {p.category} · {p.readingTime}
              </p>
              <h2 className="mt-3 font-display text-xl font-medium">{p.title}</h2>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">{p.excerpt}</p>
              <p className="mt-4 font-instrument text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {p.author} · {new Date(p.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </SiteLayout>
  ),
});
