import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Headphones, ShieldCheck } from "lucide-react";

import { ArtemisMark } from "@/components/dialer/side-nav";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const [adminOpen, setAdminOpen] = useState(false);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, hsl(43 62% 55% / 0.14), transparent 62%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, hsl(40 12% 92% / 0.03) 1px, transparent 1px), linear-gradient(to bottom, hsl(40 12% 92% / 0.03) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <ArtemisMark className="size-11" />
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-[0.28em] text-gold">
            ARTEMIS
          </h1>
          <p className="mt-2 font-instrument text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
            AI Sales Dialer · Agent Cockpit
          </p>
        </div>

        <div className="rounded-md border border-border bg-panel p-6 shadow-panel">
          <div className="label-caps">Select access</div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            This prototype does not require credentials. Real authentication will slot into these two
            entry points without changing the cockpit.
          </p>

          <Button
            onClick={() => navigate({ to: "/cockpit" })}
            className="mt-5 h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.16em]">
              <Headphones className="size-4" /> Agent Login
            </span>
            <ArrowRight className="size-4" />
          </Button>

          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="mt-3 flex h-11 w-full items-center justify-between rounded-md border border-border bg-panel-raised px-4 text-foreground transition-colors hover:border-gold/40 hover:text-gold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.16em]">
              <ShieldCheck className="size-4" /> Admin Login
            </span>
            <ArrowRight className="size-4" />
          </button>

          <div className="mt-5 border-t border-border pt-4">
            <p className="font-instrument text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              Prototype build · No telephony or billing connected
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11.5px] text-muted-foreground">
          Need the admin surface?{" "}
          <Link to="/admin" className="text-gold hover:underline">
            Open the admin status page
          </Link>
        </p>
      </div>

      <Dialog open={adminOpen} onOpenChange={setAdminOpen}>
        <DialogContent className="border-border bg-panel sm:max-w-md">
          <DialogHeader>
            <div className="label-caps text-gold">Administration</div>
            <DialogTitle className="font-display text-xl">
              ViciDial administration connection coming soon
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed">
              Campaign management, list loading, agent provisioning, and recording archives will be
              managed here once the ViciDial connection is configured.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="ghost"
              onClick={() => {
                setAdminOpen(false);
                navigate({ to: "/admin" });
              }}
              className="text-muted-foreground"
            >
              Open full page
            </Button>
            <Button
              onClick={() => setAdminOpen(false)}
              className="bg-gold text-primary-foreground hover:bg-gold-soft"
            >
              Return to login
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
