import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import {
  getVicidialCockpitBootstrap,
  getVicidialLoginCapabilities,
} from "./agent-session.functions";
import { EMPTY_COCKPIT_BOOTSTRAP } from "./contracts";

/** Login capabilities probe — drives which fields the login screen renders. */
export function useVicidialLoginCapabilities() {
  const fetchCapabilities = useServerFn(getVicidialLoginCapabilities);
  return useQuery({
    queryKey: ["vicidial", "login-capabilities"],
    queryFn: () => fetchCapabilities(),
    staleTime: 60_000,
    retry: false,
  });
}

/** Typed cockpit bootstrap. Falls back to prototype mode on any failure. */
export function useVicidialCockpitBootstrap() {
  const fetchBootstrap = useServerFn(getVicidialCockpitBootstrap);
  const query = useQuery({
    queryKey: ["vicidial", "cockpit-bootstrap"],
    queryFn: () => fetchBootstrap(),
    // Session/live-agent state must never be served from a stale cache.
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchInterval: 1_500,
    refetchIntervalInBackground: true,
    retry: false,
  });

  return {
    ...query,
    bootstrap: query.data ?? EMPTY_COCKPIT_BOOTSTRAP,
  };
}
