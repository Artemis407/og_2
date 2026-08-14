import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  Headphones,
  Mail,
  MessageSquareText,
  PhoneCall,
  Play,
  Radio,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";

import {
  Accent,
  AmbientGlow,
  Eyebrow,
  GlassPanel,
  Section,
  SectionHeading,
  Shell,
} from "./primitives";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { VideoStage } from "./sections";

const features = [
  { icon: Bot, title: "AI Voice Agents", body: "Conversational automation" },
  { icon: PhoneCall, title: "Auto Dialer", body: "Built for sales teams" },
  { icon: Headphones, title: "Live Coaching", body: "Whisper + Replay" },
  { icon: Workflow, title: "Automated Follow-Up", body: "SMS, email + appointments" },
];

const products = [
  {
    icon: PhoneCall,
    title: "Auto Dialer",
    body: "Move through calling workflows efficiently with customer context, dispositions, follow-up, appointments, and agent tools built around the call.",
    label: "Explore Auto Dialer",
    to: "/auto-dialer",
  },
  {
    icon: Bot,
    title: "AI Voice Agents",
    body: "Use conversational AI to answer calls, engage leads, qualify opportunities, follow up, and support customer workflows.",
    label: "Explore AI Voice Agents",
    to: "/ai-voice-agent",
  },
  {
    icon: CalendarCheck,
    title: "AI Appointment Setter",
    body: "Turn conversations into qualified appointments with AI-driven qualification, scheduling, calendar workflows, and follow-up.",
    label: "Explore AI Appointment Setting",
    to: "/ai-appointment-setter",
  },
];

const workflow = [
  {
    label: "Before",
    items: ["Leads", "Customer context", "Campaigns", "Workflows", "Assignments"],
  },
  {
    label: "During",
    items: ["Calling", "AI conversations", "Agent cockpit", "Notes", "Dispositions", "Coaching"],
  },
  {
    label: "After",
    items: ["SMS", "Email", "Appointments", "Tasks", "Follow-up", "Customer updates"],
  },
];

const homepageDemo = {
  videoUrl: undefined as string | undefined,
  title: "Artemis Platform Demo",
  note: "Demo video coming soon",
};

function MarketingButton({
  children,
  to,
  secondary = false,
}: {
  children: React.ReactNode;
  to: string;
  secondary?: boolean;
}) {
  return (
    <Link
      to={to}
      className={
        secondary
          ? "inline-flex items-center justify-center gap-2 rounded-full border border-cc-border bg-cc-panel/70 px-6 py-3 text-[14px] font-semibold text-foreground transition-colors hover:border-cc-violet/50 hover:bg-cc-violet/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet"
          : "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_10px_35px_rgba(99,102,241,0.35)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet"
      }
    >
      {children}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

export function ArtemisHomepage() {
  return (
    <div className="cc-theme min-h-screen overflow-x-clip bg-cc-bg text-cc-text">
      <SiteHeader />
      <main>
        <section className="relative isolate min-h-[calc(100svh-4rem)] overflow-hidden border-b border-cc-border">
          <AmbientGlow />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(rgba(7,8,14,0.3),rgba(7,8,14,0.92)),radial-gradient(circle_at_78%_38%,rgba(139,92,246,0.16),transparent_38%)]"
          />
          <div
            aria-hidden="true"
            className="absolute right-[-8rem] top-24 size-[34rem] rounded-full border border-cc-violet/15 shadow-[0_0_120px_rgba(139,92,246,0.14),inset_0_0_90px_rgba(139,92,246,0.08)] sm:size-[46rem]"
          />
          <Shell className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center py-20 sm:py-24 lg:py-28">
            <Eyebrow>AI-Powered Sales Platform</Eyebrow>
            <h1 className="mt-6 max-w-[1050px] font-display text-[clamp(3rem,7.2vw,6.9rem)] font-semibold leading-[0.92] tracking-[-0.055em] text-white">
              <span className="block">AI-Powered Sales.</span>
              <span className="block">Built for Real Conversations.</span>
              <span className="block pt-2">
                <Accent>Scale Starts Here.</Accent>
              </span>
            </h1>
            <p className="mt-8 max-w-2xl text-[16px] leading-7 text-cc-muted sm:text-[18px]">
              Artemis combines auto dialing, AI voice agents, appointment setting, live agent tools,
              coaching, follow-up, and CRM workflows in one connected sales platform.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="#products"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] px-6 py-3 text-[14px] font-semibold text-white shadow-[0_10px_35px_rgba(99,102,241,0.35)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet"
              >
                Explore Artemis <ArrowDown className="size-4" aria-hidden="true" />
              </a>
              <MarketingButton to="/login" secondary>
                Agent Login
              </MarketingButton>
            </div>
          </Shell>
        </section>

        <section
          aria-label="Artemis platform highlights"
          className="border-b border-cc-border bg-cc-bg-2/80"
        >
          <Shell>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, body }) => (
                <li
                  key={title}
                  className="flex items-center gap-4 border-b border-cc-border px-1 py-6 sm:px-5 lg:border-b-0 lg:border-r first:pl-0 last:border-r-0"
                >
                  <Icon className="size-5 shrink-0 text-cc-violet" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                      {title}
                    </p>
                    <p className="mt-1 text-[12px] text-cc-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Shell>
        </section>

        <Section id="products">
          <SectionHeading
            eyebrow="One connected platform"
            intro="Artemis connects the tools and context around every customer conversation."
          >
            Everything Around the Conversation.
          </SectionHeading>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            {products.map(({ icon: Icon, title, body, label, to }) => (
              <GlassPanel
                key={title}
                interactive
                className="group flex min-h-72 flex-col p-7 sm:p-9"
              >
                <Icon className="size-7 text-cc-violet" aria-hidden="true" />
                <h3 className="mt-8 font-display text-3xl font-semibold text-white">{title}</h3>
                <p className="mt-4 max-w-xl text-[15px] leading-7 text-cc-muted">{body}</p>
                <Link
                  to={to}
                  className="mt-auto flex items-center gap-2 pt-8 text-[13px] font-semibold text-cc-violet-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-violet"
                >
                  {label}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </GlassPanel>
            ))}
            <GlassPanel className="flex min-h-72 flex-col border-dashed p-7 opacity-80 sm:p-9">
              <Radio className="size-7 text-cc-violet" />
              <h3 className="mt-8 font-display text-3xl font-semibold text-white">
                Call Center Dialer
              </h3>
              <p className="mt-4 max-w-xl text-[15px] leading-7 text-cc-muted">
                Multi-agent sales operations with dialing, coaching, workflows, onboarding, and
                technical support.
              </p>
              <span className="mt-auto pt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-muted">
                Coming soon
              </span>
            </GlassPanel>
          </div>
        </Section>

        <Section className="border-y border-cc-border bg-cc-bg-2/60">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <SectionHeading
              align="left"
              eyebrow="Built for the modern sales team"
              intro="Artemis coordinates human judgment and AI-powered execution so businesses can use the right kind of agent for each conversation."
            >
              Human Agents and AI Agents. One Platform.
            </SectionHeading>
            <GlassPanel className="p-6 sm:p-8">
              <div className="space-y-4 text-center text-[11px] font-semibold uppercase tracking-[0.16em]">
                <div className="rounded-lg border border-cc-border bg-cc-bg/80 p-3">
                  Leads / Customers
                </div>
                <ArrowDown className="mx-auto size-4 text-cc-violet" />
                <div className="rounded-xl border border-cc-violet/40 bg-cc-violet/10 p-5 text-cc-violet-bright">
                  Artemis
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-cc-border p-4">
                    <Users className="mx-auto mb-2 size-5 text-cc-violet" />
                    Human Agents
                  </div>
                  <div className="rounded-lg border border-cc-border p-4">
                    <Bot className="mx-auto mb-2 size-5 text-cc-violet" />
                    AI Agents
                  </div>
                </div>
                <ArrowDown className="mx-auto size-4 text-cc-violet" />
                <div className="rounded-lg border border-cc-border bg-cc-bg/80 p-3">
                  Conversations
                </div>
                <ArrowDown className="mx-auto size-4 text-cc-violet" />
                <div className="rounded-lg border border-cc-border bg-cc-bg/80 p-3">
                  Appointments / Follow-Up / Next Actions
                </div>
              </div>
            </GlassPanel>
          </div>
        </Section>

        <Section>
          <SectionHeading eyebrow="Connected workflows">
            Before the Call. During the Call. After the Call.
          </SectionHeading>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {workflow.map((stage, index) => (
              <GlassPanel key={stage.label} className="p-7">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cc-violet">
                    {stage.label}
                  </p>
                  <span className="font-display text-4xl text-cc-violet/20">0{index + 1}</span>
                </div>
                <ul className="mt-6 space-y-3">
                  {stage.items.map((item) => (
                    <li key={item} className="flex items-center gap-3 text-[14px] text-cc-text/85">
                      <Check className="size-4 text-cc-violet" />
                      {item}
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            ))}
          </div>
        </Section>

        <Section className="border-y border-cc-border bg-cc-bg-2/60">
          <SectionHeading
            eyebrow="Agent performance"
            intro="Give teams useful support around real conversations without losing the human context."
          >
            Coach Better Conversations.
          </SectionHeading>
          <div className="mx-auto mt-10 grid max-w-4xl gap-5 md:grid-cols-2">
            <GlassPanel className="p-7">
              <Headphones className="size-6 text-cc-violet" />
              <h3 className="mt-5 font-display text-xl font-semibold">Whisper Coaching</h3>
              <p className="mt-2 text-[14px] leading-6 text-cc-muted">
                Support agents during live conversations.
              </p>
            </GlassPanel>
            <GlassPanel className="p-7">
              <Play className="size-6 text-cc-violet" />
              <h3 className="mt-5 font-display text-xl font-semibold">Replay Coach</h3>
              <p className="mt-2 text-[14px] leading-6 text-cc-muted">
                Review completed conversations and improve future performance.
              </p>
            </GlassPanel>
          </div>
        </Section>

        <Section>
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
            <SectionHeading
              align="left"
              eyebrow="Implementation options"
              intro="Choose the level of platform access and implementation support that fits your operation."
            >
              Software When You Want It. Support When You Need It.
            </SectionHeading>
            <GlassPanel className="p-7 sm:p-9">
              <ul className="grid gap-4 sm:grid-cols-2">
                {[
                  "Platform access",
                  "Hosted Artemis environments",
                  "White-glove onboarding",
                  "Workflow configuration",
                  "Agent onboarding",
                  "Integration assistance",
                  "IT / technical support",
                ].map((item) => (
                  <li key={item} className="flex gap-3 text-[14px] text-cc-text/85">
                    <Check className="mt-0.5 size-4 shrink-0 text-cc-violet" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <a
                  href="#book-a-demo"
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-cc-violet-bright"
                >
                  Talk to Artemis <ArrowRight className="size-4" />
                </a>
              </div>
            </GlassPanel>
          </div>
        </Section>

        <Section className="border-y border-cc-border bg-cc-bg-2/60">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>Automation</Eyebrow>
              <h2 className="mt-3 font-display text-4xl font-semibold leading-tight">
                Keep Working the Opportunity After the Call.
              </h2>
              <p className="mt-5 text-[15px] leading-7 text-cc-muted">
                Configured Artemis workflows can carry context into SMS and email follow-up,
                appointments, tasks, dispositions, lead status, customer history, and the next
                action.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: MessageSquareText, label: "SMS follow-up" },
                { icon: Mail, label: "Email follow-up" },
                { icon: CalendarCheck, label: "Appointments" },
                { icon: Sparkles, label: "Next actions" },
              ].map(({ icon: Icon, label }) => (
                <GlassPanel key={label} className="p-5">
                  <Icon className="size-5 text-cc-violet" />
                  <p className="mt-5 text-[13px] font-semibold">{label}</p>
                </GlassPanel>
              ))}
            </div>
          </div>
        </Section>

        <Section>
          <SectionHeading eyebrow="Product demo">See Artemis in Action</SectionHeading>
          <div className="mx-auto mt-10 max-w-5xl">
            <VideoStage
              videoUrl={homepageDemo.videoUrl}
              placeholderTitle={homepageDemo.title}
              placeholderNote={homepageDemo.note}
              caption="A guided look at the connected Artemis sales platform."
            />
          </div>
        </Section>

        <section
          id="book-a-demo"
          className="relative overflow-hidden border-t border-cc-border py-20 sm:py-28"
        >
          <AmbientGlow />
          <Shell className="relative text-center">
            <Eyebrow>Bring the operation together</Eyebrow>
            <h2 className="mx-auto mt-4 max-w-4xl font-display text-4xl font-semibold tracking-tight sm:text-6xl">
              Build a Better Sales Operation.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-7 text-cc-muted">
              Bring your agents, AI, calls, follow-up, appointments, and customer workflows together
              with Artemis.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href="mailto:hello@myartemis.dev?subject=Artemis%20Demo"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] px-6 py-3 text-[14px] font-semibold text-white"
              >
                Book a Demo <ArrowRight className="size-4" />
              </a>
              <MarketingButton to="/login" secondary>
                Agent Login
              </MarketingButton>
            </div>
          </Shell>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
