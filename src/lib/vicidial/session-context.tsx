import { createContext, useContext, type ReactNode } from "react";

import { EMPTY_COCKPIT_BOOTSTRAP, type VicidialCockpitBootstrap } from "./contracts";
import { useVicidialCockpitBootstrap } from "./use-vicidial-session";

type VicidialSessionContextValue = {
  bootstrap: VicidialCockpitBootstrap;
  isLoading: boolean;
};

const VicidialSessionContext = createContext<VicidialSessionContextValue>({
  bootstrap: EMPTY_COCKPIT_BOOTSTRAP,
  isLoading: false,
});

/**
 * Supplies the typed VICIdial cockpit bootstrap to the Agent Cockpit. While the
 * backend reports prototype mode, existing cockpit behaviour is unchanged.
 */
export function VicidialSessionProvider({ children }: { children: ReactNode }) {
  const { bootstrap, isLoading } = useVicidialCockpitBootstrap();
  return (
    <VicidialSessionContext.Provider value={{ bootstrap, isLoading }}>
      {children}
    </VicidialSessionContext.Provider>
  );
}

export function useVicidialSession() {
  return useContext(VicidialSessionContext);
}
