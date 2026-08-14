import { createFileRoute } from "@tanstack/react-router";

import { LandingPage, faqJsonLd } from "@/components/marketing/landing-page";
import { aiVoiceAgentPage } from "@/lib/marketing/pages/ai-voice-agent";

const SITE = "https://artemis-design-hub.lovable.app";
const url = `${SITE}${aiVoiceAgentPage.path}`;

export const Route = createFileRoute("/ai-voice-agent")({
  head: () => ({
    meta: [
      { title: aiVoiceAgentPage.seo.title },
      { name: "description", content: aiVoiceAgentPage.seo.description },
      { name: "robots", content: "index, follow" },
      {
        property: "og:title",
        content: aiVoiceAgentPage.seo.ogTitle ?? aiVoiceAgentPage.seo.title,
      },
      {
        property: "og:description",
        content: aiVoiceAgentPage.seo.ogDescription ?? aiVoiceAgentPage.seo.description,
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: aiVoiceAgentPage.seo.ogTitle ?? aiVoiceAgentPage.seo.title,
      },
      {
        name: "twitter:description",
        content: aiVoiceAgentPage.seo.ogDescription ?? aiVoiceAgentPage.seo.description,
      },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(faqJsonLd(aiVoiceAgentPage)),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Artemis AI Voice Agent",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url,
          description: aiVoiceAgentPage.seo.description,
        }),
      },
    ],
  }),
  component: AiVoiceAgentPage,
});

function AiVoiceAgentPage() {
  return <LandingPage content={aiVoiceAgentPage} />;
}
