import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  ChevronUp,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  PhoneCall,
  Settings,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useDialer } from "@/lib/dialer/store";
import { StatusDot } from "./primitives";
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
} as const;

const ITEMS: { id: string; label: string; icon: keyof typeof ICONS }[] = [
  { id: "dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { id: "power-dialer", label: "Power Dialer", icon: "PhoneCall" },
  { id: "call-history", label: "Call History", icon: "History" },
  { id: "sms", label: "SMS", icon: "MessageSquare" },
  { id: "leads", label: "Leads", icon: "Users" },
  { id: "mail", label: "Mail", icon: "Mail" },
  { id: "reports", label: "Reports", icon: "BarChart3" },
  { id: "settings", label: "Settings", icon: "Settings" },
];

export function SideNav() {
  const { agent, openComingSoon } = useDialer();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav
      aria-label="Primary"
      className="flex w-[188px] shrink-0 flex-col border-r border-border bg-sidebar"
    >
      <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
        <ArtemisMark />
        <div className="min-w-0">
          <div className="truncate font-display text-[15px] font-semibold tracking-[0.09em] text-gold">
            ARTEMIS
          </div>
          <div className="label-caps">Sales Cockpit</div>
        </div>
      </div>

      <ul className="flex-1 space-y-0.5 p-2">
        {ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = item.id === "power-dialer";
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() =>
                  active
                    ? undefined
                    : openComingSoon(
                        item.label,
                        `The ${item.label} workspace is scheduled after the dialer cockpit ships. Live call handling, dispositions, and appointment booking are available today in Power Dialer.`,
                      )
                }
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-gold/12 text-gold ring-1 ring-gold/25"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {active ? <StatusDot tone="live" className="ml-auto" /> : null}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-border p-2">
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 font-instrument text-[11px] text-gold">
                MR
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] text-foreground">{agent.name}</span>
                <span className="block truncate label-caps">{agent.role}</span>
              </span>
              <ChevronUp className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56 border-border bg-popover">
            <DropdownMenuLabel className="space-y-1">
              <div className="text-[13px] text-foreground">{agent.name}</div>
              <div className="label-caps">{agent.role}</div>
              <div className="flex items-center gap-1.5 pt-1">
                <StatusDot tone="live" />
                <span className="font-instrument text-[10px] uppercase tracking-[0.08em] text-live">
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
              onSelect={() => navigate({ to: "/" })}
            >
              <LogOut className="size-4" /> Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}

export function ArtemisMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="artemis-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(43 70% 68%)" />
          <stop offset="100%" stopColor="hsl(38 55% 42%)" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5 4.5 29h5.3L16 13.9 22.2 29h5.3L16 2.5Z"
        fill="url(#artemis-gold)"
      />
      <path d="M11.6 22.2h8.8l1.9 4.6h-12.6l1.9-4.6Z" fill="hsl(220 8% 4.5%)" />
    </svg>
  );
}
