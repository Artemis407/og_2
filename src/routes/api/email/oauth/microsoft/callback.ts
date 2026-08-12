import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/email/oauth/microsoft/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { finishEmailOAuth } = await import("@/server/email/oauth.server");
          const result = await finishEmailOAuth("microsoft", new URL(request.url).searchParams);
          const query = result.error
            ? `emailError=${encodeURIComponent(result.error)}`
            : "emailConnected=microsoft";
          return Response.redirect(new URL(`${result.path}?${query}`, request.url), 303);
        } catch {
          const message = encodeURIComponent(
            "Unable to connect Microsoft email. Please try again.",
          );
          return Response.redirect(new URL(`/email?emailError=${message}`, request.url), 303);
        }
      },
    },
  },
});
