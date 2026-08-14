import { createFileRoute } from "@tanstack/react-router";

import { LandingPage, faqJsonLd } from "@/components/marketing/landing-page";
import { aiAppointmentSetterPage } from "@/lib/marketing/pages/ai-appointment-setter";

const SITE = "https://artemis-design-hub.lovable.app";
const url = `${SITE}${aiAppointmentSetterPage.path}`;

export const Route = createFileRoute("/ai-appointment-setter")({
  head: () => ({
    meta: [
      { title: aiAppointmentSetterPage.seo.title },
      { name: "description", content: aiAppointmentSetterPage.seo.description },
      { name: "robots", content: "index, follow" },
      {
        property: "og:title",
        content: aiAppointmentSetterPage.seo.ogTitle ?? aiAppointmentSetterPage.seo.title,
      },
      {
        property: "og:description",
        content:
          aiAppointmentSetterPage.seo.ogDescription ?? aiAppointmentSetterPage.seo.description,
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: aiAppointmentSetterPage.seo.ogTitle ?? aiAppointmentSetterPage.seo.title,
      },
      {
        name: "twitter:description",
        content:
          aiAppointmentSetterPage.seo.ogDescription ?? aiAppointmentSetterPage.seo.description,
      },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(faqJsonLd(aiAppointmentSetterPage)),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Artemis AI Appointment Setter",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url,
          description: aiAppointmentSetterPage.seo.description,
        }),
      },
    ],
  }),
  component: AiAppointmentSetterPage,
});

function AiAppointmentSetterPage() {
  return <LandingPage content={aiAppointmentSetterPage} />;
}
