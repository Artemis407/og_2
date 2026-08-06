import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LayoutDashboard, ServerCog } from "lucide-react";

import { ArtemisMark } from "@/components/dialer/side-nav";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration · Artemis" },
      {
        name: "description",
        content:
          "Artemis administration console status — ViciDial campaign, list, and agent management connection is in progress.",
      },
      { property: "og:title", content: "Artemis Administration" },
      {
        property: "og:description",
        content: "ViciDial administration connection for the Artemis AI sales dialer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-lg rounded-md border border-border bg-panel p-8 shadow-panel">
        <div className="flex items-center gap-3">
          <ArtemisMark className="size-8" />
          <span className="font-display text-[15px] font-semibold tracking-[0.22em] text-gold">
            ARTEMIS ADMIN
          </span>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-lg border border-gold/35 bg-gold/8 p-4">
          <ServerCog className="mt-0.5 size-5 shrink-0 text-gold" />
          <div>
            <h1 className="font-display text-xl text-foreground">
              ViciDial administration connection coming soon
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Campaign configuration, list loading, dial ratios, agent provisioning, DID management,
              and recording archives will be administered from this console once the ViciDial
              integration is connected.
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-1.5">
          {[
            "Campaigns & dial ratios",
            "Lead lists & recycling rules",
            "Agent accounts & permissions",
            "Recordings & compliance archive",
            "Reporting exports",
          ].map((item) => (
            <li
              key={item}
              className="flex items-center justify-between rounded-lg border border-border bg-panel-raised px-3 py-2 text-[12.5px] text-foreground"
            >
              {item}
              <span className="font-instrument text-[9px] uppercase tracking-[0.08em] text-muted-foreground">
                Coming soon
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link
            to="/command-center"
            className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2.5 font-instrument text-[11px] uppercase tracking-[0.09em] text-primary-foreground transition-colors hover:bg-gold-soft outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LayoutDashboard className="size-4" /> Open Command Center
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-panel-raised px-4 py-2.5 font-instrument text-[11px] uppercase tracking-[0.09em] text-foreground transition-colors hover:bg-panel outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" /> Return to login
          </Link>
        </div>
      </div>
    </div>
  );
}
