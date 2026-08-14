import {
  BadgeCheck,
  BarChart3,
  BrainCircuit,
  CalendarCheck,
  Clock,
  Database,
  Gauge,
  HeartHandshake,
  MessageSquare,
  PhoneCall,
  PhoneForwarded,
  Plug,
  Repeat2,
  Send,
  Settings2,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
  Workflow,
} from "lucide-react";

import type { LandingPageContent } from "../types";

export const aiVoiceAgentPage: LandingPageContent = {
  path: "/ai-voice-agent",
  seo: {
    title: "AI Voice Agent for Business | Artemis",
    description:
      "Automate calls, qualify leads, book appointments, follow up with prospects, and update your CRM with Artemis AI Voice Agents.",
    ogTitle: "Artemis AI Voice Agent — AI phone agent for calls, leads, and appointments",
    ogDescription:
      "Artemis AI Voice Agents answer and place calls, qualify leads, book appointments, and keep your CRM updated 24/7.",
  },

  hero: {
    eyebrow: "AI Voice Agent Platform",
    headlineLead: "Meet Your AI",
    headlineAccent: "Voice Agent.",
    subheadline: "Intelligent conversations. Real results.",
    body: "Artemis AI Voice Agents answer calls, qualify leads, book appointments, follow up with prospects, and keep your CRM updated — 24/7.",
    primaryCta: { label: "Book a Demo", to: "#book-a-demo" },
    secondaryCta: { label: "See How It Works", href: "#how-it-works" },
    indicators: [
      { icon: Clock, label: "24/7 Availability" },
      { icon: MessageSquare, label: "Human-Like Conversations" },
      { icon: PhoneCall, label: "No Missed Calls" },
      { icon: Repeat2, label: "Automated Follow-Up" },
      { icon: Database, label: "CRM Integration" },
    ],
  },

  demo: {
    eyebrow: "On the air",
    heading: "See Artemis AI Voice Agent",
    accent: "in Action",
    body: "Watch an Artemis AI phone agent take a call from first ring to booked appointment, then hand a clean record back to your team.",
    bullets: [
      "Answers real inbound calls and places outbound calls",
      "Speaks naturally, with interruption-aware conversation flow",
      "Qualifies prospects against your criteria",
      "Schedules appointments on connected calendars",
      "Updates customer records, notes, and dispositions",
      "Triggers follow-up automatically when a prospect goes quiet",
    ],
    ctaLabel: "Watch Demo",
  },

  capabilities: {
    eyebrow: "Powerful capabilities",
    heading: "What Your Artemis AI Voice Agent Can Do",
    intro:
      "One conversational AI layer across inbound and outbound calling — built on the same Artemis cockpit your human agents already use.",
    items: [
      {
        icon: PhoneCall,
        title: "Answer Every Call",
        body: "Handle inbound calls around the clock so opportunities aren't lost when your team is unavailable.",
      },
      {
        icon: UserCheck,
        title: "Qualify Leads",
        body: "Ask intelligent questions and identify serious prospects automatically.",
      },
      {
        icon: CalendarCheck,
        title: "Book Appointments",
        body: "Schedule qualified prospects directly into connected calendars.",
      },
      {
        icon: Send,
        title: "Follow Up Instantly",
        body: "Trigger automated voice, SMS, and email follow-up workflows.",
      },
      {
        icon: Database,
        title: "Update Your CRM",
        body: "Log conversations, outcomes, appointments, notes, and customer activity.",
      },
      {
        icon: TrendingUp,
        title: "Drive More Revenue",
        body: "Turn more inquiries into conversations, appointments, and closed business.",
      },
    ],
  },

  benefits: {
    eyebrow: "Built for businesses that want to grow",
    heading: "Scale Conversations Without Scaling Headcount",
    items: [
      {
        icon: Clock,
        title: "Save Time",
        body: "Automate repetitive conversations so human teams can focus on high-value opportunities.",
      },
      {
        icon: Wallet,
        title: "Reduce Costs",
        body: "Handle more customer communication without continually expanding phone staff.",
      },
      {
        icon: Gauge,
        title: "Scale Effortlessly",
        body: "Increase call capacity without sacrificing response time.",
      },
      {
        icon: HeartHandshake,
        title: "Deliver Better Customer Experiences",
        body: "Provide fast, consistent, intelligent responses around the clock.",
      },
    ],
  },

  howItWorks: {
    eyebrow: "How it works",
    heading: "How Artemis AI Voice Agents Work",
    intro:
      "Four stages take an AI calling agent from setup to a fully closed loop with your systems.",
    steps: [
      {
        step: "Stage 01",
        title: "Connect Your Business",
        body: "Connect phone numbers, calendars, CRM systems, workflows, and business information.",
        icon: Plug,
      },
      {
        step: "Stage 02",
        title: "Train Your AI Agent",
        body: "Configure the agent around your business, services, qualification criteria, FAQs, and sales process.",
        icon: BrainCircuit,
      },
      {
        step: "Stage 03",
        title: "Let Artemis Handle Conversations",
        body: "Artemis answers or places calls, communicates naturally, qualifies prospects, and determines the appropriate next action.",
        icon: PhoneForwarded,
      },
      {
        step: "Stage 04",
        title: "Automatically Update Your Systems",
        body: "Appointments, notes, dispositions, follow-ups, and customer information flow back into Artemis and connected platforms.",
        icon: Workflow,
      },
    ],
  },

  integrations: {
    eyebrow: "Seamless integrations",
    heading: "Works With the Tools You Already Use",
    intro:
      "Artemis is API-first. Below is an honest view of what is live today and what is on the roadmap.",
    items: [
      {
        name: "VICIdial / Asterisk",
        status: "Live",
        detail:
          "Native telephony integration: agent sessions, campaigns, dispositions, and call logging.",
      },
      {
        name: "Artemis Calendar",
        status: "Live",
        detail: "Built-in scheduling with availability rules and booked-appointment records.",
      },
      {
        name: "Artemis REST API",
        status: "Live",
        detail: "Programmatic access so internal systems can read and write Artemis data.",
      },
      {
        name: "Google Maps & Street View",
        status: "Live",
        detail: "Address validation and property context during a live conversation.",
      },
      {
        name: "Google Calendar",
        status: "In progress",
        detail: "Two-way appointment sync with agent and team calendars.",
      },
      {
        name: "External CRMs",
        status: "Planned",
        detail: "Direct connectors for common CRM platforms, in addition to the Artemis API.",
      },
    ],
  },

  seoContent: {
    heading: "AI Voice Agents for Calls, Lead Qualification, and Appointment Setting",
    paragraphs: [
      "An AI voice agent is software that holds a real spoken conversation on the phone. It answers inbound calls, places outbound calls, understands what the caller wants, asks the questions a trained representative would ask, and then takes action — booking an appointment, routing the call, or recording the outcome.",
      "Artemis runs AI voice agents on top of the same cockpit our human agents use. That matters: the AI phone agent isn't a separate silo bolted onto your phone system. It shares the same call records, dispositions, notes, calendar, and reporting, so a conversation handled by AI looks and behaves like any other conversation in your business.",
    ],
    subsections: [
      {
        heading: "AI receptionist for inbound calls",
        body: "Used as an AI receptionist, Artemis answers on the first ring, greets the caller in your brand's voice, answers common questions, and captures the details your team needs. Callers stop hitting voicemail after hours, and your staff stops losing focus to interruptions.",
      },
      {
        heading: "AI appointment setter and lead qualification",
        body: "For automated lead qualification, the agent works from criteria you define — service type, location, timeline, budget range, decision maker. Prospects that meet the bar are offered live availability and booked as an AI appointment setter would; the rest are recorded with a clear reason so nobody guesses.",
      },
      {
        heading: "AI sales agent for outbound calling",
        body: "As an AI sales agent, Artemis places outbound calls to new inquiries, aged leads, and follow-up lists. Because AI call automation runs continuously, speed-to-lead stops depending on whether someone happened to be free when the form was submitted.",
      },
      {
        heading: "Conversational AI for business, with humans in the loop",
        body: "Conversational AI is most credible when escalation is easy. Artemis is designed to hand a live call or a follow-up task to a person when the conversation needs judgment, and to leave a full transcript and disposition behind so the handoff has context.",
      },
    ],
  },

  faq: {
    eyebrow: "FAQ",
    heading: "AI Voice Agent Questions, Answered",
    items: [
      {
        q: "What is an AI voice agent?",
        a: "An AI voice agent is software that speaks with callers on the phone in natural language. It understands what the caller needs, responds conversationally, and then takes an action such as booking an appointment, qualifying the lead, or recording the outcome.",
      },
      {
        q: "How does an AI voice agent work?",
        a: "Speech is transcribed in real time, a language model decides how to respond based on the instructions and business information you configured, and the reply is spoken back with synthesized voice. Alongside the conversation, the agent writes notes, dispositions, and appointments into your systems.",
      },
      {
        q: "Can an AI voice agent answer inbound calls?",
        a: "Yes. Artemis can answer inbound calls as an AI receptionist — around the clock, including nights and weekends — and escalate to a human when the conversation calls for it.",
      },
      {
        q: "Can Artemis AI Voice Agents make outbound calls?",
        a: "Yes. Artemis places outbound calls for new inquiries, follow-up lists, and campaign dialing through its telephony integration.",
      },
      {
        q: "Can Artemis qualify leads?",
        a: "Yes. You define the qualification criteria for your business and the agent asks those questions during the call, then records whether the prospect qualified and why.",
      },
      {
        q: "Can Artemis book appointments?",
        a: "Yes. Qualified prospects are offered real availability and booked into a connected calendar during the call, with the appointment recorded on the customer's timeline.",
      },
      {
        q: "Can Artemis update my CRM?",
        a: "Artemis logs every conversation, outcome, note, and appointment in its own records, and exposes them through its REST API so your systems stay in sync. Direct connectors for third-party CRM platforms are on the roadmap.",
      },
      {
        q: "Can an AI voice agent work 24/7?",
        a: "Yes. The agent has no shift limits, so calls placed outside business hours are answered instead of going to voicemail.",
      },
      {
        q: "Does Artemis integrate with my existing software?",
        a: "Artemis integrates natively with VICIdial/Asterisk telephony and its own calendar, and it is API-first, so other platforms can be connected through the Artemis REST API. See the integrations section above for current status.",
      },
      {
        q: "How do I get started with an Artemis AI Voice Agent?",
        a: "Book a demo. We review your call flow, configure an agent around your services and qualification criteria, connect your numbers and calendar, and start with a limited call volume before expanding.",
      },
    ],
  },

  finalCta: {
    heading: "Ready to Put Your AI Voice Agent to Work?",
    body: "Book a demo and see how Artemis can transform the way your business handles conversations, leads, appointments, and follow-up.",
    ctaLabel: "Book Your Demo",
    ctaTo: "#book-a-demo",
  },
};

/** Icons referenced only for future page variants; keeps the palette consistent. */
export const SHARED_ICONS = { Sparkles, BadgeCheck, BarChart3, Settings2 };
