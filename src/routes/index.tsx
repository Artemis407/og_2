import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Quote } from "lucide-react";
import { SiteLayout, SectionHeading } from "@/components/site/site-layout";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { CodeEditor } from "@/components/site/code-editor";
import { LogoMarquee } from "@/components/site/logo-marquee";
import { Reveal, CountUp } from "@/components/site/reveal";
import { SERVICES, STATS } from "@/lib/site-content";
import workstation from "@/assets/workstation.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Artemis — Custom Software, Cloud & AI Engineering" },
      {
        name: "description",
        content:
          "Artemis builds high-performance digital solutions: custom software, cloud and DevOps engineering, web and mobile apps, cybersecurity, and applied AI.",
      },
      { property: "og:title", content: "Artemis — Code. Innovate. Elevate." },
      {
        property: "og:description",
        content: "High-performance software, cloud, and AI engineering from Orlando, Florida.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Artemis",
          description: "Custom software, cloud engineering, and AI development company.",
          telephone: "+1-407-450-0248",
          address: { "@type": "PostalAddress", addressLocality: "Orlando", addressRegion: "FL", addressCountry: "US" },
        }),
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden">
        <HeroBackdrop />
        <div className="relative mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-20 lg:grid-cols-[1.05fr_1fr] lg:px-10 lg:py-28">
          <div>
            <p className="font-instrument text-[10px] uppercase tracking-[0.26em] text-cyan-brand">
              &gt; Building the future. One line at a time.
            </p>
            <h1 className="mt-6 font-display text-[3rem] font-semibold uppercase leading-[0.95] tracking-tight sm:text-[4.25rem] lg:text-[5.25rem]">
              Code.
              <br />
              Innovate.
              <br />
              <span className="text-gradient-brand">Elevate.</span>
            </h1>
            <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Artemis builds high-performance digital solutions with clean code, cutting-edge technologies, and a
              passion for perfection.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/work"
                className="group inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-brand via-indigo-brand to-violet-brand px-6 py-3.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-white outline-none transition-shadow duration-300 hover:shadow-[0_0_34px_-6px_hsl(262_90%_66%/0.85)] focus-visible:ring-2 focus-visible:ring-cyan-brand/70 active:translate-y-px"
              >
                View Our Work
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/services"
                className="group inline-flex items-center justify-center gap-2 rounded-md border border-site-line px-6 py-3.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-foreground outline-none transition-colors duration-300 hover:border-violet-brand/60 hover:bg-violet-brand/5 focus-visible:ring-2 focus-visible:ring-cyan-brand/70 active:translate-y-px"
              >
                Explore Services
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <Reveal delay={120}>
            <CodeEditor />
          </Reveal>
        </div>
      </section>

      <LogoMarquee />

      <section className="relative mx-auto max-w-[1400px] px-5 py-24 lg:px-10">
        <Reveal>
          <SectionHeading
            eyebrow="What We Do"
            title={
              <>
                Solutions built with precision
                <br className="hidden sm:block" /> engineered for
              </>
            }
            gradientWord="IMPACT"
          />
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, i) => (
            <Reveal key={service.slug} delay={i * 80}>
              <Link
                to="/services/$slug"
                params={{ slug: service.slug }}
                className="group flex h-full flex-col rounded-xl p-7 outline-none site-card hover:-translate-y-1.5 hover:border-violet-brand/45 hover:shadow-[0_0_44px_-14px_hsl(262_90%_66%/0.6)] focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
              >
                <span className="grid size-12 place-items-center rounded-lg border border-violet-brand/30 bg-violet-brand/5 text-cyan-brand transition-colors duration-300 group-hover:border-cyan-brand/50 group-hover:text-violet-300">
                  <service.icon className="size-5" strokeWidth={1.4} />
                </span>
                <h3 className="mt-6 font-display text-lg font-medium">{service.title}</h3>
                <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-muted-foreground">{service.short}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 font-instrument text-[10px] uppercase tracking-[0.18em] text-cyan-brand">
                  Learn more
                  <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-site-line bg-site-alt/50">
        <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-24 lg:grid-cols-2 lg:px-10">
          <Reveal>
            <p className="font-instrument text-[10px] uppercase tracking-[0.26em] text-blue-brand">Who We Are</p>
            <h2 className="mt-4 font-display text-3xl font-semibold uppercase leading-tight tracking-tight sm:text-[2.6rem]">
              Developers. Thinkers.
              <br />
              <span className="text-gradient-brand">Problem Solvers.</span>
            </h2>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              We are a team of passionate engineers, designers, and strategists who love clean code, innovative
              solutions, and pushing boundaries. We don't just write code—we build digital experiences that make a
              difference.
            </p>

            <dl className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label}>
                  <dd className="font-display text-3xl font-semibold text-gradient-brand">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </dd>
                  <dt className="mt-1 font-instrument text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
                    {s.label}
                  </dt>
                </div>
              ))}
            </dl>

            <figure className="mt-10 rounded-xl p-6 site-card">
              <Quote className="size-5 text-violet-brand" strokeWidth={1.5} />
              <blockquote className="mt-3 text-[14.5px] leading-relaxed text-foreground/90">
                “The best programs are written so that computers can understand them and humans can enjoy reading
                them.”
              </blockquote>
              <figcaption className="mt-3 font-instrument text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Martin Fowler
              </figcaption>
            </figure>
          </Reveal>

          <Reveal delay={140}>
            <div className="relative overflow-hidden rounded-xl border border-violet-brand/25">
              <img
                src={workstation}
                alt="Developer workstation at night with multiple monitors showing glowing code editors"
                width={1280}
                height={960}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-site via-transparent to-transparent opacity-70" />
              <div className="pointer-events-none absolute inset-0 scanlines opacity-40" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-30" aria-hidden="true" />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 size-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-[140px]"
          style={{ background: "radial-gradient(circle, hsl(232 90% 58% / 0.5), transparent 65%)" }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-[1400px] px-5 py-28 text-center lg:px-10">
          <Reveal>
            <p className="font-instrument text-[10px] uppercase tracking-[0.26em] text-cyan-brand">
              &gt; Ready to build something amazing?
            </p>
            <h2 className="mx-auto mt-5 max-w-3xl font-display text-3xl font-semibold uppercase leading-tight tracking-tight sm:text-[3rem]">
              Let's turn your idea into <span className="text-gradient-brand">reality.</span>
            </h2>
            <Link
              to="/login"
              className="group mt-10 inline-flex items-center gap-2 rounded-md border border-violet-brand/50 bg-violet-brand/5 px-7 py-4 font-instrument text-[11px] uppercase tracking-[0.16em] text-foreground outline-none glow-brand transition-[box-shadow,border-color] duration-300 hover:glow-brand-strong focus-visible:ring-2 focus-visible:ring-cyan-brand/70"
            >
              Let's Build Together
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>
    </SiteLayout>
  );
}
