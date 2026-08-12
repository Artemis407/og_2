import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/email/oauth/microsoft/start")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { beginEmailOAuth } = await import("@/server/email/oauth.server");
          const url = await beginEmailOAuth(
            "microsoft",
            new URL(request.url).searchParams.get("return"),
          );
          return Response.redirect(url, 302);
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Unable to connect Microsoft" },
            { status: 401 },
          );
        }
      },
    },
  },
});
