import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";

import { ArtemisBrandMark } from "@/components/artemis/brand-mark";
import { PUBLIC_NAV, type NavGroup, type NavLink } from "@/lib/marketing/nav";
import { cn } from "@/lib/utils";

function DesktopMenuItem({ group }: { group: NavGroup }) {
  if (!group.items) {
    if (group.available === false) {
      return (
        <span
          aria-disabled="true"
          className="cursor-default rounded-md px-3 py-2 text-[13.5px] font-medium text-cc-muted/70"
          title="Coming soon"
        >
          {group.label} <span className="text-[11px] uppercase tracking-[0.14em]">soon</span>
        </span>
      );
    }
    return (
      <a
        href={group.hash ?? "#"}
        className="rounded-md px-3 py-2 text-[13.5px] font-medium text-cc-text/75 transition-colors hover:text-foreground"
      >
        {group.label}
      </a>
    );
  }

  return (
    <div className="group relative">
      <button
        type="button"
        aria-haspopup="true"
        className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[13.5px] font-medium text-cc-text/75 transition-colors group-hover:text-foreground"
      >
        {group.label}
        <ChevronDown className="size-3.5 opacity-60 transition-transform group-hover:rotate-180" />
      </button>
      <div className="invisible absolute left-0 top-full z-50 w-[320px] translate-y-1 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="rounded-xl border border-cc-border bg-cc-panel/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-md">
          {group.items.map((item) => (
            <MenuRow key={item.label} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}

function MenuRow({ item }: { item: NavLink }) {
  const inner = (
    <>
      <span className="text-[13.5px] font-medium">{item.label}</span>
      {item.description ? (
        <span className="mt-0.5 block text-[12px] leading-snug text-cc-muted">
          {item.description}
        </span>
      ) : null}
    </>
  );

  if (!item.available) {
    return (
      <span
        aria-disabled="true"
        className="block cursor-default rounded-lg px-3 py-2.5 text-cc-muted/70"
      >
        {inner}
      </span>
    );
  }

  return (
    <Link
      to={item.to ?? "/"}
      className="block rounded-lg px-3 py-2.5 text-foreground transition-colors hover:bg-cc-violet/[0.1]"
    >
      {inner}
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-cc-border/70 bg-cc-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-7 lg:px-10">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Artemis home">
          <ArtemisBrandMark className="size-7" />
          <span className="font-display text-[15px] font-semibold tracking-[0.26em] text-foreground">
            ARTEMIS
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {PUBLIC_NAV.map((group) => (
            <DesktopMenuItem key={group.label} group={group} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden px-3 py-2 text-[13px] font-semibold text-cc-text/80 transition-colors hover:text-white sm:inline-flex"
          >
            Log In
          </Link>
          <a
            href="/#book-a-demo"
            className="hidden rounded-full border border-cc-violet/45 bg-cc-violet/[0.12] px-4 py-2 text-[13px] font-semibold text-foreground transition-colors hover:bg-cc-violet/25 sm:inline-flex"
          >
            Book a Demo
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-cc-border text-foreground lg:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        className={cn("lg:hidden", open ? "block border-t border-cc-border" : "hidden")}
      >
        <nav aria-label="Mobile" className="space-y-4 px-5 py-5 sm:px-7">
          {PUBLIC_NAV.map((group) => (
            <div key={group.label}>
              {group.items ? (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-muted">
                    {group.label}
                  </p>
                  <div className="mt-1.5 space-y-0.5">
                    {group.items.map((item) =>
                      item.available ? (
                        <Link
                          key={item.label}
                          to={item.to ?? "/"}
                          onClick={() => setOpen(false)}
                          className="block rounded-lg px-2 py-2 text-[14px] text-foreground hover:bg-cc-violet/[0.1]"
                        >
                          {item.label}
                        </Link>
                      ) : (
                        <span
                          key={item.label}
                          className="block px-2 py-2 text-[14px] text-cc-muted/70"
                        >
                          {item.label} · soon
                        </span>
                      ),
                    )}
                  </div>
                </>
              ) : group.available === false ? (
                <span className="block py-1.5 text-[15px] font-medium text-cc-muted/70">
                  {group.label} · soon
                </span>
              ) : (
                <a
                  href={group.hash ?? "#"}
                  onClick={() => setOpen(false)}
                  className="block py-1.5 text-[15px] font-medium text-foreground"
                >
                  {group.label}
                </a>
              )}
            </div>
          ))}
          <Link
            to="/login"
            onClick={() => setOpen(false)}
            className="block rounded-full border border-cc-border px-4 py-2.5 text-center text-[14px] font-semibold text-foreground"
          >
            Log In
          </Link>
          <a
            href="/#book-a-demo"
            onClick={() => setOpen(false)}
            className="mt-2 block rounded-full border border-cc-violet/45 bg-cc-violet/[0.14] px-4 py-2.5 text-center text-[14px] font-semibold text-foreground"
          >
            Book a Demo
          </a>
        </nav>
      </div>
    </header>
  );
}
