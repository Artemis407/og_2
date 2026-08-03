import { Link } from "@tanstack/react-router";
import { Github, Linkedin, Youtube, Phone, Mail, MapPin } from "lucide-react";
import { ArtemisMark } from "./artemis-mark";

const columns = [
  {
    heading: "Company",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Careers", to: "/careers" },
      { label: "Blog", to: "/blog" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    heading: "Services",
    links: [
      { label: "Custom Development", to: "/services/custom-software-development" },
      { label: "Cloud Engineering", to: "/services/cloud-devops-engineering" },
      { label: "Web Development", to: "/services/web-mobile-applications" },
      { label: "AI Solutions", to: "/services/ai-machine-learning" },
      { label: "DevOps", to: "/services/cloud-devops-engineering" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Documentation", to: "/docs" },
      { label: "Case Studies", to: "/work" },
      { label: "API Reference", to: "/api-reference" },
      { label: "Support", to: "/support" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-site-line bg-site-alt">
      <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-40" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1400px] px-5 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Artemis home">
              <ArtemisMark className="size-8 shrink-0" />
              <span className="font-display text-base font-semibold tracking-[0.3em]">ARTEMIS</span>
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
              Building the future with code. Innovating today for a better tomorrow.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {[
                { Icon: Github, href: "https://github.com", label: "GitHub" },
                { Icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn" },
                { Icon: XIcon, href: "https://x.com", label: "X" },
                { Icon: Youtube, href: "https://youtube.com", label: "YouTube" },
              ].map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-md border border-site-line text-muted-foreground transition-colors hover:border-violet-brand/60 hover:text-foreground"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.heading}>
              <h3 className="font-instrument text-[10px] uppercase tracking-[0.22em] text-cyan-brand/80">
                {col.heading}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label + l.to}>
                    <Link
                      to={l.to}
                      className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="font-instrument text-[10px] uppercase tracking-[0.22em] text-cyan-brand/80">Connect</h3>
            <ul className="mt-4 space-y-3 text-[13px] text-muted-foreground">
              <li>
                <a href="tel:+14074500248" className="flex items-center gap-2.5 transition-colors hover:text-foreground">
                  <Phone className="size-4 shrink-0 text-violet-brand" /> 407-450-0248
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@artemisdev.com"
                  className="flex items-center gap-2.5 transition-colors hover:text-foreground"
                >
                  <Mail className="size-4 shrink-0 text-violet-brand" /> hello@artemisdev.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-violet-brand" />
                <span>
                  123 Innovation Way
                  <br />
                  Orlando, FL 32801
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-site-line pt-6 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Artemis. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Privacy Policy
            </Link>
            <span className="text-site-line">|</span>
            <Link to="/terms" className="transition-colors hover:text-foreground">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.6l-5.2-6.8L5.2 22H2l7.3-8.3L1.5 2h6.7l4.8 6.4L18.9 2Zm-1.2 18h1.8L7.4 3.9H5.5L17.7 20Z" />
    </svg>
  );
}
