import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  ACTIVITY,
  AI_AGENTS,
  ALERTS,
  INITIAL_METRICS,
  PIPELINE,
  RECOMMENDATIONS,
  SCHEDULE,
  type ActivityItem,
  type AgentStatus,
  type Metric,
} from "./data";

type CommandState = {
  metrics: Metric[];
  agents: AgentStatus[];
  activity: ActivityItem[];
  recommendations: typeof RECOMMENDATIONS;
  alerts: typeof ALERTS;
  schedule: typeof SCHEDULE;
  pipeline: typeof PIPELINE;
  progress: number;
  credits: { used: number; total: number };
  notifications: number;
  lastSync: string;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  clearNotifications: () => void;
  runAction: (label: string, detail?: string) => void;
  logActivity: (text: string, tag: ActivityItem["tag"]) => void;
};

const CommandContext = createContext<CommandState | null>(null);

function clockTime() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function CommandProvider({ children }: { children: ReactNode }) {
  const [metrics, setMetrics] = useState<Metric[]>(INITIAL_METRICS);
  const [activity, setActivity] = useState<ActivityItem[]>(ACTIVITY);
  const [progress, setProgress] = useState(73);
  const [credits, setCredits] = useState({ used: 2847, total: 3000 });
  const [notifications, setNotifications] = useState(12);
  const [lastSync, setLastSync] = useState("just now");
  const [searchOpen, setSearchOpen] = useState(false);

  // Live data: the dashboard ticks forward so every widget reflects movement.
  useEffect(() => {
    const id = window.setInterval(() => {
      setMetrics((prev) =>
        prev.map((m) => {
          const drift = m.format === "currency" ? m.value * 0.006 : 0.35;
          const next = Math.max(0, m.value + Math.random() * drift);
          const series = [...m.series.slice(1), m.series[m.series.length - 1] * (1 + Math.random() * 0.03)];
          return { ...m, value: next, series };
        }),
      );
      setProgress((p) => (p >= 99 ? 73 : p + 1));
      setCredits((c) => ({ ...c, used: Math.min(c.total, c.used + 1) }));
      setLastSync(clockTime());
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const logActivity = useCallback((text: string, tag: ActivityItem["tag"]) => {
    setActivity((prev) => [
      { id: `ac-${Date.now()}`, time: clockTime(), text, tag },
      ...prev,
    ]);
  }, []);

  const runAction = useCallback(
    (label: string, detail?: string) => {
      toast.success(label, { description: detail ?? "Executed by Artemis AI." });
      logActivity(`${label} executed from Command Center`, "Pipeline");
    },
    [logActivity],
  );

  const value = useMemo<CommandState>(
    () => ({
      metrics,
      agents: AI_AGENTS,
      activity,
      recommendations: RECOMMENDATIONS,
      alerts: ALERTS,
      schedule: SCHEDULE,
      pipeline: PIPELINE,
      progress,
      credits,
      notifications,
      lastSync,
      searchOpen,
      setSearchOpen,
      clearNotifications: () => setNotifications(0),
      runAction,
      logActivity,
    }),
    [metrics, activity, progress, credits, notifications, lastSync, searchOpen, runAction, logActivity],
  );

  return <CommandContext.Provider value={value}>{children}</CommandContext.Provider>;
}

export function useCommand() {
  const ctx = useContext(CommandContext);
  if (!ctx) throw new Error("useCommand must be used inside CommandProvider");
  return ctx;
}
