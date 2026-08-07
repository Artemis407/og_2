import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { ArtemisMark } from "@/components/dialer/side-nav";
import { VicidialAdminLoginForm } from "@/components/dialer/vicidial-admin-login";

export const Route = createFileRoute("/admin-login")({
  head: () => ({
    meta: [
      { title: "Artemis · Administrative Login" },
      {
        name: "description",
        content:
          "Secure administrative gateway to native dialer administration — campaigns, lists, leads, users, phones, servers and carriers.",
      },
      { property: "og:title", content: "Artemis · Administrative Login" },
      {
        property: "og:description",
        content: "Authorized administrator access to native dialer administration.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <ArtemisMark className="size-10" />
          <h1 className="mt-4 font-display text-2xl font-semibold tracking-[0.22em] text-gold">
            ADMINISTRATIVE ACCESS
          </h1>
          <p className="mt-2 font-instrument text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Native dialer administration gateway
          </p>
        </div>

        <div className="rounded-xl border border-border bg-panel/80 p-6 shadow-panel">
          <div className="mb-4 flex items-center gap-2 font-instrument text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-gold" /> Authorized administrators only
          </div>

          <VicidialAdminLoginForm />

          <div className="mt-5 space-y-2 border-t border-border pt-4">
            <Link
              to="/command-center"
              className="block text-[12px] text-gold hover:underline"
            >
              Open the Artemis Command Center instead
            </Link>
            <Link
              to="/"
              className="flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" /> Back to agent login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
