import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Bot,
  CalendarCheck,
  Calendar,
  ChartNoAxesColumn,
  ChevronDown,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Filter,
  Home,
  LogOut,
  Megaphone,
  MessageSquare,
  Plug,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Star,
  Target,
  UserRound,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { ADMIN_NAV, NATIVE_VICIDIAL_ADMIN_URL, type NavItem } from "@/lib/admin/nav";
import { CommandLogo } from "@/components/command/command-shell";
import { AdminLink } from "@/components/admin/admin-link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SystemStatus } from "@/services/operations/types";

const NAV_ICONS: Record<string, typeof Home> = {
  home: Home,
  chat: MessageSquare,
  bot: Bot,
  target: Target,
  "calendar-check": CalendarCheck,
  calendar: Calendar,
  filter: Filter,
  users: Users,
  star: Star,
  megaphone: Megaphone,
  zap: Zap,
  chart: ChartNoAxesColumn,
  team: UsersRound,
  settings: Settings,
  plug: Plug,
  card: CreditCard,
};

function useActivePath() {
  return useRouterState({ select: (s) => s.location.pathname });
}

function NavRow({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = NAV_ICONS[item.icon] ?? Home;
  const childActive = item.children?.some((c) => c.to === pathname) ?? false;
  const active = pathname === item.to || childActive;
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  return (
    <div>
      <div className="flex items-center">
        <AdminLink
          to={item.to}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] transition-colors",
            active
              ? "bg-cc-violet/14 text-cc-text"
              : "text-cc-muted hover:bg-white/[0.035] hover:text-cc-text",
          )}
        >
          <Icon className={cn("size-[17px] shrink-0", active ? "text-cc-violet" : "")} />
          <span className="truncate">{item.label}</span>
          {item.badge ? (
            <span className="ml-auto shrink-0 rounded-full bg-cc-violet px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {item.badge}
            </span>
          ) : null}
        </AdminLink>
        {item.children ? (
          <button
            type="button"
            aria-label={`Toggle ${item.label} submenu`}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="ml-0.5 grid size-6 shrink-0 place-items-center rounded-md text-cc-muted transition-colors hover:text-cc-text"
          >
            {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
        ) : null}
      </div>

      {item.children && open ? (
        <div className="mt-0.5 mb-1 ml-[26px] space-y-0.5 border-l border-cc-border-soft pl-2.5">
          {item.children.map((child) => (
            <AdminLink
              key={child.to + child.label}
              to={child.to}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] transition-colors",
                pathname === child.to
                  ? "text-cc-text"
                  : "text-cc-muted hover:text-cc-text",
              )}
            >
              <span
                className={cn(
                  "size-1 shrink-0 rounded-full",
                  pathname === child.to ? "bg-cc-violet" : "bg-cc-muted/40",
                )}
              />
              <span className="truncate">{child.label}</span>
              {child.soon ? (
                <span className="ml-auto text-[9.5px] uppercase tracking-[0.12em] text-cc-muted/70">
                  soon
                </span>
              ) : null}
            </AdminLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function AdminSidebar() {
  const pathname = useActivePath();

  return (
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-cc-border-soft bg-cc-bg-2">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <CommandLogo className="size-7" />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-cc-text">
            Artemis
          </p>
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-cc-muted">
            Admin Console
          </p>
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
        {ADMIN_NAV.map((item) => (
          <NavRow key={item.id} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="space-y-2.5 border-t border-cc-border-soft p-3">
        <div className="rounded-[12px] border border-cc-violet/25 bg-cc-violet/10 p-3">
          <div className="flex items-center gap-2 text-[12px] font-medium text-cc-text">
            <Sparkles className="size-3.5 text-cc-violet" /> Artemis AI
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-cc-muted">
            50 agents live. Ask Artemis to rebalance campaigns or draft follow-ups.
          </p>
        </div>
        <div className="rounded-[12px] border border-cc-border-soft bg-cc-panel-2 p-3">
          <div className="flex items-center gap-2 text-[12px] font-medium text-cc-text">
            <Rocket className="size-3.5 text-cc-amber" /> Upgrade Plan
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-cc-muted">
            Unlock unlimited AI minutes and advanced attribution.
          </p>
        </div>
      </div>
    </aside>
  );
}

function AdminHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="flex shrink-0 items-center gap-4 border-b border-cc-border-soft bg-cc-bg-2/70 px-5 py-3">
      <div className="min-w-0">
        <h1 className="truncate text-[16px] font-semibold tracking-[-0.01em] text-cc-text">
          {title}
        </h1>
        <p className="truncate text-[11.5px] text-cc-muted">{subtitle}</p>
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <span className="hidden items-center gap-2 rounded-full border border-cc-green/25 bg-cc-green/10 px-3 py-1.5 text-[11.5px] text-cc-text lg:inline-flex">
          <span className="size-1.5 animate-pulse rounded-full bg-cc-green" />
          All Systems Operational
        </span>

        <button
          type="button"
          className="hidden size-9 place-items-center rounded-[10px] border border-cc-border-soft bg-cc-panel-2 text-cc-muted transition-colors hover:text-cc-text sm:grid"
          aria-label="Search"
        >
          <Search className="size-4" />
        </button>
        <button
          type="button"
          className="relative grid size-9 place-items-center rounded-[10px] border border-cc-border-soft bg-cc-panel-2 text-cc-muted transition-colors hover:text-cc-text"
          aria-label="Notifications"
        >
          <Bell className="size-4" />
          <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-cc-violet text-[9px] font-semibold text-white">
            12
          </span>
        </button>

        <a
          href={NATIVE_VICIDIAL_ADMIN_URL}
          target="_blank"
          rel="noreferrer"
          data-testid="native-vicidial-admin"
          className="inline-flex items-center gap-2 rounded-[10px] border border-cc-violet/35 bg-cc-violet/14 px-3 py-2 text-[12px] font-medium text-cc-text transition-colors hover:bg-cc-violet/22"
        >
          Native VICIdial Admin <ExternalLink className="size-3.5" />
        </a>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-[10px] border border-cc-border-soft bg-cc-panel-2 px-2 py-1.5 text-left transition-colors hover:border-cc-violet/30"
            >
              <span className="grid size-7 place-items-center rounded-full bg-cc-violet/18 text-[11px] font-semibold text-cc-violet">
                DR
              </span>
              <span className="hidden leading-tight md:block">
                <span className="block text-[12px] text-cc-text">D. Remington</span>
                <span className="block text-[10px] text-cc-muted">Administrator</span>
              </span>
              <ChevronDown className="size-3.5 text-cc-muted" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>Administrator</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <AdminLink to="/admin/settings/security">
                <UserRound className="mr-2 size-4" /> Profile & security
              </AdminLink>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <AdminLink to="/admin/settings/audit-logs">
                <Settings className="mr-2 size-4" /> Audit logs
              </AdminLink>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/admin-login">
                <LogOut className="mr-2 size-4" /> Sign out
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function AdminStatusStrip({ system }: { system: SystemStatus }) {
  const pct = Math.round((system.credits.used / system.credits.total) * 100);
  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-cc-border-soft bg-cc-bg-2/80 px-5 py-2 text-[11.5px] text-cc-muted">
      <span className="inline-flex items-center gap-2 text-cc-text">
        <span className="size-1.5 animate-pulse rounded-full bg-cc-green" /> {system.status}
      </span>
      <span className="inline-flex items-center gap-2">
        AI Credits
        <span className="h-1 w-24 overflow-hidden rounded-full bg-white/10">
          <span className="block h-full rounded-full bg-cc-violet" style={{ width: `${pct}%` }} />
        </span>
        {system.credits.used.toLocaleString()} / {system.credits.total.toLocaleString()}
      </span>
      <span>
        Integrations {system.integrations.connected} connected · {system.integrations.available} available
      </span>
      <span className="ml-auto">Last sync {system.lastSync}</span>
      <span>Artemis v{system.version}</span>
    </footer>
  );
}

export function AdminShell({
  title,
  subtitle,
  system,
  children,
}: {
  title: string;
  subtitle: string;
  system: SystemStatus;
  children: React.ReactNode;
}) {
  return (
    <div className="cc-root flex h-screen overflow-hidden bg-cc-bg text-cc-text">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader title={title} subtitle={subtitle} />
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</main>
        <AdminStatusStrip system={system} />
      </div>
    </div>
  );
}
