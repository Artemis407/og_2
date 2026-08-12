import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  Bot,
  Calendar,
  ChartNoAxesColumn,
  CheckSquare,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Filter,
  Handshake,
  Home,
  LogOut,
  Megaphone,
  Mail,
  MessageSquare,
  Plug,
  Rocket,
  Search,
  Settings,
  Sparkles,
  Star,
  UserRound,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useCommand } from "@/lib/command/store";
import {
  ADMIN_USER,
  NAV_SECTIONS,
  SECONDARY_NAV,
  type NavSectionId,
} from "@/lib/command/data";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const NAV_ICONS: Record<string, typeof Home> = {
  home: Home,
  chat: MessageSquare,
  mail: Mail,
  bot: Bot,
  calendar: Calendar,
  "check-square": CheckSquare,
  handshake: Handshake,
  filter: Filter,
  users: Users,
  star: Star,
  megaphone: Megaphone,
  zap: Zap,
  chart: ChartNoAxesColumn,
  team: UsersRound,
  settings: Settings,
  bell: Bell,
  card: CreditCard,
  plug: Plug,
};

export function CommandLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cc-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--cc-violet)" />
          <stop offset="100%" stopColor="var(--cc-cyan)" />
        </linearGradient>
      </defs>
      <path
        d="M20 6 L32 33 L20 26 L8 33 Z"
        fill="none"
        stroke="url(#cc-logo)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M20 15 L20 26" stroke="url(#cc-logo)" strokeWidth="2" />
    </svg>
  );
}

export function CommandSidebar({
  active,
  onSelect,
}: {
  active: NavSectionId | string;
  onSelect: (id: string) => void;
}) {
  const { runAction } = useCommand();

  return (
    <TooltipProvider delayDuration={120}>
      <aside className="flex w-[220px] shrink-0 flex-col border-r border-cc-border bg-cc-bg-2">
        <div className="flex h-[68px] items-center gap-2.5 px-4">
          <CommandLogo className="size-8" />
          <span className="text-[17px] font-semibold tracking-[0.22em] text-cc-text">
            ARTEMIS
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
          {[...NAV_SECTIONS, ...SECONDARY_NAV].map((item) => {
            const Icon = NAV_ICONS[item.icon] ?? Home;
            const isActive = active === item.id;
            const badge = "badge" in item ? item.badge : undefined;
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60",
                      isActive
                        ? "border border-cc-violet/40 bg-cc-violet/12 text-cc-text shadow-[0_0_22px_rgba(139,92,246,0.18)]"
                        : "border border-transparent text-cc-muted hover:bg-white/[0.04] hover:text-cc-text",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-[17px] shrink-0",
                        isActive ? "text-cc-violet" : "text-cc-muted group-hover:text-cc-violet",
                      )}
                    />
                    <span className="flex-1 text-left">{item.label}</span>
                    {badge ? (
                      <span className="rounded-md bg-cc-violet/18 px-1.5 py-0.5 text-[11px] font-semibold text-cc-violet">
                        {badge}
                      </span>
                    ) : null}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-cc-border px-2.5 py-3">
          <div className="cc-inset p-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-full bg-cc-violet/18 text-cc-violet">
                <Sparkles className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-cc-text">
                  {ADMIN_USER.workspace}
                </div>
                <div className="flex items-center gap-1.5 text-[11.5px] text-cc-green">
                  <span className="cc-animate-dot size-1.5 rounded-full bg-cc-green" /> Online
                </div>
              </div>
              <ChevronDown className="size-4 text-cc-muted" />
            </div>
            <button
              type="button"
              onClick={() => runAction("Artemis AI chat opened", "Ask anything about your workspace.")}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-[10px] border border-cc-violet/40 bg-cc-violet/10 py-2 text-[12.5px] font-medium text-cc-text transition-colors hover:bg-cc-violet/20 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
            >
              <Bot className="size-4 text-cc-violet" /> Chat with Artemis
            </button>
          </div>

          <div className="rounded-[12px] border border-cc-violet/25 bg-[linear-gradient(160deg,rgba(139,92,246,0.16),rgba(34,211,238,0.06))] p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-cc-text">Upgrade Your Plan</div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-cc-muted">
                  Unlock advanced AI features and grow faster.
                </p>
              </div>
              <Rocket className="size-6 shrink-0 text-cc-pink" />
            </div>
            <button
              type="button"
              onClick={() => onSelect("billing")}
              className="mt-3 w-full rounded-[10px] bg-[linear-gradient(90deg,var(--cc-violet),var(--cc-indigo))] py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-cc-violet/60"
            >
              Upgrade Now
            </button>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}

export function CommandTopBar({ onSelect }: { onSelect: (id: string) => void }) {
  const { notifications, clearNotifications, runAction, searchOpen, setSearchOpen } = useCommand();
  const [query, setQuery] = useState("");

  return (
    <header className="flex h-[68px] shrink-0 items-center gap-4 border-b border-cc-border bg-cc-bg-2 px-5">
      <div className="min-w-0">
        <h1 className="text-[19px] font-semibold leading-tight text-cc-text">Command Center</h1>
        <p className="text-[12px] text-cc-muted">Your AI-powered growth cockpit</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAction("Global search", query ? `Results for “${query}”` : "Showing everything");
        }}
        className="relative mx-auto w-full max-w-[420px]"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-cc-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setSearchOpen(true)}
          onBlur={() => setSearchOpen(false)}
          placeholder="Search everything..."
          aria-label="Search everything"
          className={cn(
            "h-10 w-full rounded-[10px] border bg-cc-panel pl-10 pr-14 text-[13.5px] text-cc-text placeholder:text-cc-muted outline-none transition-colors",
            searchOpen ? "border-cc-violet/50" : "border-cc-border",
          )}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] text-cc-muted">
          ⌘ K
        </span>
      </form>

      <div className="flex items-center gap-3">
        <Link to="/cockpit" className="rounded-[10px] border border-cc-violet/40 bg-cc-violet/10 px-3 py-2 text-[12.5px] text-cc-text hover:bg-cc-violet/20">Cockpit</Link>
        <button
          type="button"
          onClick={() => runAction("AI system status", "All systems operational · 0 incidents")}
          className="flex items-center gap-2.5 rounded-[10px] border border-cc-border bg-cc-panel px-3 py-2 text-left transition-colors hover:border-cc-violet/40"
        >
          <span className="cc-animate-dot size-2 rounded-full bg-cc-green" />
          <span>
            <span className="block text-[12.5px] font-medium text-cc-text">AI System Status</span>
            <span className="block text-[11.5px] text-cc-green">All Systems Operational</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            clearNotifications();
            onSelect("notifications");
          }}
          aria-label="Notifications"
          className="relative grid size-10 place-items-center rounded-[10px] border border-cc-border bg-cc-panel text-cc-muted transition-colors hover:text-cc-text"
        >
          <Bell className="size-[18px]" />
          {notifications > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 grid min-w-[20px] place-items-center rounded-full bg-cc-violet px-1 text-[10.5px] font-semibold text-white">
              {notifications}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => runAction("Help center", "Docs, shortcuts and support.")}
          aria-label="Help"
          className="grid size-10 place-items-center rounded-[10px] border border-cc-border bg-cc-panel text-cc-muted transition-colors hover:text-cc-text"
        >
          <CircleHelp className="size-[18px]" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 rounded-[10px] border border-cc-border bg-cc-panel px-2.5 py-1.5 transition-colors hover:border-cc-violet/40">
              <span className="grid size-8 place-items-center rounded-full bg-[linear-gradient(135deg,var(--cc-violet),var(--cc-cyan))] text-[12px] font-semibold text-white">
                {ADMIN_USER.initials}
              </span>
              <span className="text-left">
                <span className="block text-[13px] font-medium text-cc-text">{ADMIN_USER.name}</span>
                <span className="block text-[11.5px] text-cc-muted">{ADMIN_USER.role}</span>
              </span>
              <ChevronDown className="size-4 text-cc-muted" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 border-cc-border bg-cc-panel text-cc-text">
            <DropdownMenuLabel className="text-cc-muted">Administrator</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-cc-border" />
            <DropdownMenuItem onClick={() => onSelect("settings")}>
              <UserRound className="mr-2 size-4" /> Profile & preferences
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSelect("billing")}>
              <CreditCard className="mr-2 size-4" /> Billing & credits
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-cc-border" />
            <DropdownMenuItem asChild>
              <Link to="/">
                <LogOut className="mr-2 size-4" /> Sign out
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
