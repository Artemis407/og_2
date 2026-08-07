import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    // `/admin` is the memorable entry point; the real screen is the
    // administrative gateway login.
    throw redirect({ to: "/admin-login", replace: true });
  },
});
