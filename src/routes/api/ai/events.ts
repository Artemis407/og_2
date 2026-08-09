import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ai/events")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { requireAiCallContext } = await import("@/server/artemis-ai/context.server");
        const { subscribeAiEvents, recentAiEvents } =
          await import("@/server/artemis-ai/event-bus.server");
        let context;
        try {
          context = await requireAiCallContext();
        } catch {
          return new Response("Unauthorized", { status: 401 });
        }
        const requested = new URL(request.url).searchParams.get("callSessionId");
        if (requested !== context.callSession.callSessionId)
          return new Response("Forbidden", { status: 403 });
        const encoder = new TextEncoder();
        let cleanup = () => {};
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            const send = (event: unknown) =>
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
            recentAiEvents(requested).forEach(send);
            const unsubscribe = subscribeAiEvents(requested, send);
            const keepalive = setInterval(
              () => controller.enqueue(encoder.encode(": keepalive\n\n")),
              15_000,
            );
            cleanup = () => {
              clearInterval(keepalive);
              unsubscribe();
            };
            request.signal.addEventListener(
              "abort",
              () => {
                cleanup();
                try {
                  controller.close();
                } catch {
                  /* closed */
                }
              },
              { once: true },
            );
          },
          cancel() {
            cleanup();
          },
        });
        return new Response(stream, {
          headers: {
            "content-type": "text/event-stream",
            "cache-control": "no-store",
            connection: "keep-alive",
            "x-accel-buffering": "no",
          },
        });
      },
    },
  },
});
