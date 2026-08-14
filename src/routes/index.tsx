import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Headphones, ShieldCheck } from "lucide-react";

import { ArtemisBrandedShell } from "@/components/artemis/branded-shell";
import { ArtemisBrandMark } from "@/components/artemis/brand-mark";
import { Button } from "@/components/ui/button";
import { VicidialLoginStatus } from "@/components/dialer/vicidial-login-status";
import { ArtemisPersonLogin } from "@/components/dialer/artemis-person-login";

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
        content: "Premium AI-assisted outbound calling cockpit for high-performing sales teams.",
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
    <ArtemisBrandedShell>
      <>
        <div className="mb-6 flex flex-col items-center text-center">
          <ArtemisBrandMark className="size-11" />
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-[0.28em] text-artemis-violet-bright">
            ARTEMIS
          </h1>
          <p className="mt-2 font-instrument text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
            AI Sales Dialer · Agent Cockpit
          </p>
        </div>

        <div className="rounded-xl border border-border bg-panel/75 p-6 shadow-panel backdrop-blur-md">
          <div className="label-caps">Select access</div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Sign in with your Artemis account. Your dialer identity and currently assigned phone are
            connected automatically.
          </p>

          <ArtemisPersonLogin />

          <button
            type="button"
            onClick={() => navigate({ to: "/admin-login" })}
            className="mt-3 flex h-11 w-full items-center justify-between rounded-md border border-border bg-panel-raised px-4 text-foreground transition-colors hover:border-artemis-violet/50 hover:text-artemis-violet-bright outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
              <ShieldCheck className="size-4" /> Admin Login
            </span>
            <ArrowRight className="size-4" />
          </button>

          <VicidialLoginStatus />

          <div className="mt-5 border-t border-border pt-4">
            <p className="font-instrument text-[9px] uppercase tracking-[0.09em] text-muted-foreground">
              Secure Artemis session · Dialer and phone assignments are resolved server-side
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11.5px] text-muted-foreground">
          Administrator?{" "}
          <Link
            to="/admin-login"
            className="text-artemis-violet-bright transition-colors hover:text-artemis-violet hover:underline"
          >
            Open the administrative gateway
          </Link>
        </p>
      </>
    </ArtemisBrandedShell>
  );
}
