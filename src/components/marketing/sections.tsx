import type { ReactNode } from "react";
import { ArrowRight, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";

import {
  Accent,
  AmbientGlow,
  Eyebrow,
  GlassPanel,
  HairlineDivider,
  Pill,
  Section,
  SectionHeading,
  Shell,
} from "./primitives";
import { VoiceAgentConsole } from "./voice-agent-console";
import type { LandingPageContent } from "@/lib/marketing/types";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/* ── Buttons ───────────────────────────────────────────────────────────── */

export function PrimaryCta({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_10px_30px_rgba(99,102,241,0.35)] transition-transform duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-0.5"
    >
      {label}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}

export function SecondaryCta({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-2 rounded-full border border-cc-border bg-cc-panel/70 px-6 py-3 text-[14px] font-semibold text-foreground transition-colors hover:border-cc-violet/45 hover:bg-cc-violet/[0.1]"
    >
      {label}
      <Play className="size-3.5" />
    </a>
  );
}

/* ── Hero ──────────────────────────────────────────────────────────────── */

export function HeroSection({
  hero,
  visual,
}: {
  hero: LandingPageContent["hero"];
  /** Marketing product visual for the right column. Defaults to the voice console. */
  visual?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden pb-14 pt-14 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
      <AmbientGlow />
      <Shell className="relative">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
          <div>
            <Pill>{hero.eyebrow}</Pill>
            <h1 className="mt-6 font-display text-[38px] font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-[52px] lg:text-[62px]">
              {hero.headlineLead}
              <br />
              <Accent>{hero.headlineAccent}</Accent>
            </h1>
            <p className="mt-5 font-display text-[19px] font-semibold text-foreground sm:text-[21px]">
              {hero.subheadline}
            </p>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              {hero.body}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <PrimaryCta label={hero.primaryCta.label} href={hero.primaryCta.to} />
              <SecondaryCta label={hero.secondaryCta.label} href={hero.secondaryCta.href} />
            </div>
            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
              {hero.indicators.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-[13px] text-cc-text/80">
                  <Icon className="size-4 text-cc-violet" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">{visual ?? <VoiceAgentConsole />}</div>
        </div>
      </Shell>
    </section>
  );
}

/* ── Demo / video ──────────────────────────────────────────────────────── */

export function DemoSection({ demo }: { demo: LandingPageContent["demo"] }) {
  return (
    <Section id="see-it-in-action">
      <GlassPanel className="overflow-hidden">
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:p-10">
          <div>
            <Eyebrow>{demo.eyebrow}</Eyebrow>
            <h2 className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[34px]">
              {demo.heading} <Accent>{demo.accent}</Accent>
            </h2>
            <p className="mt-4 text-[14.5px] leading-relaxed text-muted-foreground">{demo.body}</p>
            <ul className="mt-5 space-y-2">
              {demo.bullets.map((b) => (
                <li key={b} className="flex gap-2.5 text-[13.5px] text-cc-text/80">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cc-violet"
                  />
                  {b}
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <PrimaryCta label={demo.ctaLabel} href="#book-a-demo" />
            </div>
          </div>

          <VideoStage
            videoUrl={demo.videoUrl}
            placeholderTitle={demo.placeholderTitle}
            placeholderNote={demo.placeholderNote}
            caption={demo.videoCaption}
          />
        </div>
      </GlassPanel>
    </Section>
  );
}

/**
 * Video presentation shell. Drop the produced demo URL into
 * `content.demo.videoUrl` and this renders a real `<video>` with native
 * accessible controls instead of the branded placeholder — no other change
 * required.
 */
export function VideoStage({
  videoUrl,
  placeholderTitle,
  placeholderNote,
  caption,
}: {
  videoUrl?: string;
  placeholderTitle?: string;
  placeholderNote?: string;
  caption?: string;
}) {
  return (
    <figure className="m-0">
      <div className="relative aspect-video overflow-hidden rounded-xl border border-cc-border bg-[#05060a]">
        {videoUrl ? (
          <video
            src={videoUrl}
            controls
            preload="none"
            playsInline
            className="size-full object-cover"
          />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_50%,rgba(139,92,246,0.18),transparent_70%)]"
            />
            <div className="relative flex size-full flex-col items-center justify-center gap-4 px-6 text-center">
              <img
                src="/assets/on-the-air-logo.png"
                alt="Artemis ON THE AIR neon microphone emblem"
                width={168}
                height={168}
                loading="lazy"
                decoding="async"
                className="size-24 object-contain sm:size-36"
              />
              {placeholderTitle ? (
                <p className="font-display text-[15px] font-semibold text-foreground">
                  {placeholderTitle}
                </p>
              ) : null}
              <p className="text-[12.5px] text-cc-muted">
                {placeholderNote ??
                  "Demo recording in production — this player is wired and ready for the final video."}
              </p>
            </div>
          </>
        )}
      </div>
      <figcaption className="mt-2.5 text-[12px] text-cc-muted">
        {caption ?? "Artemis AI Voice Agent live call walkthrough."}
      </figcaption>
    </figure>
  );
}

/* ── Capabilities ──────────────────────────────────────────────────────── */

export function CapabilitiesSection({
  capabilities,
}: {
  capabilities: LandingPageContent["capabilities"];
}) {
  return (
    <Section id="capabilities">
      <SectionHeading eyebrow={capabilities.eyebrow} intro={capabilities.intro}>
        {capabilities.heading}
      </SectionHeading>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {capabilities.items.map(({ icon: Icon, title, body }) => (
          <li key={title}>
            <GlassPanel interactive className="h-full p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl border border-cc-violet/30 bg-cc-violet/[0.1]">
                <Icon className="size-[18px] text-cc-violet" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-[16px] font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{body}</p>
            </GlassPanel>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ── Benefits ──────────────────────────────────────────────────────────── */

export function BenefitsSection({ benefits }: { benefits: LandingPageContent["benefits"] }) {
  return (
    <Section id="why-artemis">
      <GlassPanel className="p-6 sm:p-10">
        <SectionHeading eyebrow={benefits.eyebrow}>{benefits.heading}</SectionHeading>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.items.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Icon className="size-5 text-cc-violet" aria-hidden="true" />
              <h3 className="mt-3 font-display text-[15px] font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </GlassPanel>
    </Section>
  );
}

/* ── How it works ──────────────────────────────────────────────────────── */

export function HowItWorksSection({
  howItWorks,
}: {
  howItWorks: LandingPageContent["howItWorks"];
}) {
  return (
    <Section id="how-it-works">
      <SectionHeading eyebrow={howItWorks.eyebrow} intro={howItWorks.intro}>
        {howItWorks.heading}
      </SectionHeading>
      <ol className="mt-12 grid gap-4 lg:grid-cols-4">
        {howItWorks.steps.map(({ step, title, body, icon: Icon }, i) => (
          <li key={title} className="relative">
            <GlassPanel interactive className="h-full p-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-[13px] font-semibold tracking-[0.16em] text-cc-violet">
                  {step}
                </span>
                <Icon className="size-[18px] text-cc-muted" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-[16px] font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{body}</p>
            </GlassPanel>
            {i < howItWorks.steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute -right-2.5 top-1/2 hidden h-px w-5 bg-[rgba(139,92,246,0.35)] lg:block"
              />
            ) : null}
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ── Integrations ──────────────────────────────────────────────────────── */

export function IntegrationsSection({
  integrations,
}: {
  integrations: LandingPageContent["integrations"];
}) {
  return (
    <Section id="integrations">
      <SectionHeading eyebrow={integrations.eyebrow} intro={integrations.intro}>
        {integrations.heading}
      </SectionHeading>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {integrations.items.map((item) => (
          <li key={item.name}>
            <GlassPanel interactive className="flex h-full items-start justify-between gap-4 p-5">
              <div>
                <h3 className="font-display text-[15px] font-semibold text-foreground">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span
                className={
                  item.status === "Live"
                    ? "shrink-0 rounded-full border border-cc-green/40 bg-cc-green/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-cc-green"
                    : "shrink-0 rounded-full border border-cc-border px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-cc-muted"
                }
              >
                {item.status}
              </span>
            </GlassPanel>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ── Long-form SEO content ─────────────────────────────────────────────── */

export function SeoContentSection({
  seoContent,
}: {
  seoContent: LandingPageContent["seoContent"];
}) {
  return (
    <Section id="about-ai-voice-agents">
      <div className="mx-auto max-w-3xl">
        <h2 className="font-display text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground sm:text-[32px]">
          {seoContent.heading}
        </h2>
        <div className="mt-5 space-y-4">
          {seoContent.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="text-[15px] leading-relaxed text-muted-foreground">
              {p}
            </p>
          ))}
        </div>
        <div className="mt-10 space-y-8">
          {seoContent.subsections.map((s) => (
            <div key={s.heading}>
              <h3 className="font-display text-[17px] font-semibold text-foreground">
                {s.heading}
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10">
          <HairlineDivider />
          {seoContent.internalLink ? (
            <p className="mt-5 text-[13.5px] text-muted-foreground">
              {seoContent.internalLink.before}{" "}
              <Link
                to={seoContent.internalLink.to}
                className="text-cc-violet underline-offset-4 hover:underline"
              >
                {seoContent.internalLink.label}
              </Link>{" "}
              {seoContent.internalLink.after}
            </p>
          ) : (
            <p className="mt-5 text-[13.5px] text-muted-foreground">
              Already an Artemis customer?{" "}
              <Link to="/" className="text-cc-violet underline-offset-4 hover:underline">
                Sign in to the Artemis agent cockpit
              </Link>{" "}
              to run live calls, transcripts, and appointment booking.
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

/* ── FAQ ───────────────────────────────────────────────────────────────── */

export function FaqSection({ faq }: { faq: LandingPageContent["faq"] }) {
  return (
    <Section id="faq">
      <SectionHeading eyebrow={faq.eyebrow}>{faq.heading}</SectionHeading>
      <div className="mx-auto mt-10 max-w-3xl">
        <Accordion type="single" collapsible className="space-y-3">
          {faq.items.map((item, i) => (
            <AccordionItem
              key={item.q}
              value={`faq-${i}`}
              className="rounded-xl border border-cc-border bg-cc-panel/70 px-5"
            >
              <AccordionTrigger className="text-left text-[15px] font-medium text-foreground hover:no-underline">
                <h3 className="font-display text-[15px] font-semibold">{item.q}</h3>
              </AccordionTrigger>
              <AccordionContent className="text-[14px] leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Section>
  );
}

/* ── Final CTA ─────────────────────────────────────────────────────────── */

export function FinalCtaSection({ finalCta }: { finalCta: LandingPageContent["finalCta"] }) {
  return (
    <Section id="book-a-demo">
      <span id="pricing" aria-hidden="true" className="block scroll-mt-24" />
      <GlassPanel className="relative overflow-hidden">
        <AmbientGlow />
        <div className="relative flex flex-col items-center gap-6 p-8 text-center sm:p-12 lg:flex-row lg:text-left">
          <img
            src="/assets/on-the-air-logo.png"
            alt="Artemis ON THE AIR neon microphone emblem"
            width={112}
            height={112}
            loading="lazy"
            decoding="async"
            className="size-20 shrink-0 object-contain sm:size-24"
          />
          <div className="lg:flex-1">
            <h2 className="font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[34px]">
              {finalCta.heading}
            </h2>
            <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
              {finalCta.body}
            </p>
          </div>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <PrimaryCta label={finalCta.ctaLabel} href={finalCta.ctaTo} />
            {finalCta.secondaryCta ? (
              <Link
                to={finalCta.secondaryCta.to}
                className="inline-flex items-center gap-2 rounded-full border border-cc-border bg-cc-panel/70 px-6 py-3 text-[14px] font-semibold text-foreground transition-colors hover:border-cc-violet/45 hover:bg-cc-violet/[0.1]"
              >
                {finalCta.secondaryCta.label}
                <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </div>
        </div>
      </GlassPanel>
    </Section>
  );
}
