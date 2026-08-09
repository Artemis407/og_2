import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { ArtemisAuthBackground } from "@/components/artemis/branded-shell";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <ArtemisAuthBackground />
      <div className="relative max-w-md text-center">
        <div className="font-instrument text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          Artemis · Signal Lost
        </div>
        <h1 className="mt-4 font-display text-6xl font-semibold text-foreground">404</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          This record has no route in the system.
        </p>
        <a
          href="/"
          className="mt-8 inline-flex items-center justify-center rounded-sm bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          Return to Login
        </a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <ArtemisAuthBackground />
      <div className="relative max-w-md text-center">
        <div className="font-instrument text-[10px] uppercase tracking-[0.25em] text-destructive">
          System Interrupt
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-foreground">
          This surface did not load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The instrumentation returned an unexpected state. You can retry the load or return to the login screen.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-sm bg-foreground px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Retry
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-sm border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
          >
            Login
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0b0d10" },
      { title: "Artemis · AI Sales Dialer" },
      {
        name: "description",
        content:
          "Artemis is an AI-powered sales dialer cockpit — live call controls, property intelligence, real-time transcription, and instant appointment booking.",
      },
      { name: "author", content: "Artemis" },
      { property: "og:title", content: "Artemis · AI Sales Dialer" },
      {
        property: "og:description",
        content:
          "AI-assisted outbound calling cockpit for high-performing sales teams.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico?v=9" },
      { rel: "shortcut icon", type: "image/x-icon", href: "/favicon.ico?v=9" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/icons/artemis-phone-16.png?v=9" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/icons/artemis-phone-32.png?v=9" },
      { rel: "icon", type: "image/png", sizes: "48x48", href: "/icons/artemis-phone-48.png?v=9" },
      { rel: "icon", type: "image/png", sizes: "96x96", href: "/icons/artemis-phone-96.png?v=9" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icons/artemis-phone-192.png?v=9" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/icons/artemis-phone-512.png?v=9" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/artemis-phone-180.png?v=9" },
      { rel: "manifest", href: "/site.webmanifest?v=9" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },

      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Inter+Tight:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="bg-background text-foreground antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-right" />

    </QueryClientProvider>
  );
}
