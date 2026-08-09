import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/admin/usage")({
  server: { handlers: { GET: async () => {
    const { readAdminSession } = await import("@/server/vicidial/admin-session.server");
    const admin = await readAdminSession();
    if (!admin || admin.userLevel < 8) return new Response("Forbidden", { status: 403 });
    const { summarizeUsage } = await import("@/server/artemis-ai/usage.server");
    return Response.json(await summarizeUsage(), { headers: { "cache-control": "no-store, private" } });
  } } },
});
