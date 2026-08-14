import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import {
  BenefitsSection,
  CapabilitiesSection,
  DemoSection,
  FaqSection,
  FinalCtaSection,
  HeroSection,
  HowItWorksSection,
  IntegrationsSection,
  SeoContentSection,
} from "./sections";
import {
  AiHumanSection,
  NarrativeSection,
  NarrativeSections,
  UseCasesSection,
} from "./narrative-sections";
import { AppointmentSetterConsole } from "./appointment-setter-console";
import { VoiceAgentConsole } from "./voice-agent-console";
import type { LandingPageContent } from "@/lib/marketing/types";

/**
 * The reusable Artemis public / SEO landing-page template.
 *
 * Every keyword-targeted marketing page is a `LandingPageContent` object
 * rendered through this single layout, so new pages ship without duplicating
 * section markup. Optional content blocks (`primer`, `narratives`, `aiHuman`,
 * `workflowNarratives`, `useCases`) render only when supplied.
 * `.cc-theme` reuses the existing Command Center violet token set — no global
 * theme changes, and the authenticated app is untouched.
 */
export function LandingPage({ content }: { content: LandingPageContent }) {
  return (
    <div className="cc-theme min-h-screen bg-cc-bg text-cc-text">
      <SiteHeader />
      <main>
        <HeroSection
          hero={content.hero}
          visual={
            content.heroVisual === "appointment" ? (
              <AppointmentSetterConsole />
            ) : (
              <VoiceAgentConsole />
            )
          }
        />
        <DemoSection demo={content.demo} />
        {content.primer ? <NarrativeSection narrative={content.primer} /> : null}
        <CapabilitiesSection capabilities={content.capabilities} />
        <BenefitsSection benefits={content.benefits} />
        <HowItWorksSection howItWorks={content.howItWorks} />
        <NarrativeSections narratives={content.narratives} />
        {content.aiHuman ? <AiHumanSection aiHuman={content.aiHuman} /> : null}
        <NarrativeSections narratives={content.workflowNarratives} />
        {content.useCases ? <UseCasesSection useCases={content.useCases} /> : null}
        <IntegrationsSection integrations={content.integrations} />

        <IntegrationsSection integrations={content.integrations} />
        <SeoContentSection seoContent={content.seoContent} />
        <FaqSection faq={content.faq} />
        <FinalCtaSection finalCta={content.finalCta} />
      </main>
      <SiteFooter />
    </div>
  );
}


/** Valid FAQPage structured data derived from the page's own visible FAQ. */
export function faqJsonLd(content: LandingPageContent) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faq.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
