import {
  BadgeCheck,
  Building2,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Database,
  Focus,
  Hammer,
  Home,
  MessageSquare,
  PhoneIncoming,
  Repeat2,
  Send,
  Sun,
  Timer,
  UserCheck,
  Users,
  Waves,
  Zap,
} from "lucide-react";

import type { LandingPageContent } from "../types";

/**
 * Content object for the /ai-appointment-setter SEO landing page.
 *
 * VIDEO: the appointment-setter demo video does not exist yet. When it is
 * produced, set `demo.videoUrl` below to the final MP4/HLS URL (or a path such
 * as "/assets/ai-appointment-setter-demo.mp4"). That single property swaps the
 * branded placeholder for a real <video> element with native accessible
 * controls — no component or page changes are required.
 */
export const aiAppointmentSetterPage: LandingPageContent = {
  path: "/ai-appointment-setter",
  heroVisual: "appointment",
  seo: {
    title: "AI Appointment Setter for Business | Artemis",
    description:
      "Use Artemis AI Appointment Setting to engage leads, qualify prospects, book appointments, automate follow-up, and keep your sales workflow organized.",
    ogTitle: "Artemis AI Appointment Setter — qualify leads and book appointments automatically",
    ogDescription:
      "Artemis AI appointment setting responds to leads, qualifies prospects, books appointments on connected calendars, and records the outcome for your sales team.",
  },

  hero: {
    eyebrow: "AI Appointment Setter",
    headlineLead: "Turn More Leads Into",
    headlineAccent: "Booked Appointments.",
    subheadline:
      "Your AI appointment setter can respond, qualify, schedule, and follow up — automatically.",
    body: "Artemis helps businesses engage leads faster, hold natural conversations, identify qualified opportunities, and schedule appointments directly into connected calendars without forcing your sales team to chase every inquiry manually.",
    primaryCta: { label: "Book a Demo", to: "#book-a-demo" },
    secondaryCta: { label: "See How It Works", href: "#how-it-works" },
    indicators: [
      { icon: Zap, label: "Instant Lead Response" },
      { icon: UserCheck, label: "AI Qualification" },
      { icon: CalendarCheck, label: "Calendar Booking" },
      { icon: Repeat2, label: "Automated Follow-Up" },
      { icon: Database, label: "CRM Updates" },
    ],
  },

  demo: {
    eyebrow: "See It In Action",
    heading: "Watch Artemis Book an Appointment",
    accent: "From Start to Finish",
    body: "See how an Artemis AI Appointment Setter can engage a new lead, ask qualification questions, identify the right next step, and place a qualified appointment directly onto the calendar.",
    bullets: [
      "Responds to a new inquiry as soon as it reaches Artemis",
      "Holds a natural conversation about what the prospect needs",
      "Asks your business-specific qualification questions",
      "Offers available times from a connected calendar",
      "Confirms the appointment and records the outcome",
      "Hands the assigned representative full conversation context",
    ],
    ctaLabel: "Book a Demo",
    // ⬇︎ Set this to the final video URL when the demo is produced.
    videoUrl: undefined,
    placeholderTitle: "AI Appointment Setter Demo",
    placeholderNote: "Demo video coming soon.",
    videoCaption: "Artemis AI appointment setting walkthrough — lead intake to booked appointment.",
  },

  primer: {
    id: "what-is-an-ai-appointment-setter",
    eyebrow: "The basics",
    heading: "What Is an AI Appointment Setter?",
    paragraphs: [
      "An AI appointment setter is software that can communicate with prospects, understand what they need, gather qualification information, and schedule appointments automatically. Instead of waiting for a salesperson to get to the inquiry, the conversation starts while the prospect is still interested.",
      "Unlike a basic scheduling link, an AI appointment setter can interact with a lead before the calendar step. It can answer questions, ask its own questions, determine whether a lead fits predefined criteria, identify urgency, understand scheduling preferences, offer available times, confirm the appointment, and record the interaction.",
      "Artemis combines that conversational layer with the rest of the sales workflow: dialer activity, customer records, calendars, configured workflows, and human agents working in the same cockpit. Appointment setting is one stage of a connected process — not a standalone calendar widget.",
    ],
    bulletsLabel: "What the conversational layer can handle",
    bullets: [
      "Answer questions the business has configured it to answer",
      "Ask qualification questions in a natural order",
      "Determine whether a lead fits predefined criteria",
      "Identify urgency and scheduling preferences",
      "Offer available appointment times",
      "Confirm the appointment and record what happened",
    ],
  },

  capabilities: {
    eyebrow: "Built to convert leads into appointments",
    heading: "What Artemis AI Appointment Setting Can Do",
    intro:
      "Six building blocks take an inquiry from first contact to a booked, documented appointment.",
    items: [
      {
        icon: Zap,
        title: "Respond to New Leads Quickly",
        body: "When a new inquiry reaches Artemis, configured workflows can begin immediately instead of waiting for a salesperson to manually review and call the lead.",
      },
      {
        icon: MessageSquare,
        title: "Have Real Conversations",
        body: "Use conversational AI to understand the prospect's request, answer supported questions, and gather important information naturally.",
      },
      {
        icon: UserCheck,
        title: "Qualify Before Booking",
        body: "Ask business-specific qualification questions before placing the prospect on a salesperson's calendar. Qualification criteria can vary by company and workflow.",
      },
      {
        icon: CalendarCheck,
        title: "Book Into Connected Calendars",
        body: "Offer available appointment times and place qualified appointments into the appropriate connected calendar.",
      },
      {
        icon: Send,
        title: "Follow Up Automatically",
        body: "Continue configured follow-up through supported communication channels when a prospect does not immediately schedule.",
      },
      {
        icon: Database,
        title: "Keep the CRM Updated",
        body: "Record outcomes, notes, dispositions, appointment details, and customer activity so human team members can see what happened.",
      },
    ],
  },

  benefits: {
    eyebrow: "Why Artemis",
    heading: "More Conversations. Better Follow-Up. More Opportunities to Book.",
    items: [
      {
        icon: Timer,
        title: "Faster Response",
        body: "Begin configured workflows quickly when a prospect expresses interest, instead of hours later.",
      },
      {
        icon: BadgeCheck,
        title: "Consistent Qualification",
        body: "Apply the business's qualification process consistently before booking anything.",
      },
      {
        icon: CalendarClock,
        title: "Less Manual Scheduling",
        body: "Reduce repetitive back-and-forth between prospects and sales teams.",
      },
      {
        icon: Focus,
        title: "Better Sales Focus",
        body: "Give human representatives more time to work with prospects who have reached the appropriate stage.",
      },
    ],
  },

  howItWorks: {
    eyebrow: "From inquiry to appointment",
    heading: "How Artemis AI Appointment Setting Works",
    intro:
      "Five stages take a raw inquiry to a scheduled appointment your sales team can walk into prepared.",
    steps: [
      {
        step: "Stage 01",
        title: "Lead Enters Artemis",
        body: "A prospect submits an inquiry, calls the business, or enters through a connected lead source.",
        icon: PhoneIncoming,
      },
      {
        step: "Stage 02",
        title: "AI Starts the Conversation",
        body: "Based on the configured workflow, the Artemis AI Agent can contact or respond to the prospect and determine why they are reaching out.",
        icon: MessageSquare,
      },
      {
        step: "Stage 03",
        title: "Artemis Qualifies the Opportunity",
        body: "The AI asks business-specific questions and collects the information needed to determine the appropriate next step.",
        icon: UserCheck,
      },
      {
        step: "Stage 04",
        title: "Appointment Is Scheduled",
        body: "When the prospect qualifies and wants to proceed, Artemis can present available times and schedule the appointment in a connected calendar.",
        icon: CalendarCheck,
      },
      {
        step: "Stage 05",
        title: "Sales Team Receives the Context",
        body: "The appointment, conversation outcome, qualification information, and notes are recorded so the assigned human representative understands the opportunity before the meeting.",
        icon: ClipboardList,
      },
    ],
  },

  narratives: [
    {
      id: "why-businesses-use-ai-appointment-setters",
      eyebrow: "The problem",
      heading: "Stop Losing Leads Between the Form and the Follow-Up",
      paragraphs: [
        "Most companies do not have a lead-generation problem — they have a lead-handling problem. Marketing spend produces inquiries, and then the process that decides whether those inquiries become appointments depends on who happened to be free, how many dials they had time for, and whether anyone remembered to try again.",
        "Artemis is designed to reduce those gaps with automation and connected workflows: a configured appointment-setting workflow can start while a prospect is still engaged, apply the same qualification questions every time, keep following up on the schedule you set, and write the result somewhere your team will actually see it.",
      ],
      bulletsLabel: "Where opportunities usually leak",
      bullets: [
        "Leads are contacted too slowly",
        "Salespeople spend too much time dialing unanswered numbers",
        "Inquiries arrive after hours and sit until morning",
        "Follow-up is inconsistent from rep to rep",
        "Scheduling takes several back-and-forth messages",
        "Salespeople receive poorly qualified appointments",
        "Call outcomes are not recorded consistently",
      ],
    },
  ],

  aiHuman: {
    eyebrow: "AI and your sales team",
    heading: "AI Handles the Repetition. Your Sales Team Handles the Opportunity.",
    paragraphs: [
      "Artemis is not intended to remove human sales teams from the process. The system is built so the repetitive early-stage work can run automatically, and the conversations that actually need a person get a person — with context.",
      "That division of labor is the point: an AI appointment setter earns its place by protecting your representatives' time, not by pretending every conversation should be handled by software.",
    ],
    aiLabel: "What the AI can handle",
    aiItems: [
      "Initial contact and response",
      "Routine, configured questions",
      "Qualification against your criteria",
      "Scheduling and confirmation",
      "Reminders",
      "Basic follow-up",
      "CRM and activity updates",
    ],
    humanLabel: "What your representatives focus on",
    humanItems: [
      "Complex conversations",
      "Relationship building",
      "Consultations and site visits",
      "Negotiation",
      "Closing",
      "Anything that needs human judgment",
    ],
    flow: ["AI Agent", "Qualified Appointment", "Human Salesperson"],
  },

  workflowNarratives: [
    {
      id: "dialer-integration",
      eyebrow: "Platform architecture",
      heading: "Appointment Setting Connected to Your Dialer",
      paragraphs: [
        "Appointment setting becomes far more useful when it lives in the same calling and customer workflow your human agents already use. Artemis was built as an agent cockpit on top of a real dialer platform, so AI conversations and human conversations can share one record of the customer.",
        "Depending on how your workflows are configured, Artemis can coordinate AI calling, inbound calls, human dialer activity, dispositions, lead status, call notes, assignments, customer history, appointments, and follow-up in one place — rather than an AI tool on one side and a phone system on the other.",
      ],
      bulletsLabel: "Coordinated in one workflow",
      bullets: [
        "AI-initiated calling and inbound call handling",
        "Human dialer activity in the same cockpit",
        "Dispositions and lead status",
        "Call notes and conversation summaries",
        "Assignment and routing to representatives",
        "Customer history, appointments, and follow-up",
      ],
    },
    {
      id: "inbound-use-case",
      eyebrow: "Inbound",
      heading: "Turn Inbound Calls Into Scheduled Opportunities",
      paragraphs: [
        "Consider a customer who calls after seeing an ad. Today that call often lands in a queue or on voicemail, and the outcome depends on whether anyone calls back in time.",
        "In a configured Artemis inbound workflow, the AI can answer the call, determine why the person is calling, collect the relevant information, answer the business questions it has been configured to answer, qualify the prospect, check appointment availability, schedule the next step, and record the outcome. This is an illustrative workflow rather than a universal guarantee — what the agent handles and where it escalates is something you configure.",
      ],
      bulletsLabel: "An illustrative inbound flow",
      bullets: [
        "Answer the call instead of routing to voicemail",
        "Determine the reason for the call",
        "Collect the relevant details",
        "Answer configured business questions",
        "Qualify against your criteria",
        "Check availability and schedule the next step",
        "Record the outcome on the customer record",
      ],
    },
    {
      id: "outbound-use-case",
      eyebrow: "Outbound follow-up",
      heading: "Follow Up With Leads Without Making Your Team Chase Every Inquiry",
      paragraphs: [
        "A prospect who has requested information can be placed into a configured follow-up workflow. Artemis can help initiate the appropriate contact, determine whether the prospect is still interested, ask qualification questions, identify the correct appointment type, schedule an available time, record the result, and surface qualified prospects to human representatives.",
        "These are configured, consent-aware workflows around leads that asked to hear from you — not indiscriminate dialing. Artemis provides the workflow tooling; the calling practices, contact policies, and regulatory obligations for your industry and region remain yours to define with your own advisors.",
      ],
      bulletsLabel: "A configured follow-up sequence",
      bullets: [
        "Initiate the appropriate contact workflow",
        "Confirm whether the prospect is still interested",
        "Ask qualification questions",
        "Identify the correct appointment type",
        "Schedule an available time",
        "Record the result and next action",
        "Surface qualified prospects to representatives",
      ],
    },
    {
      id: "calendar-experience",
      eyebrow: "Scheduling",
      heading: "Connect Conversations Directly to the Calendar",
      paragraphs: [
        "A strong appointment setter should not simply send someone a booking link and hope. Artemis can use what it learned in the conversation — service requested, location, timeline, appointment type — to determine the right scheduling step and work against connected calendar availability.",
        "Artemis includes its own calendar with availability rules and booked-appointment records, and two-way Google Calendar sync is in progress. Those are the calendar capabilities we describe today; anything else would be a connector on the roadmap rather than a claim.",
      ],
      bulletsLabel: "What that changes",
      bullets: [
        "Fewer scheduling exchanges with the prospect",
        "Immediate booking when it is appropriate",
        "Assignment to the correct representative",
        "Appointment context, not just a time slot",
        "One centralized activity history",
      ],
    },
    {
      id: "crm-context",
      eyebrow: "Customer context",
      heading: "Every Appointment Comes With Context",
      paragraphs: [
        "The value of an appointment depends on what your representative knows walking in. Artemis records the activity surrounding the appointment against the customer, so the meeting starts from information rather than from scratch.",
        "The goal is straightforward: the salesperson should receive more than a name and a calendar event. They should be able to see what happened before the appointment and why this prospect qualified.",
      ],
      bulletsLabel: "Attached to the customer record",
      bullets: [
        "Lead source",
        "Qualification answers",
        "Conversation summary",
        "Disposition",
        "Appointment date, time, and type",
        "Assigned representative",
        "Follow-up status",
        "Previous activity on the record",
      ],
    },
  ],

  useCases: {
    eyebrow: "Built for appointment-driven businesses",
    heading: "Where AI Appointment Setting Makes Sense",
    intro:
      "Appointment setting pays off wherever revenue depends on getting a qualified person onto a calendar quickly.",
    items: [
      {
        icon: Home,
        title: "Home Services",
        body: "Convert inquiries for estimates, consultations, inspections, and service calls into appointments.",
      },
      {
        icon: Hammer,
        title: "Contractors",
        body: "Qualify project inquiries and schedule estimates or consultations.",
      },
      {
        icon: Waves,
        title: "Pool & Outdoor Living",
        body: "Qualify homeowners and schedule design consultations or sales appointments.",
      },
      {
        icon: Sun,
        title: "Solar",
        body: "Engage inquiries, gather initial qualification information, and schedule consultations.",
      },
      {
        icon: Building2,
        title: "Real Estate",
        body: "Respond to buyer and seller inquiries and coordinate consultations or property-related appointments.",
      },
      {
        icon: Users,
        title: "Professional Services & Sales Teams",
        body: "Handle incoming inquiries, schedule qualified consultations, and automate repetitive early-stage outreach so representatives spend more time on qualified conversations.",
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
    heading: "AI Appointment Setting, Lead Qualification, and Scheduling in One Workflow",
    paragraphs: [
      "AI appointment setter software sits between lead generation and the sales conversation. Its job is narrow and measurable: reach the prospect while interest is high, find out whether they match the business's criteria, and get the qualified ones onto the right calendar with the right representative.",
      "What separates an automated appointment setter from a scheduling page is the conversation. A booking page waits. A conversational AI appointment booking workflow initiates contact, asks and answers questions, interprets what the prospect said, and only then moves to scheduling — which is also why automated lead qualification and appointment setting belong in the same system rather than two disconnected tools.",
    ],
    subsections: [
      {
        heading: "How AI qualification actually works",
        body: "You define the qualification criteria for your business — service type, location, timeline, budget range, decision-maker status. The AI lead appointment setter asks those questions conversationally, interprets the answers, and records whether the prospect met the bar and why. Nothing about the criteria is generic; a roofing company and a real-estate team qualify differently, and the workflow reflects that.",
      },
      {
        heading: "How voice AI fits into appointment setting",
        body: "Much of this work happens on the phone, which is why an AI phone appointment setter matters: prospects call, and calls get answered or they don't. Artemis runs the same appointment-setting workflow through voice, so an AI receptionist appointment booking scenario and a form follow-up end in the same place — a recorded, qualified appointment. If you want the telephony detail, read about the Artemis AI Voice Agent and how it handles inbound and outbound calls.",
      },
      {
        heading: "How calendars are involved",
        body: "AI appointment booking is only trustworthy when it writes to real availability. Artemis uses its own calendar with availability rules and appointment records today, with two-way Google Calendar sync in progress, so an AI scheduling assistant offers times that actually exist and assigns the appointment to the correct representative rather than dumping it into a shared inbox.",
      },
      {
        heading: "How a dialer fits into the workflow",
        body: "An AI sales appointment setter that cannot see dialer activity produces duplicate outreach and blind spots. Because Artemis is built on a real dialer platform, AI calling, human dialing, dispositions, notes, and lead status can share one customer timeline — the AI appointment setter for business is part of the calling operation instead of an add-on beside it.",
      },
      {
        heading: "How human salespeople work alongside the AI",
        body: "The handoff is the product. Repetitive early-stage work runs automatically; complex conversations, consultations, negotiation, and closing stay with people. When the representative opens the appointment, the qualification answers, conversation summary, disposition, and prior activity are already attached, so the meeting starts informed.",
      },
      {
        heading: "Which businesses use appointment setting, and how CRM updates occur",
        body: "Appointment-driven businesses benefit most: home services, contractors, pool and outdoor living, solar, real estate, and professional services. In each case the AI appointment setting workflow records outcomes, notes, dispositions, and appointment details in Artemis and exposes them through the Artemis REST API, so your systems can stay in sync. Direct third-party CRM connectors are on the roadmap.",
      },
    ],
    internalLink: {
      before: "Want the telephony side of this workflow? Read more about",
      label: "Artemis AI Voice Agents for inbound and outbound calling",
      to: "/ai-voice-agent",
      after: "— the same platform, focused on the conversation itself.",
    },
  },

  faq: {
    eyebrow: "FAQ",
    heading: "AI Appointment Setter Questions, Answered",
    items: [
      {
        q: "What is an AI appointment setter?",
        a: "An AI appointment setter is conversational software that can engage prospects, answer and ask questions, gather qualification information, and help schedule an appointment. Instead of only offering a calendar, it handles the conversation that determines whether an appointment makes sense.",
      },
      {
        q: "How is an AI appointment setter different from a scheduling link?",
        a: "A scheduling link generally waits for the prospect to choose a time on their own. An AI appointment setter can communicate with the lead before scheduling — clarifying what they need, applying your qualification criteria, and then helping determine the appropriate next step.",
      },
      {
        q: "Can an AI appointment setter make phone calls?",
        a: "Yes. Voice-enabled systems can support phone-based appointment-setting workflows when configured appropriately. Artemis runs on a real telephony platform, so outbound calling and inbound call handling are part of the same workflow rather than a separate tool.",
      },
      {
        q: "Can Artemis answer inbound calls and book appointments?",
        a: "Artemis integrates natively with VICIdial/Asterisk telephony and includes its own calendar with availability rules and appointment records, so inbound answering and appointment booking can be configured as one workflow. What the agent answers, qualifies, and books is defined per business during configuration.",
      },
      {
        q: "Can Artemis follow up with leads?",
        a: "Yes, through configured follow-up workflows. Follow-up calling runs on the Artemis telephony integration; other channels are enabled based on what has been configured and connected for your account, so we would rather scope that in a demo than overstate it here.",
      },
      {
        q: "Can the AI qualify leads before booking them?",
        a: "Yes. Qualification is based on business-defined questions and workflows — service type, location, timeline, budget range, decision-maker status, or whatever your process requires. The answers and the qualification result are recorded with the lead.",
      },
      {
        q: "Can Artemis connect to my calendar?",
        a: "Artemis includes its own calendar today, with availability rules, assignment, and booked-appointment records. Two-way Google Calendar sync is in progress. Other calendar connectors are not live yet; the Artemis REST API is available in the meantime.",
      },
      {
        q: "Can Artemis update my CRM after the appointment is booked?",
        a: "Artemis records outcomes, notes, dispositions, appointment details, and customer activity in its own records and exposes them through its REST API so your systems can stay in sync. Direct connectors for third-party CRM platforms are on the roadmap.",
      },
      {
        q: "Can a human salesperson take over?",
        a: "Yes. Artemis is an agent cockpit first, so a conversation or follow-up task can be handed to a human representative, and the transcript, notes, disposition, and appointment context stay attached to the customer record for the handoff.",
      },
      {
        q: "Does an AI appointment setter replace my sales team?",
        a: "No. Artemis is designed to automate repetitive early-stage work — initial contact, routine questions, qualification, scheduling, reminders, basic follow-up, and record updates — so your representatives spend their time on complex conversations, consultations, negotiation, and closing.",
      },
      {
        q: "Can an AI appointment setter work after business hours?",
        a: "Yes. When configured to do so, AI workflows can run outside normal staffing hours, so an inquiry that arrives at 9pm can be engaged instead of waiting until the next business day.",
      },
      {
        q: "How do I get started with Artemis?",
        a: "Book a demo. We review your current lead sources, phone workflow, calendar, and CRM process, configure an appointment-setting workflow around your qualification criteria, and start with a limited volume before expanding.",
      },
    ],
  },

  finalCta: {
    heading: "Ready to Turn More Leads Into Appointments?",
    body: "See how Artemis can combine conversational AI, appointment setting, dialer workflows, calendars, CRM activity, and your human sales team in one connected process.",
    ctaLabel: "Book Your Demo",
    ctaTo: "#book-a-demo",
    secondaryCta: { label: "Explore AI Voice Agents", to: "/ai-voice-agent" },
  },
};
