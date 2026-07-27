import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/artemis/app-shell";
import { PlaceholderPage } from "@/components/artemis/placeholder-page";

export const Route = createFileRoute("/designers")({
  head: () => ({
    meta: [
      { title: "Designer Roster · Artemis" },
      { name: "description", content: "Roster of designers and workload across the Artemis platform." },
    ],
  }),
  component: () => (
    <AppShell title="Designers">
      <PlaceholderPage
        title="Designer Roster"
        eyebrow="Roster · Coming soon"
        description="Real-time roster and workload views driven by the new API. Sign-in as a designer to claim projects from the console queue — the one-active-project rule is enforced server-side."
        milestones={[
          "Live availability + active project per designer",
          "Admin reassignment overrides",
          "Specialty tagging and routing",
          "Email notifications on new queue entries",
        ]}
      />
    </AppShell>
  ),
});
