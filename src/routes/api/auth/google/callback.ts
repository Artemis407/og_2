import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/google/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { finishGoogleOAuth } = await import("@/server/auth/google-oauth.server");
          const result = await finishGoogleOAuth(request.url);
          if (result.ok)
            return new Response(null, {
              status: 302,
              headers: { location: "https://myartemis.dev/cockpit" },
            });
          console.warn("[artemis-auth] Google callback rejected", { reason: result.reason });
        } catch (error) {
          console.error("[artemis-auth] Google callback failed", {
            name: error instanceof Error ? error.name : "UnknownError",
          });
        }
        return new Response(null, {
          status: 302,
          headers: { location: "https://myartemis.dev/?auth_error=google_signin_failed" },
        });
      },
    },
  },
});
