import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { CountUp, Reveal } from "@/components/site/reveal";
import { STATS } from "@/lib/site-content";
import workstation from "@/assets/workstation.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Artemis — Developers, Thinkers, Problem Solvers" },
      {
        name: "description",
        content: "Artemis is an Orlando-based engineering team building custom software, cloud platforms, and applied AI.",
      },
      { property: "og:title", content: "About Artemis" },
      { property: "og:description", content: "Ten years, 150+ delivered projects, 50+ experts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Who We Are"
        title="Developers. Thinkers. PROBLEM SOLVERS."
        gradientWord="PROBLEM SOLVERS."
        lead="We are a team of passionate engineers, designers, and strategists who love clean code, innovative solutions, and pushing boundaries. We don't just write code—we build digital experiences that make a difference."
      />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-xl p-6 site-card">
              <dd className="font-display text-3xl font-semibold text-gradient-brand">
                <CountUp value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="mt-1 font-instrument text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {s.label}
              </dt>
            </div>
          ))}
        </dl>

        <div className="mt-16 grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div className="space-y-6 text-[14.5px] leading-relaxed text-muted-foreground">
              <p>
                Artemis started in Orlando with three engineers and one rule: architecture before pixels. A decade later
                that rule still decides how we work — service layers first, interfaces second, and an API surface that
                every client, partner, and future AI agent shares.
              </p>
              <p>
                We work in small senior teams. No handoff from a sales engineer to an offshore build crew, no
                architecture written by someone who will never operate it. The people who design your system are the
                people who deploy it.
              </p>
              <p>
                We measure ourselves on operational outcomes: deploy frequency, P95 latency, incident duration, and how
                confidently your own team can extend what we built after we hand over the keys.
              </p>
            </div>
            <figure className="mt-10 rounded-xl p-6 site-card">
              <blockquote className="text-[14.5px] leading-relaxed text-foreground/90">
                “The best programs are written so that computers can understand them and humans can enjoy reading
                them.”
              </blockquote>
              <figcaption className="mt-3 font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Martin Fowler
              </figcaption>
            </figure>
            <div className="mt-8 flex gap-3">
              <Link
                to="/careers"
                className="rounded-md border border-violet-brand/50 px-5 py-3 font-instrument text-[11px] uppercase tracking-[0.16em] glow-brand"
              >
                Join the team
              </Link>
              <Link
                to="/contact"
                className="rounded-md border border-site-line px-5 py-3 font-instrument text-[11px] uppercase tracking-[0.16em] hover:border-violet-brand/50"
              >
                Work with us
              </Link>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="relative overflow-hidden rounded-xl border border-violet-brand/25">
              <img
                src={workstation}
                alt="Artemis engineering workstation with multiple glowing monitors"
                width={1280}
                height={960}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-site via-transparent to-transparent opacity-70" />
            </div>
          </Reveal>
        </div>
      </section>
    </SiteLayout>
  );
}
