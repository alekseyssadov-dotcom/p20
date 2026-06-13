"use client";

import { createContext, useContext, useState, useCallback, useRef, ReactNode } from "react";

interface RefreshContextType {
  /** Increment to signal that dashboard data is stale */
  refreshKey: number;
  /** Call after any mutation (lead create/edit/delete/convert) to trigger dashboard refresh */
  triggerRefresh: () => void;
  /** Register a callback that the provider will call when refresh is triggered */
  registerDashboardRefetch: (cb: () => void) => void;
}

const RefreshContext = createContext<RefreshContextType>({
  refreshKey: 0,
  triggerRefresh: () => {},
  registerDashboardRefetch: () => {},
});

export function RefreshProvider({ children }: { children: ReactNode }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const dashboardRefetchRef = useRef<(() => void) | null>(null);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
    // Also directly call the dashboard refetch if registered
    if (dashboardRefetchRef.current) {
      dashboardRefetchRef.current();
    }
  }, []);

  const registerDashboardRefetch = useCallback((cb: () => void) => {
    dashboardRefetchRef.current = cb;
  }, []);

  return (
    <RefreshContext.Provider value={{ refreshKey, triggerRefresh, registerDashboardRefetch }}>
      {children}
    </RefreshContext.Provider>
  );
}

export function useRefresh() {
  return useContext(RefreshContext);
}