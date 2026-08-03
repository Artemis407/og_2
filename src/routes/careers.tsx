import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/site-layout";
import { OPEN_ROLES } from "@/lib/site-content";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers at Artemis — Engineering Roles" },
      { name: "description", content: "Open engineering, AI, platform, and design roles at Artemis in Orlando and remote across the US." },
      { property: "og:title", content: "Careers at Artemis" },
      { property: "og:description", content: "Small senior teams, real ownership, systems that stay up." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageHero
        eyebrow="Careers"
        title="Build things that STAY BUILT"
        gradientWord="STAY BUILT"
        lead="Small senior teams, real ownership, and no handoff to someone who will never operate what you designed."
      />
      <section className="mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
        <div className="grid gap-4">
          {OPEN_ROLES.map((r) => (
            <div key={r.title} className="flex flex-col gap-4 rounded-xl p-6 site-card sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-medium">{r.title}</h2>
                <p className="mt-1 text-[13.5px] text-muted-foreground">{r.detail}</p>
                <p className="mt-2 font-instrument text-[10px] uppercase tracking-[0.16em] text-cyan-brand">
                  {r.location} · {r.type}
                </p>
              </div>
              <a
                href={`mailto:careers@artemisdev.com?subject=${encodeURIComponent(`Application: ${r.title}`)}`}
                className="shrink-0 rounded-md border border-violet-brand/50 px-5 py-3 text-center font-instrument text-[11px] uppercase tracking-[0.16em] glow-brand"
              >
                Apply
              </a>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  ),
});
