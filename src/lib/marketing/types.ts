import type { LucideIcon } from "lucide-react";

/**
 * Content contracts for the reusable Artemis public / SEO landing-page system.
 *
 * A keyword-targeted landing page is authored as data (one object of this
 * shape) and rendered by `<LandingPage />`. No page-specific layout code is
 * required, so additional pages (AI Receptionist, AI Appointment Setter,
 * industry pages, …) can be added without duplicating section markup.
 */

export type MarketingItem = {
  icon: LucideIcon;
  title: string;
  body: string;
};
export type MarketingStep = {
  step: string;
  title: string;
  body: string;
  icon: LucideIcon;
};

export type MarketingFaq = {
  q: string;
  a: string;
};

export type MarketingIntegration = {
  name: string;
  /** Short, honest status label. Never claim more than Artemis actually does. */
  status: "Live" | "In progress" | "Planned";
  detail: string;
};

/**
 * Long-form narrative block (problem framing, workflow explainer, use-case
 * story). Optional on a page — pages that omit them render exactly as before.
 */
export type MarketingNarrative = {
  /** Anchor id, also used as the React key. */
  id: string;
  eyebrow?: string;
  heading: string;
  paragraphs: string[];
  bulletsLabel?: string;
  bullets?: string[];
};


export type LandingPageContent = {
  /** Public path, e.g. "/ai-voice-agent". Used for canonical + og:url. */
  path: string;
  /** Which marketing product visual renders in the hero. Defaults to "voice". */
  heroVisual?: "voice" | "appointment";
  seo: {
    title: string;
    description: string;
    ogTitle?: string;
    ogDescription?: string;
  };
  hero: {
    eyebrow: string;
    headlineLead: string;
    headlineAccent: string;
    subheadline: string;
    body: string;
    primaryCta: { label: string; to: string };
    secondaryCta: { label: string; href: string };
    indicators: { icon: LucideIcon; label: string }[];
  };
  demo: {
    eyebrow: string;
    heading: string;
    accent: string;
    body: string;
    bullets: string[];
    ctaLabel: string;
    /**
     * Supply the final MP4/HLS URL here when the demo video is produced —
     * this is the ONLY change required to swap the placeholder for a real
     * player with native accessible controls.
     */
    videoUrl?: string;
    /** Placeholder copy shown while `videoUrl` is undefined. */
    placeholderTitle?: string;
    placeholderNote?: string;
    /** Caption under the video stage. */
    videoCaption?: string;
  };

  capabilities: {
    eyebrow: string;
    heading: string;
    intro: string;
    items: MarketingItem[];
  };
  benefits: {
    eyebrow: string;
    heading: string;
    items: MarketingItem[];
  };
  howItWorks: {
    eyebrow: string;
    heading: string;
    intro: string;
    steps: MarketingStep[];
  };
  integrations: {
    eyebrow: string;
    heading: string;
    intro: string;
    items: MarketingIntegration[];
  };
  /** Optional explainer rendered directly under the demo section. */
  primer?: MarketingNarrative;
  /** Optional narratives rendered after "How it works". */
  narratives?: MarketingNarrative[];
  /** Optional AI + human sales team split, with a simple hand-off flow. */
  aiHuman?: {
    eyebrow?: string;
    heading: string;
    paragraphs: string[];
    aiLabel: string;
    aiItems: string[];
    humanLabel: string;
    humanItems: string[];
    flow: [string, string, string];
  };
  /** Optional workflow narratives rendered after the AI + human section. */
  workflowNarratives?: MarketingNarrative[];
  /** Optional "where this makes sense" grid. */
  useCases?: {
    eyebrow: string;
    heading: string;
    intro?: string;
    items: MarketingItem[];
  };
  seoContent: {
    heading: string;
    paragraphs: string[];
    subsections: { heading: string; body: string }[];
    /** Optional closing internal-link line; defaults to the cockpit sign-in. */
    internalLink?: { label: string; to: string; before: string; after: string };
  };
  faq: {
    eyebrow: string;
    heading: string;
    items: MarketingFaq[];
  };
  finalCta: {
    heading: string;
    body: string;
    ctaLabel: string;
    ctaTo: string;
    /** Optional secondary internal CTA (must point at a real route). */
    secondaryCta?: { label: string; to: string };
  };
};
