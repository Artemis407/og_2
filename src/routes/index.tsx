import { createFileRoute } from "@tanstack/react-router";

import { ArtemisHomepage } from "@/components/marketing/homepage";

const SITE = "https://myartemis.dev/";
const description =
  "Artemis combines auto dialing, AI voice agents, appointment setting, agent coaching, automated follow-up, and call-center workflows in one connected sales platform.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Artemis | AI Sales Dialer, Voice Agents & Call Center Platform" },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      {
        property: "og:title",
        content: "Artemis | AI Sales Dialer, Voice Agents & Call Center Platform",
      },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "Artemis | AI Sales Dialer, Voice Agents & Call Center Platform",
      },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: SITE }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Artemis",
          url: SITE,
          description,
        }),
      },
    ],
  }),
  component: ArtemisHomepage,
});
