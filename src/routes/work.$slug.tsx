import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { getProject, PROJECTS } from "@/lib/site-content";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const project = getProject(params.slug);
    if (!project) throw notFound();
    return { slug: project.slug };
  },
  head: ({ loaderData }) => {
    const p = loaderData ? getProject(loaderData.slug) : undefined;
    if (!p) return { meta: [{ title: "Case study not found — Artemis" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: `${p.name} — Artemis Case Study` },
        { name: "description", content: p.summary },
        { property: "og:title", content: `${p.name} — Artemis Case Study` },
        { property: "og:description", content: p.summary },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteLayout>
      <PageHero eyebrow="404" title="Case study not found" lead="That project doesn't exist.">
        <Link to="/work" className="font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          All work →
        </Link>
      </PageHero>
    </SiteLayout>
  ),
  component: CaseStudy,
});

function CaseStudy() {
  const { slug } = Route.useLoaderData();
  const p = getProject(slug)!;
  const more = PROJECTS.filter((x) => x.slug !== slug).slice(0, 3);

  return (
    <SiteLayout>
      <PageHero eyebrow={`${p.client} · ${p.industry}`} title={p.name} lead={p.summary} />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="grid gap-5 sm:grid-cols-3">
          {p.results.map((r) => (
            <div key={r} className="rounded-xl p-6 site-card">
              <p className="text-[14px] leading-relaxed text-foreground/90">{r}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-14 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-10">
            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">The challenge</h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">{p.challenge}</p>
            </div>
            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Our approach</h2>
              <ul className="mt-4 space-y-3">
                {p.approach.map((a) => (
                  <li key={a} className="rounded-lg p-4 text-[14px] text-muted-foreground site-card">
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="space-y-8">
            <div className="rounded-xl p-6 site-card">
              <h2 className="font-instrument text-[10px] uppercase tracking-[0.2em] text-cyan-brand">Technology stack</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.stack.map((t) => (
                  <span key={t} className="rounded-md border border-site-line px-3 py-1.5 font-instrument text-[11px] text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl p-6 site-card glow-brand">
              <h2 className="font-display text-lg">Want results like these?</h2>
              <Link
                to="/contact"
                className="mt-4 inline-block font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline"
              >
                Start a conversation →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-20">
          <h2 className="font-display text-xl font-medium uppercase tracking-tight">More work</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {more.map((m) => (
              <Link
                key={m.slug}
                to="/work/$slug"
                params={{ slug: m.slug }}
                className="rounded-lg p-4 text-[13.5px] site-card hover:-translate-y-1 hover:border-violet-brand/45"
              >
                {m.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
