import {
  Code2,
  CloudCog,
  Smartphone,
  ShieldCheck,
  BrainCircuit,
  type LucideIcon,
} from "lucide-react";

export interface Service {
  slug: string;
  title: string;
  short: string;
  icon: LucideIcon;
  overview: string;
  capabilities: string[];
  technologies: string[];
  process: { step: string; detail: string }[];
  example: { name: string; result: string; projectSlug: string };
  timeline: string;
}

export const SERVICES: Service[] = [
  {
    slug: "custom-software-development",
    title: "Custom Software Development",
    short: "Tailored solutions built from the ground up to solve complex business challenges.",
    icon: Code2,
    overview:
      "We design and build bespoke platforms where off-the-shelf tools stop working — multi-tenant SaaS, internal operations tooling, billing engines, and API-first products that become the backbone of a business.",
    capabilities: [
      "Product discovery and technical architecture",
      "Multi-tenant SaaS platforms with role-based access",
      "API-first service layers and public REST/GraphQL surfaces",
      "Legacy system replacement and phased migrations",
      "Automated test suites and CI pipelines",
    ],
    technologies: ["TypeScript", "React", "Node.js", "PostgreSQL", "Supabase", "Redis", "Vitest"],
    process: [
      { step: "Discover", detail: "Two-week workshop mapping workflows, data model, and success metrics." },
      { step: "Architect", detail: "Service boundaries, schema, and API contract signed off before a line of UI." },
      { step: "Build", detail: "Two-week increments with a live staging environment from day one." },
      { step: "Harden", detail: "Load testing, security review, observability, and runbooks." },
      { step: "Operate", detail: "Ongoing iteration with SLA-backed support." },
    ],
    example: {
      name: "Artemis Design Portal",
      result: "Cut pool design turnaround from 9 days to 38 hours across 4 role-based dashboards.",
      projectSlug: "artemis-design-portal",
    },
    timeline: "8–16 weeks to first production release",
  },
  {
    slug: "cloud-devops-engineering",
    title: "Cloud & DevOps Engineering",
    short: "Scalable, secure, and reliable infrastructure designed for performance and growth.",
    icon: CloudCog,
    overview:
      "We turn fragile deploys into boring, repeatable ones. Infrastructure as code, edge delivery, observability, and cost controls that hold up when traffic multiplies.",
    capabilities: [
      "Infrastructure as code on AWS, GCP, and Vercel",
      "Containerization and orchestration with Docker",
      "CI/CD pipelines with automated rollback",
      "Observability: metrics, tracing, structured logging, alerting",
      "Cost optimization and capacity planning",
    ],
    technologies: ["AWS", "Google Cloud", "Vercel", "Docker", "GitHub Actions", "Terraform", "Cloudflare"],
    process: [
      { step: "Audit", detail: "Baseline reliability, deploy frequency, and monthly spend." },
      { step: "Codify", detail: "Every environment reproducible from a repository." },
      { step: "Automate", detail: "Pipelines with preview environments per pull request." },
      { step: "Observe", detail: "Dashboards and paging tied to real user impact." },
      { step: "Optimize", detail: "Quarterly reviews on latency and cost per request." },
    ],
    example: {
      name: "Northwind Commerce Edge",
      result: "P95 latency down 61% and infrastructure spend down 34% in one quarter.",
      projectSlug: "northwind-commerce-edge",
    },
    timeline: "4–10 weeks depending on estate size",
  },
  {
    slug: "web-mobile-applications",
    title: "Web & Mobile Applications",
    short: "Beautiful, high-performance apps that deliver seamless digital experiences.",
    icon: Smartphone,
    overview:
      "Interfaces engineered for speed and clarity — accessible design systems, sub-second navigation, and offline-tolerant mobile experiences that feel native.",
    capabilities: [
      "Design systems and component libraries",
      "Server-rendered React with edge caching",
      "Cross-platform mobile applications",
      "Accessibility to WCAG 2.2 AA",
      "Core Web Vitals performance engineering",
    ],
    technologies: ["React", "Next.js", "TanStack", "Tailwind CSS", "React Native", "Expo", "Vite"],
    process: [
      { step: "Frame", detail: "Journey mapping and content model before pixels." },
      { step: "System", detail: "Tokens, components, and motion rules established once." },
      { step: "Build", detail: "Route-level performance budgets enforced in CI." },
      { step: "Validate", detail: "Usability testing plus real-device performance runs." },
      { step: "Launch", detail: "Staged rollout with analytics and error tracking wired in." },
    ],
    example: {
      name: "Meridian Field Ops",
      result: "Field technicians completed 2.3x more jobs per day on the rebuilt mobile app.",
      projectSlug: "meridian-field-ops",
    },
    timeline: "6–14 weeks",
  },
  {
    slug: "cybersecurity-solutions",
    title: "Cybersecurity Solutions",
    short: "Protecting your digital assets with cutting-edge security and best practices.",
    icon: ShieldCheck,
    overview:
      "Security built into the delivery pipeline rather than bolted on at audit time: threat modeling, least-privilege data access, secrets hygiene, and continuous dependency scanning.",
    capabilities: [
      "Threat modeling and architecture review",
      "Row-level security and least-privilege data design",
      "SSO, MFA, and session hardening",
      "Dependency and container scanning in CI",
      "Incident response playbooks and tabletop exercises",
    ],
    technologies: ["OAuth 2.1", "OIDC", "SAML", "Postgres RLS", "Snyk", "Vault", "Cloudflare WAF"],
    process: [
      { step: "Model", detail: "Identify assets, actors, and realistic attack paths." },
      { step: "Remediate", detail: "Fix by category, not by individual finding." },
      { step: "Automate", detail: "Scanning and policy checks on every commit." },
      { step: "Verify", detail: "Independent penetration testing." },
      { step: "Rehearse", detail: "Practiced response before it is needed." },
    ],
    example: {
      name: "Cascade Health Records",
      result: "Passed HIPAA and SOC 2 Type II readiness with zero critical findings.",
      projectSlug: "cascade-health-records",
    },
    timeline: "3–8 weeks per engagement",
  },
  {
    slug: "ai-machine-learning",
    title: "AI & Machine Learning",
    short: "Intelligent solutions that turn data into insights and drive real-world results.",
    icon: BrainCircuit,
    overview:
      "Applied AI with guardrails: retrieval pipelines grounded in your own data, agentic workflows that call real tools, and evaluation harnesses so quality is measured rather than assumed.",
    capabilities: [
      "Retrieval-augmented generation over private data",
      "Agentic workflows and tool-calling services",
      "Voice agents and automated support triage",
      "Forecasting and classification models",
      "Evaluation harnesses and human-in-the-loop review",
    ],
    technologies: ["OpenAI", "Gemini", "LangGraph", "pgvector", "Python", "MCP", "Whisper"],
    process: [
      { step: "Scope", detail: "Pick a task with a measurable baseline." },
      { step: "Ground", detail: "Ingestion, chunking, and retrieval tuned to your corpus." },
      { step: "Evaluate", detail: "Golden datasets and regression scoring in CI." },
      { step: "Ship", detail: "Rate limits, cost caps, and fallbacks in production." },
      { step: "Improve", detail: "Feedback loops that raise accuracy over time." },
    ],
    example: {
      name: "Helios Support Copilot",
      result: "Deflected 47% of tier-one tickets with a 4.7/5 customer satisfaction score.",
      projectSlug: "helios-support-copilot",
    },
    timeline: "6–12 weeks to production pilot",
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);

export interface Project {
  slug: string;
  name: string;
  client: string;
  industry: string;
  category: string;
  stack: string[];
  summary: string;
  results: string[];
  challenge: string;
  approach: string[];
  featured: boolean;
}

export const PROJECT_CATEGORIES = [
  "All",
  "Website Development",
  "AI Automation",
  "Custom Software",
  "Mobile Applications",
  "Cloud Systems",
  "CRM Integrations",
  "API Development",
] as const;

export const PROJECTS: Project[] = [
  {
    slug: "artemis-design-portal",
    name: "Artemis Design Portal",
    client: "DIY Pool Schools",
    industry: "Construction Technology",
    category: "Custom Software",
    stack: ["TypeScript", "React", "TanStack Start", "PostgreSQL", "Supabase"],
    summary:
      "An API-first portal coordinating homeowners, designers, sales, and permit administrators through a single event-sourced pipeline.",
    results: [
      "Design turnaround cut from 9 days to 38 hours",
      "One-active-project claim rule removed queue collisions entirely",
      "Every business action exposed through a versioned REST API",
    ],
    challenge:
      "Four audiences shared one inbox-driven process. Nobody could answer where a project stood without three phone calls.",
    approach: [
      "Modeled the whole lifecycle as an immutable event timeline",
      "Built a service layer first, then wrapped it in REST and RPC surfaces",
      "Added a permit intelligence module reusing the same auth and timeline",
    ],
    featured: true,
  },
  {
    slug: "helios-support-copilot",
    name: "Helios Support Copilot",
    client: "Helios Utilities",
    industry: "Energy",
    category: "AI Automation",
    stack: ["Python", "OpenAI", "pgvector", "FastAPI", "React"],
    summary:
      "A grounded support copilot that reads 40,000 internal documents and drafts replies agents can send in one keystroke.",
    results: ["47% of tier-one tickets deflected", "First-response time down to 90 seconds", "4.7/5 satisfaction on AI-assisted replies"],
    challenge: "Agents spent more time searching policy PDFs than talking to customers.",
    approach: [
      "Built a retrieval pipeline with per-document access control",
      "Created a golden evaluation set scored on every deploy",
      "Kept a human approval step for any billing-related answer",
    ],
    featured: true,
  },
  {
    slug: "northwind-commerce-edge",
    name: "Northwind Commerce Edge",
    client: "Northwind Retail Group",
    industry: "E-commerce",
    category: "Cloud Systems",
    stack: ["AWS", "Cloudflare", "Terraform", "Next.js", "Redis"],
    summary: "Replatformed a monolithic storefront onto edge-rendered infrastructure ahead of a record holiday season.",
    results: ["P95 latency down 61%", "Infrastructure spend down 34%", "Zero downtime through Black Friday peak"],
    challenge: "Peak traffic caused 40-second page loads and a manual scaling scramble every campaign.",
    approach: [
      "Codified every environment in Terraform",
      "Moved product pages to edge rendering with stale-while-revalidate",
      "Added load testing to the release pipeline",
    ],
    featured: true,
  },
  {
    slug: "meridian-field-ops",
    name: "Meridian Field Ops",
    client: "Meridian Services",
    industry: "Field Services",
    category: "Mobile Applications",
    stack: ["React Native", "Expo", "Node.js", "PostgreSQL"],
    summary: "An offline-first mobile app for technicians working in buildings with no signal.",
    results: ["2.3x more jobs completed per technician per day", "Paper job sheets eliminated", "Sync conflicts reduced to under 0.2%"],
    challenge: "Technicians re-entered every job twice: once on paper, once in the office.",
    approach: [
      "Local-first data layer with deterministic conflict resolution",
      "Photo capture and signature flows built for gloved hands",
      "Dispatcher console rebuilt around live technician status",
    ],
    featured: false,
  },
  {
    slug: "atlas-crm-bridge",
    name: "Atlas CRM Bridge",
    client: "Atlas Home Group",
    industry: "Home Improvement",
    category: "CRM Integrations",
    stack: ["GoHighLevel", "Webhooks", "Node.js", "Meta Ads API"],
    summary: "A two-way sync between GoHighLevel, Meta lead ads, and an in-house quoting system.",
    results: ["Lead response time down to 4 minutes", "Duplicate contacts down 92%", "Attribution reporting accurate to the ad set"],
    challenge: "Leads arrived in three places and were followed up in none of them reliably.",
    approach: [
      "Idempotent webhook ingestion with signature verification",
      "Canonical contact record with deterministic merge rules",
      "Conversion events pushed back to Meta for optimization",
    ],
    featured: false,
  },
  {
    slug: "cascade-health-records",
    name: "Cascade Health Records",
    client: "Cascade Clinics",
    industry: "Healthcare",
    category: "Custom Software",
    stack: ["TypeScript", "PostgreSQL", "Postgres RLS", "AWS", "OIDC"],
    summary: "A patient record platform designed for least-privilege access from the first migration.",
    results: ["SOC 2 Type II readiness with zero critical findings", "Audit trail on every record read", "Clinician login time down to 6 seconds"],
    challenge: "A spreadsheet-based process with no audit trail and shared logins.",
    approach: [
      "Row-level security policies driving all data access",
      "SSO with hardware-key MFA for clinical staff",
      "Immutable access logging exposed to compliance officers",
    ],
    featured: false,
  },
  {
    slug: "lumen-marketing-site",
    name: "Lumen Marketing Platform",
    client: "Lumen Studio",
    industry: "Creative Agency",
    category: "Website Development",
    stack: ["React", "Vite", "Tailwind CSS", "Vercel", "Lovable"],
    summary: "A content-driven marketing site with a 98 Lighthouse score and editor-friendly publishing.",
    results: ["Organic traffic up 180% in six months", "98/100 Lighthouse performance", "Publishing time down from days to minutes"],
    challenge: "A slow templated site that marketing could not update without a developer.",
    approach: ["Structured content model with preview builds", "Image pipeline with responsive variants", "SEO and schema baked into every route"],
    featured: false,
  },
  {
    slug: "vertex-api-platform",
    name: "Vertex API Platform",
    client: "Vertex Logistics",
    industry: "Logistics",
    category: "API Development",
    stack: ["Node.js", "OpenAPI", "PostgreSQL", "Redis", "Docker"],
    summary: "A public partner API with generated SDKs, rate limiting, and a self-serve developer portal.",
    results: ["31 partners integrated in the first quarter", "Support tickets per integration down 70%", "Median API response 42ms"],
    challenge: "Every partner integration was a bespoke CSV pipeline maintained by hand.",
    approach: ["OpenAPI-first contract design", "Tiered rate limiting with transparent quotas", "Sandbox environment with seeded data"],
    featured: false,
  },
];

export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);

export interface TechCategory {
  name: string;
  items: { name: string; note: string; projectSlug: string }[];
}

export const TECH_CATEGORIES: TechCategory[] = [
  {
    name: "Frontend",
    items: [
      { name: "React", note: "Component architecture for every interface we ship.", projectSlug: "lumen-marketing-site" },
      { name: "Next.js", note: "Server rendering and edge caching for content-heavy sites.", projectSlug: "northwind-commerce-edge" },
      { name: "TypeScript", note: "End-to-end type safety from database to button.", projectSlug: "artemis-design-portal" },
      { name: "JavaScript", note: "Progressive enhancement where a framework is overkill.", projectSlug: "lumen-marketing-site" },
      { name: "Tailwind CSS", note: "Token-driven design systems without CSS drift.", projectSlug: "lumen-marketing-site" },
      { name: "HTML", note: "Semantic structure as the accessibility foundation.", projectSlug: "lumen-marketing-site" },
      { name: "CSS", note: "Modern layout, container queries, and motion control.", projectSlug: "lumen-marketing-site" },
    ],
  },
  {
    name: "Backend",
    items: [
      { name: "Node.js", note: "Service layers and API gateways at scale.", projectSlug: "vertex-api-platform" },
      { name: "Python", note: "Data pipelines, ML training, and inference services.", projectSlug: "helios-support-copilot" },
      { name: "PostgreSQL", note: "Relational core with row-level security policies.", projectSlug: "cascade-health-records" },
      { name: "Supabase", note: "Auth, storage, and Postgres with instant APIs.", projectSlug: "artemis-design-portal" },
      { name: "Firebase", note: "Realtime sync for lightweight mobile backends.", projectSlug: "meridian-field-ops" },
      { name: "REST APIs", note: "Versioned, documented, OpenAPI-first contracts.", projectSlug: "vertex-api-platform" },
      { name: "GraphQL", note: "Typed aggregation for complex client needs.", projectSlug: "vertex-api-platform" },
    ],
  },
  {
    name: "Cloud & DevOps",
    items: [
      { name: "AWS", note: "Primary cloud for regulated and high-volume workloads.", projectSlug: "northwind-commerce-edge" },
      { name: "Google Cloud", note: "Data warehousing and ML tooling.", projectSlug: "helios-support-copilot" },
      { name: "Vercel", note: "Edge delivery and preview deployments per pull request.", projectSlug: "lumen-marketing-site" },
      { name: "Docker", note: "Reproducible builds across every environment.", projectSlug: "vertex-api-platform" },
      { name: "GitHub", note: "Source of truth, reviews, and automation.", projectSlug: "artemis-design-portal" },
      { name: "CI/CD", note: "Automated tests, scans, and rollback on every merge.", projectSlug: "northwind-commerce-edge" },
    ],
  },
  {
    name: "Automation & CRM",
    items: [
      { name: "GoHighLevel", note: "Pipeline automation for sales-led businesses.", projectSlug: "atlas-crm-bridge" },
      { name: "Zapier", note: "Fast glue for low-volume internal workflows.", projectSlug: "atlas-crm-bridge" },
      { name: "Make", note: "Visual orchestration for branching processes.", projectSlug: "atlas-crm-bridge" },
      { name: "Webhooks", note: "Signed, idempotent event delivery both directions.", projectSlug: "artemis-design-portal" },
      { name: "API Integrations", note: "Canonical records instead of duplicated data.", projectSlug: "atlas-crm-bridge" },
    ],
  },
  {
    name: "AI",
    items: [
      { name: "OpenAI", note: "Reasoning, drafting, and structured extraction.", projectSlug: "helios-support-copilot" },
      { name: "AI Agents", note: "Tool-calling workflows with audit trails.", projectSlug: "helios-support-copilot" },
      { name: "Voice Agents", note: "Inbound call triage and appointment capture.", projectSlug: "helios-support-copilot" },
      { name: "Machine Learning", note: "Forecasting and classification on your own data.", projectSlug: "northwind-commerce-edge" },
      { name: "Automated Support", note: "Deflection with human escalation paths.", projectSlug: "helios-support-copilot" },
      { name: "Intelligent Workflows", note: "AI steps embedded in real business processes.", projectSlug: "artemis-design-portal" },
    ],
  },
  {
    name: "Marketing & Social",
    items: [
      { name: "Meta", note: "Lead ads wired directly into the CRM.", projectSlug: "atlas-crm-bridge" },
      { name: "Facebook", note: "Audience sync and offline conversion upload.", projectSlug: "atlas-crm-bridge" },
      { name: "Instagram", note: "Creative testing tied to pipeline outcomes.", projectSlug: "atlas-crm-bridge" },
      { name: "Conversion Tracking", note: "Server-side events for durable attribution.", projectSlug: "lumen-marketing-site" },
      { name: "Lead Generation", note: "Forms, routing, and speed-to-lead automation.", projectSlug: "atlas-crm-bridge" },
    ],
  },
  {
    name: "Development Platforms",
    items: [
      { name: "Lovable", note: "Rapid product prototyping to production apps.", projectSlug: "lumen-marketing-site" },
      { name: "Supabase", note: "Managed Postgres, auth, and storage.", projectSlug: "artemis-design-portal" },
      { name: "GitHub", note: "CI, reviews, and release automation.", projectSlug: "vertex-api-platform" },
      { name: "Vercel", note: "Preview environments for every branch.", projectSlug: "lumen-marketing-site" },
    ],
  },
];

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readingTime: string;
  category: string;
  author: string;
  body: string[];
}

export const POSTS: Post[] = [
  {
    slug: "shipping-ai-features-that-survive-production",
    title: "Shipping AI features that survive production",
    excerpt:
      "Demos are easy. Keeping an AI feature accurate at 10,000 requests a day takes evaluation harnesses, cost caps, and a human escape hatch.",
    date: "2026-02-04",
    readingTime: "7 min",
    category: "AI",
    author: "Dana Okonkwo",
    body: [
      "Most AI features die between the demo and the second week of production. The demo ran on three hand-picked inputs; production runs on the messy long tail, and nobody set up a way to notice quality slipping.",
      "We start every AI engagement by building the evaluation harness before the feature. A golden dataset of fifty real cases, scored automatically on every deploy, turns 'it feels worse' into a number a team can act on.",
      "Second, cost and latency are product constraints, not infrastructure details. We set a per-request token ceiling and a hard timeout, then design the fallback path — usually a cached answer or a deterministic template — so a slow model never becomes a broken page.",
      "Third, every AI action that touches money, health, or legal text keeps a human approval step. Deflection rates matter less than the trust you keep.",
    ],
  },
  {
    slug: "api-first-is-a-team-decision",
    title: "API-first is a team decision, not an architecture diagram",
    excerpt:
      "When the API is the product boundary, your frontend, mobile app, partner integrations, and future AI agents all get the same guarantees.",
    date: "2026-01-21",
    readingTime: "6 min",
    category: "Architecture",
    author: "Marcus Reyes",
    body: [
      "API-first sounds like a technical choice. In practice it is a decision about who is allowed to bypass the rules. If the web app can reach the database directly, every business rule eventually gets duplicated — and one copy will be wrong.",
      "We keep business logic in service classes that know nothing about HTTP. REST endpoints, RPC calls from the console, scheduled jobs, and later an MCP server for AI agents are all thin adapters over the same services.",
      "The payoff shows up the first time a partner asks for an integration. There is nothing to build: the capability already exists, documented in the OpenAPI spec, with the same permission checks the UI uses.",
    ],
  },
  {
    slug: "the-cost-of-a-slow-deploy",
    title: "The real cost of a slow deploy",
    excerpt: "Teams that deploy twice a day fix problems differently from teams that deploy twice a month. Here is how we close that gap.",
    date: "2026-01-08",
    readingTime: "5 min",
    category: "DevOps",
    author: "Priya Anand",
    body: [
      "A thirty-minute deploy does not cost thirty minutes. It costs the batching of changes, the fear of shipping on Friday, and the hour of forensic work when ten changes go out together and one of them breaks checkout.",
      "The fix is unglamorous: reproducible environments in code, a pipeline that runs the same steps locally and remotely, preview deployments per pull request, and one-command rollback.",
      "Once deploys are boring, everything downstream improves. Incidents shrink because changesets shrink. Reviews get sharper because the diff is small enough to read.",
    ],
  },
  {
    slug: "designing-for-permit-chaos",
    title: "Designing software for permit chaos",
    excerpt: "Every jurisdiction has its own rules, fees, and inspection order. Configurable templates beat hard-coded workflows every time.",
    date: "2025-12-12",
    readingTime: "8 min",
    category: "Product",
    author: "Dana Okonkwo",
    body: [
      "Building permit software teaches humility. The moment you hard-code an inspection sequence, a county adds a pre-pour check and your model is wrong.",
      "We modeled jurisdictions as templates: required documents, fee categories, and an ordered inspection list that a project can override. The pipeline stages stay standard; the contents flex.",
      "The result is a dashboard that answers one question well — what needs a human today — instead of twelve dashboards nobody opens.",
    ],
  },
];

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);

export const OPEN_ROLES = [
  {
    title: "Senior Full-Stack Engineer",
    location: "Orlando, FL or Remote (US)",
    type: "Full-time",
    detail: "TypeScript, React, and Postgres. You will own features from schema to interface.",
  },
  {
    title: "AI Engineer",
    location: "Remote (US)",
    type: "Full-time",
    detail: "Retrieval pipelines, agent tooling, and the evaluation harnesses that keep them honest.",
  },
  {
    title: "Cloud & Platform Engineer",
    location: "Orlando, FL",
    type: "Full-time",
    detail: "Terraform, containers, CI/CD, and observability across AWS and Vercel.",
  },
  {
    title: "Product Designer",
    location: "Remote (US)",
    type: "Contract to hire",
    detail: "Design systems for dense, data-heavy enterprise interfaces.",
  },
] as const;

export const STATS = [
  { value: 10, suffix: "+", label: "Years Experience" },
  { value: 150, suffix: "+", label: "Projects Delivered" },
  { value: 50, suffix: "+", label: "Experts" },
  { value: 99, suffix: "%", label: "Client Satisfaction" },
] as const;
