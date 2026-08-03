import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { ContactForm } from "@/components/site/contact-form";
import { getService, SERVICES } from "@/lib/site-content";

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const service = getService(params.slug);
    if (!service) throw notFound();
    return { slug: service.slug };
  },
  head: ({ loaderData }) => {
    const service = loaderData ? getService(loaderData.slug) : undefined;
    if (!service) {
      return { meta: [{ title: "Service not found — Artemis" }, { name: "robots", content: "noindex" }] };
    }
    return {
      meta: [
        { title: `${service.title} — Artemis` },
        { name: "description", content: service.short },
        { property: "og:title", content: `${service.title} — Artemis` },
        { property: "og:description", content: service.short },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteLayout>
      <PageHero eyebrow="404" title="Service not found" lead="That service doesn't exist. Browse everything we offer.">
        <Link to="/services" className="font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline">
          All services →
        </Link>
      </PageHero>
    </SiteLayout>
  ),
  component: ServiceDetail,
});

function ServiceDetail() {
  const { slug } = Route.useLoaderData();
  const service = getService(slug)!;
  const Icon = service.icon;
  const others = SERVICES.filter((s) => s.slug !== slug).slice(0, 3);

  return (
    <SiteLayout>
      <PageHero eyebrow="Service" title={service.title} lead={service.overview}>
        <span className="grid size-12 place-items-center rounded-lg border border-violet-brand/30 bg-violet-brand/5 text-cyan-brand">
          <Icon className="size-5" strokeWidth={1.4} />
        </span>
      </PageHero>

      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-[1.15fr_1fr]">
          <div className="space-y-14">
            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Capabilities</h2>
              <ul className="mt-5 space-y-3">
                {service.capabilities.map((c) => (
                  <li key={c} className="flex items-start gap-3 text-[14px] text-muted-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-cyan-brand" /> {c}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Technologies</h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {service.technologies.map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-site-line px-3 py-1.5 font-instrument text-[11px] text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Process</h2>
              <ol className="mt-5 space-y-4">
                {service.process.map((p, i) => (
                  <li key={p.step} className="flex gap-4 rounded-lg p-4 site-card">
                    <span className="font-instrument text-[11px] text-violet-brand">0{i + 1}</span>
                    <div>
                      <h3 className="font-medium">{p.step}</h3>
                      <p className="mt-1 text-[13.5px] text-muted-foreground">{p.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl p-6 site-card">
              <p className="font-instrument text-[10px] uppercase tracking-[0.2em] text-cyan-brand">Example project</p>
              <h3 className="mt-3 font-display text-lg">{service.example.name}</h3>
              <p className="mt-2 text-[14px] text-muted-foreground">{service.example.result}</p>
              <Link
                to="/work/$slug"
                params={{ slug: service.example.projectSlug }}
                className="mt-4 inline-block font-instrument text-[11px] uppercase tracking-[0.18em] text-cyan-brand hover:underline"
              >
                Read the case study →
              </Link>
            </div>

            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Timeline</h2>
              <p className="mt-3 text-[14px] text-muted-foreground">{service.timeline}</p>
            </div>

            <div>
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Other services</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {others.map((o) => (
                  <Link
                    key={o.slug}
                    to="/services/$slug"
                    params={{ slug: o.slug }}
                    className="rounded-lg p-4 text-[13.5px] site-card hover:-translate-y-1 hover:border-violet-brand/45"
                  >
                    {o.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-xl p-7 site-card glow-brand">
              <h2 className="font-display text-xl font-medium uppercase tracking-tight">Start a project</h2>
              <p className="mt-2 text-[13.5px] text-muted-foreground">
                Tell us what you're building. We reply within one business day.
              </p>
              <div className="mt-6">
                <ContactForm compact defaultService={service.title} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
