import satellite from "@/assets/satellite.jpg";
import frontExterior from "@/assets/front-exterior.jpg";
import backyard from "@/assets/backyard.jpg";

export const JOURNEY_STAGES = [
  "Lead",
  "Contacted",
  "Qualified",
  "Appointment",
  "Proposal",
  "Sold",
] as const;
export type JourneyStage = (typeof JOURNEY_STAGES)[number];

export const DISPOSITIONS = [
  "Qualified",
  "Appointment Set",
  "Follow Up",
  "Not Interested",
  "Voicemail",
  "Wrong Number",
] as const;
export type Disposition = (typeof DISPOSITIONS)[number];

export const DISPOSITION_STAGE: Partial<Record<Disposition, JourneyStage>> = {
  Qualified: "Qualified",
  "Appointment Set": "Appointment",
  "Follow Up": "Contacted",
};

export const DIALING_MODES = [
  "Manual Dial",
  "Preview Dial",
  "Progressive Dial",
  "Power Dialer",
] as const;
export type DialingMode = (typeof DIALING_MODES)[number];

export type TimelineKind = "call" | "sms" | "email" | "disposition" | "appointment" | "note";

export type TimelineEvent = {
  id: string;
  kind: TimelineKind;
  title: string;
  detail: string;
  at: string;
};

export type Note = {
  id: string;
  body: string;
  author: string;
  at: string;
};

export type PropertyIntel = {
  lotSize: string;
  livingArea: string;
  yearBuilt: string;
  roofType: string;
  hoa: string;
  estimatedValue: string;
};

export type Lead = {
  id: string;
  name: string;
  phone: string;
  altPhone: string;
  email: string;
  city: string;
  state: string;
  address: string;
  addressQuery: string;
  list: string;
  source: string;
  owner: string;
  score: number;
  rank: string;
  attempt: number;
  lastContact: string;
  bestTime: string;
  timezone: string;
  stage: JourneyStage;
  tags: string[];
  property: PropertyIntel;
  views: { id: string; label: string; src: string }[];
};

export const PROPERTY_VIEWS = [
  { id: "satellite", label: "Satellite", src: satellite },
  { id: "front", label: "Front Exterior", src: frontExterior },
  { id: "backyard", label: "Backyard", src: backyard },
  { id: "pool", label: "Pool", src: backyard },
  { id: "parcel", label: "Parcel", src: satellite },
  { id: "document", label: "Document", src: frontExterior },
];

/** Fallback demonstration property used whenever a lead has no valid address. */
export const DEFAULT_DEMO_ADDRESS = "15327 Sandfield Loop, Windermere, FL 34786";

export const LEADS: Lead[] = [
  {
    id: "lead-james-carter",
    name: "James Carter",
    phone: "(602) 555-0184",
    altPhone: "(602) 555-0117",
    email: "james.carter@demomail.com",
    city: "Windermere",
    state: "FL",
    address: "15327 Sandfield Loop, Windermere, FL 34786",
    addressQuery: "15327 Sandfield Loop, Windermere, FL 34786",
    list: "AZ Solar / Roof — Tier 1",
    source: "Paid Search — Demo",
    owner: "Marcus Reed",
    score: 84,
    rank: "A2",
    attempt: 3,
    lastContact: "Apr 12 · 2 days ago",
    bestTime: "Weekdays 5:30 – 7:00 PM MST",
    timezone: "MST (UTC−7)",
    stage: "Contacted",
    tags: ["Homeowner", "Pool on site", "High intent"],
    property: {
      lotSize: "9,148 sq ft",
      livingArea: "2,410 sq ft",
      yearBuilt: "2004",
      roofType: "Concrete tile",
      hoa: "Yes — Westview Community",
      estimatedValue: "$612,400",
    },
    views: PROPERTY_VIEWS,
  },
  {
    id: "lead-dana-whitfield",
    name: "Dana Whitfield",
    phone: "(480) 555-0143",
    altPhone: "(480) 555-0190",
    email: "dana.whitfield@demomail.com",
    city: "Mesa",
    state: "AZ",
    address: "455 E Main St, Mesa, AZ 85201",
    addressQuery: "455 E Main St, Mesa, AZ 85201",
    list: "AZ Solar / Roof — Tier 1",
    source: "Referral — Demo",
    owner: "Marcus Reed",
    score: 71,
    rank: "B1",
    attempt: 1,
    lastContact: "Apr 9 · 5 days ago",
    bestTime: "Weekdays 12:00 – 1:30 PM MST",
    timezone: "MST (UTC−7)",
    stage: "Lead",
    tags: ["Homeowner", "Roof age 18y"],
    property: {
      lotSize: "7,620 sq ft",
      livingArea: "1,880 sq ft",
      yearBuilt: "1998",
      roofType: "Asphalt shingle",
      hoa: "No",
      estimatedValue: "$438,900",
    },
    views: PROPERTY_VIEWS,
  },
  {
    id: "lead-luis-ortega",
    name: "Luis Ortega",
    phone: "(623) 555-0126",
    altPhone: "(623) 555-0161",
    email: "luis.ortega@demomail.com",
    city: "Glendale",
    state: "AZ",
    address: "5850 W Glendale Ave, Glendale, AZ 85301",
    addressQuery: "5850 W Glendale Ave, Glendale, AZ 85301",
    list: "AZ Solar / Roof — Tier 2",
    source: "Inbound Call — Demo",
    owner: "Marcus Reed",
    score: 62,
    rank: "B3",
    attempt: 2,
    lastContact: "Apr 4 · 10 days ago",
    bestTime: "Saturdays 9:00 – 11:00 AM MST",
    timezone: "MST (UTC−7)",
    stage: "Lead",
    tags: ["Homeowner", "Financing interest"],
    property: {
      lotSize: "6,970 sq ft",
      livingArea: "1,640 sq ft",
      yearBuilt: "1991",
      roofType: "Clay tile",
      hoa: "No",
      estimatedValue: "$372,150",
    },
    views: PROPERTY_VIEWS,
  },
];

export const AGENT = {
  name: "Marcus Reed",
  role: "Senior Sales Agent",
  status: "Ready",
  extension: "1042",
  campaign: "AZ Solar / Roof — Spring",
};

export const TRANSFER_TARGETS = [
  { id: "t1", label: "Alicia Nunez", detail: "Senior Closer · Available" },
  { id: "t2", label: "Devon Pratt", detail: "Field Rep · Available" },
  { id: "t3", label: "Sales Manager Desk", detail: "Department · 2 waiting" },
  { id: "t4", label: "Finance & Approvals", detail: "Department · Available" },
  { id: "t5", label: "Customer Care", detail: "Department · Available" },
];

export const PARTICIPANTS = [
  { id: "p1", label: "Alicia Nunez", detail: "Senior Closer" },
  { id: "p2", label: "Spanish Interpreter", detail: "Language line" },
  { id: "p3", label: "Sarah Carter", detail: "Co-owner on file" },
  { id: "p4", label: "Finance Specialist", detail: "Approvals desk" },
];

export const DEMO_TRANSCRIPT: { speaker: "Agent" | "Customer"; text: string }[] = [
  {
    speaker: "Agent",
    text: "Hi James, this is Marcus with Artemis Home Energy — is now a decent time?",
  },
  { speaker: "Customer", text: "Sure, I've got a couple of minutes." },
  {
    speaker: "Agent",
    text: "Appreciate it. I'm calling about the roof and energy review you requested for the Washington Street property.",
  },
  { speaker: "Customer", text: "Right, I filled something out a while back." },
  {
    speaker: "Agent",
    text: "Exactly. Our records show a concrete tile roof from 2004 and about 2,400 square feet of conditioned space.",
  },
  {
    speaker: "Customer",
    text: "That sounds about right. Honestly though, I'm not interested right now.",
  },
  {
    speaker: "Agent",
    text: "Totally fair — most homeowners say that before they see the numbers. Can I share what neighbors on your block are saving?",
  },
  { speaker: "Customer", text: "How much are we talking about?" },
  {
    speaker: "Agent",
    text: "Homes your size in Westview are averaging $180 to $240 off the monthly utility bill, with no upfront cost.",
  },
  { speaker: "Customer", text: "That's more than I expected. What would the next step look like?" },
  {
    speaker: "Agent",
    text: "A 30-minute on-site assessment. Devon covers your territory — would Thursday evening work?",
  },
  { speaker: "Customer", text: "Thursday after 5:30 could work." },
];

export const AI_SUGGESTION = {
  trigger: "“I'm not interested right now.”",
  confidence: 92,
  label: "Objection detected — soft dismissal",
  response:
    "Totally fair, James — most homeowners tell me that before they've seen actual numbers for their block. If I can show you what your neighbors on Westview are saving each month, would you give me ninety seconds?",
  alternatives: [
    {
      id: "cost",
      angle: "Cost savings",
      text: "I understand. Just so you have the number: homes your size are averaging $180–$240 a month in savings with zero upfront cost. Worth ninety seconds?",
    },
    {
      id: "trust",
      angle: "Trust / credibility",
      text: "Makes sense. We've completed 340 installs in Maricopa County and we're the referred provider for your HOA — I can send verified reviews before we go further.",
    },
    {
      id: "timing",
      angle: "Timing",
      text: "No problem at all. Most people aren't ready today — the reason I called now is the utility rate change on May 1st, which locks your baseline rate.",
    },
    {
      id: "financing",
      angle: "Financing",
      text: "Fair enough. If budget is the concern, we have $0-down options at a fixed monthly payment that's usually below your current bill.",
    },
  ],
};

export const AI_SUMMARY = {
  sentiment: "Warming — Positive",
  interests: ["Monthly utility savings", "Neighborhood proof points", "No upfront cost"],
  objections: ["Not interested right now", "Wants to see real numbers before committing"],
  nextStep: "Book on-site assessment with Devon Pratt (territory rep)",
  bestTime: "Thursday after 5:30 PM MST",
  overview:
    "James Carter engaged after an initial soft dismissal. Once neighborhood savings figures were introduced he asked about next steps and volunteered a Thursday evening window. Property data on file matches his description, so qualification is complete.",
  needs: [
    "Reduce a $310 average monthly utility bill",
    "Avoid upfront capital outlay",
    "Confirmation that the tile roof can be worked without damage",
  ],
  recommendedAction:
    "Set the Thursday 5:30 PM assessment while intent is high, then send the savings one-pager and HOA reference list by email within the hour.",
  followUpPlan: [
    "Immediate: confirmation SMS with appointment window and rep name",
    "Within 1 hour: email savings breakdown and HOA references",
    "24 hours before: reminder SMS with reschedule link",
  ],
  appointmentOutcome:
    "Expect a same-visit proposal presentation; Devon carries the tile-roof mounting spec sheet.",
  suggestedMessage:
    "Hi James — Marcus with Artemis. You're set for Thursday at 5:30 PM with Devon, our Westview territory rep. I'll email the savings breakdown for homes your size shortly. Reply here if anything changes.",
};

export const DEMO_TIMELINE: TimelineEvent[] = [
  {
    id: "d1",
    kind: "call",
    title: "Call Connected",
    detail: "Outbound · 4m 18s · Recorded",
    at: "Apr 12 · 5:34 PM",
  },
  {
    id: "d2",
    kind: "sms",
    title: "SMS Sent",
    detail: "Savings summary link delivered",
    at: "Apr 12 · 5:41 PM",
  },
  {
    id: "d3",
    kind: "email",
    title: "Email Sent",
    detail: "Westview neighborhood report",
    at: "Apr 12 · 5:44 PM",
  },
  {
    id: "d4",
    kind: "disposition",
    title: "Call Disposition",
    detail: "Follow Up — callback requested",
    at: "Apr 12 · 5:46 PM",
  },
];

export const FULL_REPORT = {
  overview: [
    ["Property type", "Single-family detached"],
    ["Stories", "1"],
    ["Bedrooms / Baths", "4 / 2.5"],
    ["Living area", "2,410 sq ft"],
    ["Garage", "2-car attached"],
    ["Pool", "In-ground, visible in imagery"],
  ],
  ownership: [
    ["Owner of record", "Carter, James R."],
    ["Ownership type", "Owner-occupied"],
    ["Purchase date", "Jun 2016"],
    ["Purchase price", "$389,000"],
    ["Mortgage status", "Active — conventional"],
  ],
  parcel: [
    ["APN", "112-45-6789 (demo)"],
    ["Lot size", "9,148 sq ft"],
    ["Zoning", "R1-6 Residential"],
    ["Subdivision", "Westview Community"],
    ["County", "Maricopa"],
  ],
  roof: [
    ["Material", "Concrete tile"],
    ["Approx. age", "21 years"],
    ["Pitch", "4:12"],
    ["Condition (imagery)", "Fair — minor discoloration"],
    ["Obstructions", "2 vents, 1 skylight"],
  ],
  solar: [
    ["Usable roof area", "1,180 sq ft"],
    ["Azimuth", "South / south-west"],
    ["Annual shading", "Low (7%)"],
    ["Suitability score", "88 / 100"],
    ["Est. system size", "8.4 kW"],
  ],
  valuation: [
    ["Estimated value", "$612,400"],
    ["Value range", "$588,000 – $641,000"],
    ["Last assessed", "$524,300 (2024)"],
    ["Tax amount", "$3,918 / yr"],
  ],
  publicRecord: [
    ["Permit — pool", "Issued 2007, finalized"],
    ["Permit — reroof", "None on record"],
    ["HOA", "Westview Community Association"],
    ["Flood zone", "Zone X — minimal risk"],
  ],
};

export const APPOINTMENT_SLOTS = [
  "9:00 AM",
  "10:30 AM",
  "12:00 PM",
  "1:30 PM",
  "3:00 PM",
  "4:30 PM",
  "5:30 PM",
  "6:30 PM",
];

export const TERRITORY_REP = {
  name: "Devon Pratt",
  role: "Field Territory Rep — Westview",
  phone: "(602) 555-0155",
  email: "devon.pratt@demomail.com",
};

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { id: "power-dialer", label: "Power Dialer", icon: "PhoneCall" },
  { id: "call-history", label: "Call History", icon: "History" },
  { id: "sms", label: "SMS", icon: "MessageSquare" },
  { id: "leads", label: "Leads", icon: "Users" },
  { id: "mail", label: "Mail", icon: "Mail" },
  { id: "reports", label: "Reports", icon: "BarChart3" },
  { id: "settings", label: "Settings", icon: "Settings" },
] as const;

/**
 * Neutral lead placeholder used by the authenticated production cockpit when no
 * real VICIdial lead has been loaded. Contains no fabricated customer data.
 */
export const EMPTY_LEAD: Lead = {
  id: "no-lead",
  name: "",
  phone: "",
  altPhone: "",
  email: "",
  city: "",
  state: "",
  address: "",
  addressQuery: "",
  list: "",
  source: "",
  owner: "",
  score: 0,
  rank: "",
  attempt: 0,
  lastContact: "",
  bestTime: "",
  timezone: "",
  stage: "Lead",
  tags: [],
  property: {
    lotSize: "",
    livingArea: "",
    yearBuilt: "",
    roofType: "",
    hoa: "",
    estimatedValue: "",
  },
  views: PROPERTY_VIEWS,
};
