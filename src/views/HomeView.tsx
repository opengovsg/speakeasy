import { useEffect } from "react";

import { leaveGeneration, useAppStore } from "../stores/appStore";
import { AnalyzedView } from "./AnalyzedView";
import { DefaultView } from "./DefaultView";
import { ImprovedView } from "./ImprovedView";

export const HomeView = () => {
  const { viewStep } = useAppStore();

  useEffect(
    () => () => {
      leaveGeneration();
    },
    []
  );

  switch (viewStep) {
    case "improved": {
      return <ImprovedView />;
    }

    case "analyzed": {
      return <AnalyzedView />;
    }

    case "default": {
      return <DefaultView />;
    }

    default: {
      const _exhaustiveCheck: never = viewStep;

      return _exhaustiveCheck;
    }
  }
};
