import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Shared presentation primitives for the Artemis public / SEO landing pages.
 * Purely visual; they consume the existing `.cc-theme` violet token set so the
 * marketing surface shares its DNA with the Command Center.
 */

export function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[1200px] px-5 sm:px-7 lg:px-10", className)}>
      {children}
    </div>
  );
}

export function Section({
  children,
  className,
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  label?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={cn("relative scroll-mt-24 py-16 sm:py-20 lg:py-28", className)}
    >
      <Shell>{children}</Shell>
    </section>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "text-[11px] font-semibold uppercase tracking-[0.22em] text-cc-violet",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Purple gradient emphasis for the key words of a headline. */
export function Accent({ children }: { children: ReactNode }) {
  return (
    <span className="bg-gradient-to-r from-[#a78bfa] via-[#8b5cf6] to-[#6366f1] bg-clip-text text-transparent">
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  children,
  intro,
  align = "center",
  as: As = "h2",
}: {
  eyebrow?: string;
  children: ReactNode;
  intro?: string;
  align?: "center" | "left";
  as?: "h2" | "h3";
}) {
  return (
    <header className={cn("max-w-3xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <As className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[34px] lg:text-[40px]">
        {children}
      </As>
      {intro ? (
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
      ) : null}
    </header>
  );
}

/** Dark glass panel with a thin violet hairline. */
export function GlassPanel({
  children,
  className,
  interactive,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-cc-border bg-cc-panel/80 backdrop-blur-sm",
        "shadow-[0_1px_0_rgba(255,255,255,0.03)_inset,0_24px_60px_rgba(0,0,0,0.5)]",
        interactive &&
          "transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 hover:border-[rgba(139,92,246,0.38)] hover:shadow-[0_0_0_1px_rgba(139,92,246,0.18),0_28px_70px_rgba(0,0,0,0.6)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-cc-border bg-cc-violet/[0.08] px-3.5 py-1.5 text-[12px] font-medium text-cc-text/85">
      {children}
    </span>
  );
}

/** Ambient violet lighting used sparingly behind hero / CTA blocks. */
export function AmbientGlow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.18),transparent)] blur-2xl" />
      <div className="absolute right-[-10%] top-24 h-[380px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.13),transparent)] blur-2xl" />
    </div>
  );
}

export function HairlineDivider() {
  return (
    <div
      aria-hidden="true"
      className="h-px w-full bg-gradient-to-r from-transparent via-[rgba(139,92,246,0.22)] to-transparent"
    />
  );
}
