import type { ReactNode } from "react";

import loginBg from "@/assets/login-bg.jpg";
import { cn } from "@/lib/utils";

/**
 * The single approved Artemis brand background (astronaut / moon / starfield).
 *
 * One asset, one component, used by every unauthenticated Artemis gateway
 * screen (landing, agent login, admin login, phone + credential steps, and
 * loading/authentication states). The image is bundled by Vite, so it is
 * served from the app's own origin after deployment — no CDN dependency.
 */
export function ArtemisAuthBackground({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <img
        src={loginBg}
        alt=""
        className="size-full object-cover object-[68%_center] md:object-center"
        style={{ filter: "brightness(1.14) saturate(1.08) contrast(1.03)" }}
      />
      {/* Legibility veil — stronger on small screens where the card overlaps the art */}
      <div className="absolute inset-0 bg-[hsl(220_30%_4%/0.45)] md:bg-[hsl(220_30%_4%/0.18)]" />
      <div
        className="absolute inset-y-0 right-0 w-full max-w-xl"
        style={{ background: "linear-gradient(to left, hsl(220 30% 4% / 0.5), hsl(220 30% 4% / 0))" }}
      />
    </div>
  );
}

/**
 * Full-viewport branded shell for public Artemis screens. Children are
 * rendered above the background, anchored to the cinematic right-hand column
 * on desktop and centered on smaller viewports.
 */
export function ArtemisBrandedShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-10 md:items-start md:justify-end md:px-12 md:py-14">
      <ArtemisAuthBackground />
      <div className={cn("relative w-full max-w-sm", className)}>{children}</div>
    </div>
  );
}
