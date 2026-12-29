"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  DASHBOARD_DESIGN_COOKIE,
  type DashboardDesign,
} from "@/lib/dashboard/design";

const DashboardDesignContext = React.createContext<{
  design: DashboardDesign;
  setDesign: (design: DashboardDesign) => void;
}>({ design: "new", setDesign: () => {} });

export function DashboardDesignProvider({
  initialDesign,
  children,
}: {
  initialDesign: DashboardDesign;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [design, setState] = React.useState(initialDesign);

  const setDesign = React.useCallback(
    (next: DashboardDesign) => {
      setState(next);
      document.cookie = `${DASHBOARD_DESIGN_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
      document.documentElement.dataset.dashboard = next;
      // The shell and list order are chosen on the server, so render them again.
      router.refresh();
    },
    [router],
  );

  const value = React.useMemo(() => ({ design, setDesign }), [design, setDesign]);
  return (
    <DashboardDesignContext.Provider value={value}>
      {children}
    </DashboardDesignContext.Provider>
  );
}

export function useDashboardDesign() {
  return React.useContext(DashboardDesignContext);
}

export function useIsClassicDashboard() {
  return React.useContext(DashboardDesignContext).design === "classic";
}
