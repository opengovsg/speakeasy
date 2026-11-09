import type { ReactNode } from "react";
import { useLayoutEffect } from "react";

import type { AppSeed } from "../src/stores/appMachine";
import { hydrateApp, resetAll } from "../src/stores/appStore";

export function AppStoreProvider({
  seed,
  children,
}: {
  seed: AppSeed;
  children: ReactNode;
}): ReactNode {
  useLayoutEffect(() => {
    hydrateApp(seed);

    return () => {
      resetAll();
    };
  }, [seed]);

  return children;
}
