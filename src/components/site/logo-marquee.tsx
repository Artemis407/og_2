import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";

const LOGOS = [
  { name: "Stripe", to: "/technologies" },
  { name: "AWS", to: "/technologies" },
  { name: "Google Cloud", to: "/technologies" },
  { name: "Vercel", to: "/technologies" },
  { name: "Databricks", to: "/technologies" },
  { name: "Acme", to: "/technologies" },
  { name: "GoHighLevel", to: "/technologies" },
  { name: "Lovable", to: "/technologies" },
  { name: "Meta", to: "/technologies" },
] as const;

/**
 * Seamless right-to-left wordmark marquee. The row is duplicated so the
 * -50% translation loops with no visible seam. Drag works on touch and mouse.
 */
export function LogoMarquee() {
  const [paused, setPaused] = useState(false);
  const dragRef = useRef<{ startX: number; startScroll: number } | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    const el = trackRef.current;
    if (!el) return;
    setPaused(true);
    dragRef.current = { startX: e.clientX, startScroll: el.scrollLeft };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = trackRef.current;
    if (!el || !dragRef.current) return;
    el.scrollLeft = dragRef.current.startScroll - (e.clientX - dragRef.current.startX);
  };
  const endDrag = () => {
    dragRef.current = null;
    setPaused(false);
  };

  return (
    <section className="border-y border-site-line bg-site-alt/60 py-12">
      <h2 className="text-center font-instrument text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
        Trusted by Innovators
      </h2>
      <div
        ref={trackRef}
        className="group relative mt-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={endDrag}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className="flex w-max animate-marquee items-center gap-14 pr-14"
          style={{ animationPlayState: paused ? "paused" : "running" }}
        >
          {[...LOGOS, ...LOGOS].map((logo, i) => (
            <Link
              key={`${logo.name}-${i}`}
              to={logo.to}
              tabIndex={i < LOGOS.length ? 0 : -1}
              aria-hidden={i >= LOGOS.length}
              className="shrink-0 font-display text-lg font-medium uppercase tracking-[0.2em] text-muted-foreground/60 transition-colors duration-300 hover:text-foreground sm:text-xl"
            >
              {logo.name}
            </Link>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-site-alt to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-site-alt to-transparent" />
      </div>
    </section>
  );
}
