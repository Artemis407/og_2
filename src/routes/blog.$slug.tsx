import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { getPost } from "@/lib/site-content";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return { slug: post.slug };
  },
  head: ({ loaderData }) => {
    const p = loaderData ? getPost(loaderData.slug) : undefined;
    if (!p) return { meta: [{ title: "Article not found — Artemis" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: `${p.title} — Artemis Blog` },
        { name: "description", content: p.excerpt },
        { property: "og:title", content: p.title },
        { property: "og:description", content: p.excerpt },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteLayout>
      <PageHero eyebrow="404" title="Article not found">
        <Link to="/blog" className="font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          All articles →
        </Link>
      </PageHero>
    </SiteLayout>
  ),
  component: Article,
});

function Article() {
  const { slug } = Route.useLoaderData();
  const p = getPost(slug)!;
  return (
    <SiteLayout>
      <PageHero eyebrow={`${p.category} · ${p.readingTime}`} title={p.title} lead={p.excerpt} />
      <article className="mx-auto max-w-3xl px-5 py-20 lg:px-10">
        <p className="font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          {p.author} · {new Date(p.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
        </p>
        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-muted-foreground">
          {p.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <Link to="/blog" className="mt-12 inline-block font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          ← Back to blog
        </Link>
      </article>
    </SiteLayout>
  );
}
