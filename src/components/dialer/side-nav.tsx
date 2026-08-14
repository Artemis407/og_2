import { useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BarChart3,
  CalendarDays,
  ChevronUp,
  History,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  MessageSquare,
  PhoneCall,
  ListTodo,
  Settings,
  SlidersHorizontal,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useDialer } from "@/lib/dialer/store";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { StatusDot, usePanelCollapse } from "./primitives";
import { SidebarCallControls } from "./live-call-panel";
import { vicidialAgentLogout } from "@/lib/vicidial/agent-session.functions";
import { ArtemisOrb } from "./artemis-orb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ICONS = {
  LayoutDashboard,
  PhoneCall,
  History,
  MessageSquare,
  Users,
  Mail,
  BarChart3,
  Settings,
  ShieldCheck,
  CalendarDays,
  ListTodo,
} as const;

export type CockpitNavigationItem = { id: string; label: string; icon: keyof typeof ICONS; to?: string; commandCenterOnly?: boolean };

const ITEMS: CockpitNavigationItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { id: "power-dialer", label: "Power Dialer", icon: "PhoneCall" },
  { id: "command-center", label: "Command Center", icon: "ShieldCheck", to: "/command-center", commandCenterOnly: true },
  { id: "calendar", label: "Calendar", icon: "CalendarDays" },
  { id: "tasks", label: "Tasks", icon: "ListTodo" },
  { id: "call-history", label: "Call History", icon: "History" },
  { id: "sms", label: "SMS", icon: "MessageSquare" },
  { id: "leads", label: "Leads", icon: "Users" },
  { id: "mail", label: "Mail", icon: "Mail", to: "/email" },
  { id: "reports", label: "Reports", icon: "BarChart3" },
  { id: "settings", label: "Settings", icon: "Settings" },
];

export function cockpitNavigationItems(commandCenterAccess: boolean) {
  return ITEMS.filter((item) => !item.commandCenterOnly || commandCenterAccess);
}

export function preserveCockpitRuntimeOnCommandCenterNavigation(liveSessionActive: boolean) {
  return liveSessionActive;
}

export function SideNav({ commandCenterAccess = false, activeWorkspace = "power-dialer", onWorkspaceSelect }: { commandCenterAccess?: boolean; activeWorkspace?: string; onWorkspaceSelect?: (workspace: string) => void }) {
  const { agent, openComingSoon, previewMode } = useDialer();
  const { bootstrap } = useVicidialSession();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useServerFn(vicidialAgentLogout);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, toggleCollapsed] = usePanelCollapse("sidenav");

  return (
    <TooltipProvider delayDuration={120}>
      <nav
        aria-label="Primary"
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "flex shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-[260ms] ease-[var(--ease-out-expo)]",
          collapsed ? "w-[70px]" : "w-[212px]",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center gap-2.5 border-b border-border",
            collapsed ? "flex-col justify-center gap-0 px-2" : "px-3",
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
                aria-expanded={!collapsed}
                className="press grid size-9 shrink-0 place-items-center rounded-[10px] border border-border/70 bg-white/[0.02] text-muted-foreground outline-none transition-colors hover:border-gold/40 hover:text-gold focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
              >
                <LayoutGrid className="size-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? "Expand navigation" : "Collapse navigation"}
            </TooltipContent>
          </Tooltip>

          {!collapsed ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <ArtemisLogo />
              <span className="truncate font-display text-[15px] font-semibold tracking-[0.12em] text-gold">
                ARTEMIS
              </span>
            </div>
          ) : null}
        </div>

        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {cockpitNavigationItems(commandCenterAccess).map((item) => {
            const Icon = ICONS[item.icon];
            const active = item.id === "power-dialer" || item.id === "calendar" || item.id === "tasks"
              ? location.pathname === "/cockpit" && activeWorkspace === item.id
              : item.to
                ? location.pathname === item.to
                : false;
            const button = (
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                title={item.id === "command-center" && bootstrap.operational.liveSessionActive ? "Open Command Center in a new tab to preserve the active Cockpit session" : undefined}
                onClick={() =>
                  item.id === "power-dialer" || item.id === "calendar" || item.id === "tasks"
                    ? onWorkspaceSelect?.(item.id)
                    : item.id === "command-center" && preserveCockpitRuntimeOnCommandCenterNavigation(bootstrap.operational.liveSessionActive)
                      ? window.open("/command-center", "_blank", "noopener,noreferrer")
                      : item.to
                        ? void navigate({ to: item.to })
                        : openComingSoon(
                        item.label,
                        `The ${item.label} workspace is scheduled after the dialer cockpit ships. Live call handling, dispositions, and appointment booking are available today in Power Dialer.`,
                      )
                }
                className={cn(
                  "press group relative flex w-full items-center gap-2.5 rounded-[11px] py-2.5 text-left text-[12.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  collapsed ? "justify-center px-0" : "px-2.5",
                  active
                    ? "bg-gold/[0.1] text-gold"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                )}
              >
                {active ? (
                  <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r-full bg-gold" />
                ) : null}
                <Icon className="size-4 shrink-0" />
                {!collapsed ? (
                  <>
                    <span className="truncate">{item.label}</span>
                    {active ? <StatusDot tone="live" className="ml-auto" /> : null}
                  </>
                ) : null}
              </button>
            );
            return (
              <li key={item.id}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{button}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                ) : (
                  button
                )}
              </li>
            );
          })}

          <li>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => openComingSoon("Agent Profile")}
                    className="press flex w-full items-center justify-center rounded-[11px] py-2.5 text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserRound className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Profile</TooltipContent>
              </Tooltip>
            ) : (
              <button
                type="button"
                onClick={() => openComingSoon("Agent Profile")}
                className="press flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2.5 text-left text-[12.5px] text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserRound className="size-4 shrink-0" /> Profile
              </button>
            )}
          </li>
        </ul>

        {/* Live call drawer — directly below the navigation items */}
        {previewMode ? <SidebarCallControls railCollapsed={collapsed} /> : null}

        {!previewMode ? <ArtemisOrb collapsed={collapsed} /> : null}

        <div className="border-t border-border p-2">
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "press flex w-full items-center gap-2.5 rounded-[11px] py-2 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring",
                  collapsed ? "justify-center px-0" : "px-2",
                )}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-[10px] border border-gold/25 bg-gold/[0.08] text-[11px] font-medium text-gold">
                  MR
                </span>
                {!collapsed ? (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-foreground">
                        {agent.name}
                      </span>
                      <span className="label-caps block truncate">{agent.role}</span>
                    </span>
                    <ChevronUp className="size-3.5 shrink-0 text-muted-foreground" />
                  </>
                ) : null}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56 border-border bg-popover">
              <DropdownMenuLabel className="space-y-1">
                <div className="text-[13px] text-foreground">{agent.name}</div>
                <div className="label-caps">{agent.role}</div>
                <div className="flex items-center gap-1.5 pt-1">
                  <StatusDot tone="live" />
                  <span className="text-[11px] font-medium text-live">
                    {agent.status} · Ext {agent.extension}
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => openComingSoon("Agent Profile")}>
                <UserRound className="size-4" /> Profile
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openComingSoon("Preferences")}>
                <SlidersHorizontal className="size-4" /> Preferences
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => void logout().finally(() => navigate({ to: "/" }))}
              >
                <LogOut className="size-4" /> Log Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </TooltipProvider>
  );
}

export function ArtemisLogo({
  className,
  shimmer = false,
}: {
  className?: string;
  shimmer?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative block size-6 shrink-0",
        shimmer && "artemis-login-logo-shimmer",
        className,
      )}
      aria-hidden="true"
    >
      <img
        src="/brand/artemis-logo-premium-transparent.png"
        alt=""
        className="block size-full object-contain"
      />
    </span>
  );
}

export function ArtemisMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-6 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="artemis-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(43 70% 68%)" />
          <stop offset="100%" stopColor="hsl(38 55% 42%)" />
        </linearGradient>
      </defs>
      <path d="M16 2.5 4.5 29h5.3L16 13.9 22.2 29h5.3L16 2.5Z" fill="url(#artemis-gold)" />
      <path d="M11.6 22.2h8.8l1.9 4.6h-12.6l1.9-4.6Z" fill="hsl(220 8% 4.5%)" />
    </svg>
  );
}
