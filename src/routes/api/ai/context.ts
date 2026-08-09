import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/context")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
          const { findLeadById } = await import("@/server/vicidial/repositories.server");
          const context = await requireAiCallContext();
          const lead = context.live.leadId
            ? await findLeadById(context.live.leadId).catch(() => null)
            : null;
          return Response.json(
            {
              callSessionId: context.callSession.callSessionId,
              agentId: context.agent.user?.user ?? null,
              campaignId: context.agent.campaignId,
              conferenceId: context.live.confExten,
              lead,
              memory: lead?.comments
                ? [{ source: "VICIDIAL_LEAD_COMMENTS", text: lead.comments }]
                : [],
            },
            { headers: { "cache-control": "no-store, private" } },
          );
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "AI context unavailable" },
            { status: 401 },
          );
        }
      },
    },
  },
});
