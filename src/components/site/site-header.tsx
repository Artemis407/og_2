import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { ArtemisMark } from "./artemis-mark";

export const NAV_ITEMS = [
  { label: "Home", to: "/" },
  { label: "Services", to: "/services" },
  { label: "Work", to: "/work" },
  { label: "Technologies", to: "/technologies" },
  { label: "About", to: "/about" },
  { label: "Blog", to: "/blog" },
  { label: "Careers", to: "/careers" },
  { label: "Contact", to: "/contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? "border-site-line bg-site/85 backdrop-blur-xl" : "border-transparent bg-site/40 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 lg:px-10">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-violet-brand/60"
          aria-label="Artemis home"
        >
          <ArtemisMark className="size-8 shrink-0" />
          <span className="truncate font-display text-lg font-semibold tracking-[0.32em] text-foreground">
            ARTEMIS
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="group relative py-1 font-instrument text-[11px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
            >
              {item.label}
              <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-gradient-to-r from-blue-brand via-violet-brand to-cyan-brand shadow-[0_0_10px_hsl(262_90%_66%/0.9)] transition-transform duration-300 group-hover:scale-x-100 group-data-[status=active]:scale-x-100" />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 justify-self-end lg:hidden">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-10 place-items-center rounded-md border border-site-line text-foreground transition-colors hover:border-violet-brand/50"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        <div className="hidden justify-self-end lg:block">
          <LetsBuildButton />
        </div>
      </div>

      {open ? (
        <div className="border-t border-site-line bg-site/95 px-5 pb-6 pt-2 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                onClick={() => setOpen(false)}
                className="border-b border-site-line py-3 font-instrument text-[12px] uppercase tracking-[0.16em] text-muted-foreground data-[status=active]:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5">
            <LetsBuildButton className="w-full justify-center" onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function LetsBuildButton({
  className = "",
  onNavigate,
  label = "LET'S BUILD",
}: {
  className?: string;
  onNavigate?: () => void;
  label?: string;
}) {
  return (
    <Link
      to="/login"
      onClick={onNavigate}
      className={`group inline-flex items-center gap-2 rounded-md border border-violet-brand/45 bg-violet-brand/5 px-5 py-2.5 font-instrument text-[11px] uppercase tracking-[0.16em] text-foreground outline-none transition-[box-shadow,border-color,background-color] duration-300 glow-brand hover:border-violet-brand/80 hover:bg-violet-brand/10 hover:glow-brand-strong focus-visible:ring-2 focus-visible:ring-cyan-brand/70 ${className}`}
    >
      {label}
      <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );
}
