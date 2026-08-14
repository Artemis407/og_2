import { Link } from "@tanstack/react-router";

import { ArtemisMark } from "@/components/dialer/side-nav";
import { FOOTER_GROUPS, type NavLink } from "@/lib/marketing/nav";
import { Shell } from "./primitives";

function FooterItem({ item }: { item: NavLink }) {
  if (item.to) {
    return (
      <Link
        to={item.to}
        className="text-[13px] text-cc-muted transition-colors hover:text-foreground"
      >
        {item.label}
      </Link>
    );
  }
  if (item.hash) {
    return (
      <a
        href={item.hash}
        className="text-[13px] text-cc-muted transition-colors hover:text-foreground"
      >
        {item.label}
      </a>
    );
  }
  return <span className="text-[13px] text-cc-muted/55">{item.label} · soon</span>;
}

export function SiteFooter() {
  return (
    <footer className="border-t border-cc-border bg-cc-bg-2">
      <Shell className="py-14">
        <div className="grid gap-10 md:grid-cols-[1.2fr_repeat(4,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <ArtemisMark className="size-6" />
              <span className="font-display text-[14px] font-semibold tracking-[0.26em] text-foreground">
                ARTEMIS
              </span>
            </div>
            <p className="mt-3 max-w-[260px] text-[13px] leading-relaxed text-cc-muted">
              AI voice agents and an agent cockpit for teams that live on the phone.
            </p>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.label} aria-label={group.label}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-text/70">
                {group.label}
              </p>
              <ul className="mt-3 space-y-2">
                {group.items.map((item) => (
                  <li key={item.label}>
                    <FooterItem item={item} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-cc-border pt-6 text-[12px] text-cc-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Artemis. All rights reserved.</p>
          <p className="text-cc-muted/70">
            Privacy Policy and Terms of Service are being finalized.
          </p>
        </div>
      </Shell>
    </footer>
  );
}
