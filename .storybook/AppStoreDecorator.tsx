import type { ReactNode } from "react";
import { useEffect } from "react";

import { useAppStore } from "../src/stores/appStore";

type AppStoreState = ReturnType<typeof useAppStore.getState>;

type StoreSeed = Partial<AppStoreState>;

export function AppStoreProvider({
  seed,
  children,
}: {
  seed: StoreSeed;
  children: ReactNode;
}): ReactNode {
  useEffect(() => {
    useAppStore.getState().resetAll();
    useAppStore.setState(seed);

    return () => {
      useAppStore.getState().resetAll();
    };
  }, [seed]);

  return children;
}
