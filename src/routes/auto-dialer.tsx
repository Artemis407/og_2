import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Headphones, PhoneCall, Workflow } from "lucide-react";

import {
  AmbientGlow,
  Eyebrow,
  GlassPanel,
  Section,
  SectionHeading,
  Shell,
} from "@/components/marketing/primitives";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

const SITE = "https://myartemis.dev/auto-dialer";
const description =
  "Artemis Auto Dialer connects efficient calling with customer context, dispositions, appointments, follow-up, and agent coaching.";

export const Route = createFileRoute("/auto-dialer")({
  head: () => ({
    meta: [
      { title: "Auto Dialer for Sales Teams | Artemis" },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Auto Dialer for Sales Teams | Artemis" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: SITE }],
  }),
  component: AutoDialerPage,
});

const cards = [
  {
    icon: PhoneCall,
    title: "Efficient calling",
    body: "Move through assigned calling workflows with the right operational controls.",
  },
  {
    icon: Workflow,
    title: "Connected context",
    body: "Keep customer details, notes, dispositions, appointments, and next actions close to the conversation.",
  },
  {
    icon: Headphones,
    title: "Agent support",
    body: "Bring live tools and coaching into the workflow without separating them from the call.",
  },
];

function AutoDialerPage() {
  return (
    <div className="cc-theme min-h-screen overflow-x-clip bg-cc-bg text-cc-text">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden border-b border-cc-border py-24 sm:py-32">
          <AmbientGlow />
          <Shell className="relative">
            <Eyebrow>Artemis Auto Dialer</Eyebrow>
            <h1 className="mt-5 max-w-4xl font-display text-5xl font-semibold leading-[0.98] tracking-[-0.04em] text-white sm:text-7xl">
              Calling workflows built around the conversation.
            </h1>
            <p className="mt-6 max-w-2xl text-[17px] leading-8 text-cc-muted">{description}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href="#workflow"
                className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] px-6 py-3 text-[14px] font-semibold text-white"
              >
                Explore the workflow
              </a>
              <Link
                to="/login"
                className="rounded-full border border-cc-border px-6 py-3 text-[14px] font-semibold"
              >
                Agent Login
              </Link>
            </div>
          </Shell>
        </section>
        <Section id="workflow">
          <SectionHeading
            eyebrow="Before, during, after"
            intro="Artemis gives sales teams one operating surface around the call."
          >
            More Than a Number on a Screen.
          </SectionHeading>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {cards.map(({ icon: Icon, title, body }) => (
              <GlassPanel key={title} className="p-7">
                <Icon className="size-6 text-cc-violet" />
                <h2 className="mt-6 font-display text-xl font-semibold">{title}</h2>
                <p className="mt-3 text-[14px] leading-6 text-cc-muted">{body}</p>
              </GlassPanel>
            ))}
          </div>
          <GlassPanel className="mt-10 p-7 sm:p-9">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                "Lead and customer context",
                "Campaign workflows",
                "Agent cockpit",
                "Notes and dispositions",
                "Appointments and tasks",
                "Follow-up and history",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-[14px]">
                  <Check className="size-4 text-cc-violet" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to="/"
              className="mt-8 inline-flex items-center gap-2 text-[14px] font-semibold text-cc-violet-bright"
            >
              Explore the Artemis platform <ArrowRight className="size-4" />
            </Link>
          </GlassPanel>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
