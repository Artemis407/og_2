import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { artemis } from "@/lib/artemis-store";
import { RoleSwitcher } from "./role-switcher";

const primaryNav = [
  { label: "Console", to: "/" },
  { label: "New Request", to: "/request" },
  { label: "Designers", to: "/designers" },
  { label: "Sales Pipeline", to: "/sales" },
  { label: "Reports", to: "/reports" },
];

const systemNav = [
  { label: "API Configuration", to: "/api-config" },
  { label: "Webhooks", to: "/webhooks" },
];

interface AppShellProps {
  children: ReactNode;
  aside?: ReactNode;
  title?: string;
}

export function AppShell({ children, aside, title }: AppShellProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-[13px] text-foreground">
      <nav className="flex w-64 flex-shrink-0 flex-col border-r border-border bg-background/50 backdrop-blur-xl">
        <div className="flex items-center gap-3 p-6">
          <div className="size-6 rounded-[4px] bg-accent ring-4 ring-accent/10" />
          <span className="font-display text-lg uppercase tracking-tight">Artemis</span>
        </div>

        <div className="flex-1 space-y-1 px-4 py-6">
          {primaryNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center justify-between rounded-md px-3 py-2 transition-colors ${
                isActive(item.to)
                  ? "bg-white/5 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          ))}

          <div className="px-3 pb-2 pt-4 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
            System
          </div>
          {systemNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center rounded-md px-3 py-2 transition-colors ${
                isActive(item.to)
                  ? "bg-white/5 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}

          <button
            onClick={() => {
              if (window.confirm("Reset demo data?")) artemis.resetDemo();
            }}
            className="mt-4 w-full rounded-md px-3 py-2 text-left text-muted-foreground/70 hover:text-foreground"
          >
            Reset demo data
          </button>
        </div>

        <div className="flex items-center gap-3 border-t border-border p-6">
          <div className="grid size-8 place-items-center rounded-full bg-surface ring-1 ring-white/10">
            <span className="font-instrument text-[9px] text-muted-foreground">JV</span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-medium">Julian Vane</span>
            <span className="text-[11px] text-muted-foreground">Director of Design</span>
          </div>
        </div>
      </nav>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/30 px-8 backdrop-blur-md">
          <div className="flex flex-1 items-center gap-4">
            <span className="font-instrument text-muted-foreground">/</span>
            {title ? (
              <span className="font-instrument text-[11px] uppercase tracking-widest text-muted-foreground">
                {title}
              </span>
            ) : null}
            <input
              type="text"
              placeholder="Search records or jump to address..."
              className="w-full max-w-md border-none bg-transparent font-light text-foreground outline-none placeholder:text-muted-foreground/50"
            />
          </div>
          <div className="flex items-center gap-6 font-instrument text-[11px] text-muted-foreground">
            <RoleSwitcher />
            <span className="flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-accent" /> SYSTEM
              OPERATIONAL
            </span>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 space-y-8 overflow-y-auto px-8 py-8">{children}</div>
          {aside ? (
            <aside className="hidden w-80 flex-shrink-0 border-l border-border bg-surface/20 xl:flex xl:flex-col">
              {aside}
            </aside>
          ) : null}
        </div>
      </main>
    </div>
  );
}
