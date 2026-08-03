import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const primaryNav = [
  { label: "Console", to: "/console" },
  { label: "New Request", to: "/request" },
  { label: "Designers", to: "/designers" },
  { label: "Sales Pipeline", to: "/sales" },
  { label: "Reports", to: "/reports" },
];

const permitsNav = [
  { label: "Permit Dashboard", to: "/permits" },
  { label: "All Permits", to: "/permits/all" },
  { label: "Action Required", to: "/permits/action-required" },
  { label: "Inspections", to: "/permits/inspections" },
  { label: "Jurisdictions", to: "/permits/jurisdictions" },
  { label: "Permit Templates", to: "/permits/templates" },
  { label: "Reports", to: "/permits/reports" },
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
  const [email, setEmail] = useState<string | null>(null);
  const isActive = (to: string) =>
    to === "/console" || to === "/permits" ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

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
              key={item.to} to={item.to}
              className={`flex items-center justify-between rounded-md px-3 py-2 transition-colors ${
                isActive(item.to) ? "bg-white/5 text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          ))}

          <div className="px-3 pb-2 pt-4 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
            Permits
          </div>
          {permitsNav.map((item) => (
            <Link
              key={item.to} to={item.to}
              className={`flex items-center rounded-md px-3 py-2 transition-colors ${
                isActive(item.to) ? "bg-white/5 text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}

          <div className="px-3 pb-2 pt-4 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/60">
            System
          </div>
          {systemNav.map((item) => (
            <Link
              key={item.to} to={item.to}
              className={`flex items-center rounded-md px-3 py-2 transition-colors ${
                isActive(item.to) ? "bg-white/5 text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3 border-t border-border p-6">
          <div className="grid size-8 place-items-center rounded-full bg-surface ring-1 ring-white/10">
            <span className="font-instrument text-[9px] text-muted-foreground">
              {(email ?? "??").slice(0, 2).toUpperCase()}
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate font-medium">{email ?? "Guest"}</span>
            {email ? (
              <button onClick={signOut} className="text-left text-[11px] text-muted-foreground hover:text-foreground">
                Sign out
              </button>
            ) : (
              <Link to="/auth" className="text-[11px] text-muted-foreground hover:text-foreground">
                Sign in
              </Link>
            )}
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
          </div>
          <div className="flex items-center gap-6 font-instrument text-[11px] text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-accent" /> SYSTEM OPERATIONAL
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
