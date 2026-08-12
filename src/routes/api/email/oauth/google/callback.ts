import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/email/oauth/google/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { finishEmailOAuth } = await import("@/server/email/oauth.server");
          const result = await finishEmailOAuth("google", new URL(request.url).searchParams);
          const query = result.error
            ? `emailError=${encodeURIComponent(result.error)}`
            : "emailConnected=google";
          return Response.redirect(new URL(`${result.path}?${query}`, request.url), 303);
        } catch (error) {
          const message = encodeURIComponent("Unable to connect Gmail. Please try again.");
          return Response.redirect(new URL(`/email?emailError=${message}`, request.url), 303);
        }
      },
    },
  },
});
