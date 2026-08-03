import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-site text-foreground">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

/** Standard interior page header used by every non-home marketing page. */
export function PageHero({
  eyebrow,
  title,
  gradientWord,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  gradientWord?: string;
  lead?: string;
  children?: ReactNode;
}) {
  const [head, ...restParts] = gradientWord ? title.split(gradientWord) : [title];
  return (
    <section className="relative overflow-hidden border-b border-site-line">
      <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-50" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 size-[520px] -translate-x-1/2 rounded-full opacity-40 blur-[120px]"
        style={{ background: "radial-gradient(circle, hsl(262 90% 60% / 0.5), transparent 65%)" }}
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1400px] px-5 py-20 lg:px-10 lg:py-28">
        <p className="font-instrument text-[11px] uppercase tracking-[0.24em] text-cyan-brand/90">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold uppercase leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          {head}
          {gradientWord ? <span className="text-gradient-brand">{gradientWord}</span> : null}
          {restParts.join(gradientWord ?? "")}
        </h1>
        {lead ? <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{lead}</p> : null}
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  gradientWord,
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  gradientWord?: string;
  className?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      <p className="font-instrument text-[11px] uppercase tracking-[0.24em] text-blue-brand">{eyebrow}</p>
      <h2 className="mx-auto mt-4 max-w-3xl font-display text-2xl font-semibold uppercase leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]">
        {title}
        {gradientWord ? <span className="text-gradient-brand"> {gradientWord}</span> : null}
      </h2>
    </div>
  );
}
