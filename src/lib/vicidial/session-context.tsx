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

/**
 * Supplies a fixed bootstrap without contacting the backend. Used only by the
 * isolated `/cockpit-preview` visual-review route — it performs no VICIdial
 * query, session write, or telephony call of any kind.
 */
export function VicidialSessionValueProvider({
  bootstrap,
  children,
}: {
  bootstrap: VicidialCockpitBootstrap;
  children: ReactNode;
}) {
  return (
    <VicidialSessionContext.Provider value={{ bootstrap, isLoading: false }}>
      {children}
    </VicidialSessionContext.Provider>
  );
}

export function useVicidialSession() {
  return useContext(VicidialSessionContext);
}
