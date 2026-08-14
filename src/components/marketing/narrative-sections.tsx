import { ArrowRight, Bot, UserRound, CalendarCheck } from "lucide-react";

import { Accent, Eyebrow, GlassPanel, Section, SectionHeading } from "./primitives";
import type { LandingPageContent, MarketingNarrative } from "@/lib/marketing/types";

/**
 * Optional long-form marketing sections shared by the Artemis landing-page
 * template. Pages that don't supply the matching content fields render exactly
 * as before — these components are purely additive.
 */

export function NarrativeSection({ narrative }: { narrative: MarketingNarrative }) {
  return (
    <Section id={narrative.id}>
      <GlassPanel className="p-6 sm:p-10">
        <div className="max-w-3xl">
          {narrative.eyebrow ? <Eyebrow>{narrative.eyebrow}</Eyebrow> : null}
          <h2 className="mt-3 font-display text-[26px] font-semibold leading-[1.18] tracking-[-0.02em] text-foreground sm:text-[32px]">
            {narrative.heading}
          </h2>
          <div className="mt-4 space-y-4">
            {narrative.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="text-[15px] leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
          </div>
        </div>
        {narrative.bullets?.length ? (
          <div className="mt-7">
            {narrative.bulletsLabel ? (
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-text/70">
                {narrative.bulletsLabel}
              </p>
            ) : null}
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {narrative.bullets.map((b) => (
                <li key={b} className="flex gap-2.5 text-[13.5px] text-cc-text/80">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cc-violet"
                  />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </GlassPanel>
    </Section>
  );
}

export function NarrativeSections({ narratives }: { narratives?: MarketingNarrative[] }) {
  if (!narratives?.length) return null;
  return (
    <>
      {narratives.map((n) => (
        <NarrativeSection key={n.id} narrative={n} />
      ))}
    </>
  );
}

export function AiHumanSection({
  aiHuman,
}: {
  aiHuman: NonNullable<LandingPageContent["aiHuman"]>;
}) {
  const [aiStep, middleStep, humanStep] = aiHuman.flow;

  return (
    <Section id="ai-and-your-team">
      <SectionHeading eyebrow={aiHuman.eyebrow}>{aiHuman.heading}</SectionHeading>
      <div className="mx-auto mt-6 max-w-3xl space-y-4 text-center">
        {aiHuman.paragraphs.map((p) => (
          <p key={p.slice(0, 24)} className="text-[15px] leading-relaxed text-muted-foreground">
            {p}
          </p>
        ))}
      </div>

      {/* AI → qualified appointment → human flow */}
      <ul className="mt-10 flex flex-col items-stretch justify-center gap-3 lg:flex-row lg:items-center">
        {[
          { label: aiStep, icon: Bot, accent: true },
          { label: middleStep, icon: CalendarCheck, accent: true },
          { label: humanStep, icon: UserRound, accent: false },
        ].map(({ label, icon: Icon, accent }, i, arr) => (
          <li key={label} className="flex items-center gap-3">
            <GlassPanel className="flex flex-1 items-center gap-3 px-5 py-4 lg:min-w-[230px]">
              <Icon
                className={accent ? "size-[18px] text-cc-violet" : "size-[18px] text-cc-muted"}
                aria-hidden="true"
              />
              <span className="font-display text-[14.5px] font-semibold text-foreground">
                {label}
              </span>
            </GlassPanel>
            {i < arr.length - 1 ? (
              <ArrowRight
                aria-hidden="true"
                className="mx-auto size-4 shrink-0 rotate-90 text-cc-violet lg:rotate-0"
              />
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        {[
          { label: aiHuman.aiLabel, items: aiHuman.aiItems, icon: Bot, accent: true },
          { label: aiHuman.humanLabel, items: aiHuman.humanItems, icon: UserRound, accent: false },
        ].map(({ label, items, icon: Icon, accent }) => (
          <GlassPanel key={label} className="p-6">
            <div className="flex items-center gap-2.5">
              <Icon
                className={accent ? "size-[18px] text-cc-violet" : "size-[18px] text-cc-muted"}
                aria-hidden="true"
              />
              <h3 className="font-display text-[16px] font-semibold text-foreground">{label}</h3>
            </div>
            <ul className="mt-4 space-y-2">
              {items.map((item) => (
                <li key={item} className="flex gap-2.5 text-[13.5px] text-cc-text/80">
                  <span
                    aria-hidden="true"
                    className="mt-[7px] size-1.5 shrink-0 rounded-full bg-cc-violet"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </GlassPanel>
        ))}
      </div>
    </Section>
  );
}

export function UseCasesSection({
  useCases,
}: {
  useCases: NonNullable<LandingPageContent["useCases"]>;
}) {
  return (
    <Section id="use-cases">
      <SectionHeading eyebrow={useCases.eyebrow} intro={useCases.intro}>
        {useCases.heading}
      </SectionHeading>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {useCases.items.map(({ icon: Icon, title, body }) => (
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

/** Small helper so headline accents stay available to narrative sections. */
export { Accent };
