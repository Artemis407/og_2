import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/google/start")({
  server: {
    handlers: {
      GET: async () => {
        const { beginGoogleOAuth } = await import("@/server/auth/google-oauth.server");
        const result = await beginGoogleOAuth();
        if (!result.ok)
          return new Response(null, {
            status: 302,
            headers: { location: "https://myartemis.dev/?auth_error=google_not_configured" },
          });
        return new Response(null, { status: 302, headers: { location: result.url } });
      },
    },
  },
});
