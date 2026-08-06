import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Headphones, ShieldCheck } from "lucide-react";

import loginBg from "@/assets/login-bg.jpg.asset.json";
import { ArtemisMark } from "@/components/dialer/side-nav";
import { Button } from "@/components/ui/button";
import { VicidialLoginStatus } from "@/components/dialer/vicidial-login-status";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Artemis · AI Sales Dialer Login" },
      {
        name: "description",
        content:
          "Sign in to the Artemis AI sales dialer — agent cockpit for live calling, AI objection handling, and instant appointment booking.",
      },
      { property: "og:title", content: "Artemis · AI Sales Dialer" },
      {
        property: "og:description",
        content:
          "Premium AI-assisted outbound calling cockpit for high-performing sales teams.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  return (
    <div
      className="relative flex min-h-screen items-start justify-end overflow-hidden bg-background px-6 py-10 md:px-12 md:py-14"
    >
      {/* Full-bleed, undimmed background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `url(${loginBg.url})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "brightness(1.14) saturate(1.08) contrast(1.03)",
        }}
      />

      {/* Soft readability halo behind the login panel only — image stays bright */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full max-w-xl"
        style={{
          background:
            "linear-gradient(to left, hsl(220 30% 4% / 0.42), hsl(220 30% 4% / 0))",
        }}
      />


      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <ArtemisMark className="size-11" />
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-[0.28em] text-gold">
            ARTEMIS
          </h1>
          <p className="mt-2 font-instrument text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
            AI Sales Dialer · Agent Cockpit
          </p>
        </div>


        <div className="rounded-xl border border-border bg-panel/75 p-6 shadow-panel backdrop-blur-md">
          <div className="label-caps">Select access</div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            This prototype does not require credentials. Real authentication will slot into these two
            entry points without changing the cockpit.
          </p>

          <Button
            onClick={() => navigate({ to: "/cockpit" })}
            className="mt-5 h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
              <Headphones className="size-4" /> Agent Login
            </span>
            <ArrowRight className="size-4" />
          </Button>

          <button
            type="button"
            onClick={() => navigate({ to: "/command-center" })}
            className="mt-3 flex h-11 w-full items-center justify-between rounded-md border border-border bg-panel-raised px-4 text-foreground transition-colors hover:border-gold/40 hover:text-gold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
              <ShieldCheck className="size-4" /> Admin Login
            </span>
            <ArrowRight className="size-4" />
          </button>

          <VicidialLoginStatus />

          <div className="mt-5 border-t border-border pt-4">
            <p className="font-instrument text-[9px] uppercase tracking-[0.09em] text-muted-foreground">
              Prototype build · No telephony or billing connected
            </p>
          </div>
        </div>


        <p className="mt-6 text-center text-[11.5px] text-muted-foreground">
          Administrator?{" "}
          <Link to="/command-center" className="text-gold hover:underline">
            Open the Command Center
          </Link>
        </p>
      </div>

    </div>
  );
}
