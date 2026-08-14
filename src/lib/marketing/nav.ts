/**
 * Public Artemis website navigation architecture.
 *
 * Products / Solutions are modelled as groups already so they can render as
 * dropdown / mega-menu panels as more keyword landing pages ship. Entries
 * marked `available: false` render as non-interactive "Coming soon" rows
 * instead of dead links.
 */

export type NavLink = {
  label: string;
  /** Internal route (only when `available`). */
  to?: string;
  /** Same-page anchor on the current landing page. */
  hash?: string;
  description?: string;
  available: boolean;
};

export type NavGroup = {
  label: string;
  /** When set, the top-level item is a simple link instead of a menu. */
  hash?: string;
  items?: NavLink[];
  /**
   * Top-level areas that have no real destination yet render as
   * non-interactive "Coming soon" items. Never point them at unrelated
   * content (e.g. Pricing must not anchor to the demo CTA).
   */
  available?: boolean;
};

export const PUBLIC_NAV: NavGroup[] = [
  {
    label: "Products",
    items: [
      {
        label: "Auto Dialer",
        to: "/auto-dialer",
        description: "Connected calling workflows for sales teams.",
        available: true,
      },
      {
        label: "AI Voice Agents",
        to: "/ai-voice-agent",
        description: "Answer and place calls, qualify leads, book appointments.",
        available: true,
      },
      { label: "AI Receptionist", description: "Coming soon", available: false },
      {
        label: "AI Appointment Setter",
        to: "/ai-appointment-setter",
        description: "Respond to leads, qualify prospects, and book appointments.",
        available: true,
      },
      { label: "Call Center Dialer", description: "Coming soon", available: false },
    ],
  },
  {
    label: "Solutions",
    items: [
      { label: "Home Services", description: "Coming soon", available: false },
      { label: "Contractors", description: "Coming soon", available: false },
      { label: "Real Estate", description: "Coming soon", available: false },
      { label: "Solar", description: "Coming soon", available: false },
    ],
  },
  {
    label: "Industries",
    items: [
      { label: "Roofing", description: "Coming soon", available: false },
      { label: "HVAC", description: "Coming soon", available: false },
      { label: "Insurance", description: "Coming soon", available: false },
      { label: "Automotive", description: "Coming soon", available: false },
    ],
  },
  { label: "Integrations", available: false },
  // No pricing content exists yet — surfaced as an explicit "Coming soon".
  { label: "Pricing", available: false },
  { label: "Resources", available: false },
];

export const FOOTER_GROUPS: { label: string; items: NavLink[] }[] = [
  {
    label: "Products",
    items: [
      { label: "Auto Dialer", to: "/auto-dialer", available: true },
      { label: "AI Voice Agents", to: "/ai-voice-agent", available: true },
      { label: "AI Appointment Setter", to: "/ai-appointment-setter", available: true },
      { label: "Call Center Dialer", available: false },
      { label: "Pricing", available: false },
    ],
  },
  {
    label: "Solutions",
    items: [
      { label: "Home Services", available: false },
      { label: "Contractors", available: false },
      { label: "Real Estate", available: false },
      { label: "Solar", available: false },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Guides", available: false },
      { label: "Blog", available: false },
      { label: "Documentation", available: false },
    ],
  },
  {
    label: "Company",
    items: [
      { label: "Agent Login", to: "/login", available: true },
      { label: "Book a Demo", hash: "/#book-a-demo", available: true },
      { label: "About", available: false },
      { label: "Contact", hash: "/#book-a-demo", available: true },
    ],
  },
  {
    label: "Legal",
    items: [
      { label: "Privacy", to: "/privacy", available: true },
      { label: "Terms", to: "/terms", available: true },
      { label: "Acceptable Use", to: "/acceptable-use", available: true },
    ],
  },
];
