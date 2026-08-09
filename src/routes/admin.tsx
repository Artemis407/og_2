import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getCurrentArtemisAdmin } from "@/lib/vicidial/admin.functions";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const session = await getCurrentArtemisAdmin();
    if (!session.authenticated) throw redirect({ to: "/admin-login" });
    return { admin: session };
  },
  component: () => <Outlet />,
});
