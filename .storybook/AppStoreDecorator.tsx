import type { ReactNode } from "react";
import { useEffect } from "react";

import { useAppStore } from "../src/stores/appStore";

type StoreSeed = Parameters<typeof useAppStore.setState>[0];

export const AppStoreProvider = ({ seed, children }: { seed: StoreSeed; children: ReactNode }) => {
  useEffect(() => {
    // Ensure deterministic story rendering by resetting first.
    useAppStore.getState().resetAll();
    useAppStore.setState(seed);

    return () => {
      useAppStore.getState().resetAll();
    };
  }, [seed]);

  return <>{children}</>;
};

