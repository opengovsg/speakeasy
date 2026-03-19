import type { ReactNode } from "react";

import { useEffect } from "react";

import { useAppStore } from "../src/stores/appStore";

type SetStateParam = Parameters<typeof useAppStore.setState>[0];
// Stories typically seed only a subset of store *state* fields (e.g. `text`),
// while the Zustand store type includes action functions too.
// So we accept a partial object seed and cast back to Zustand's expected type.
type StoreSeed = Partial<SetStateParam extends (...args: any[]) => any ? never : SetStateParam>;

export const AppStoreProvider = ({ seed, children }: { seed: StoreSeed; children: ReactNode }) => {
  useEffect(() => {
    // Ensure deterministic story rendering by resetting first.
    useAppStore.getState().resetAll();
    useAppStore.setState(seed as SetStateParam);

    return () => {
      useAppStore.getState().resetAll();
    };
  }, [seed]);

  return <>{children}</>;
};
