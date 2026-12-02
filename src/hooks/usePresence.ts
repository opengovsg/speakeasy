import { useEffect, useState } from "react";

import { stepPresence } from "../lib/uiMachine";
import type { PresenceState } from "../lib/uiMachine";

/** Keep a node mounted until its exit transition finishes. */
export function usePresence(open: boolean, ms: number) {
  const [state, setState] = useState<PresenceState>(open ? "entering" : "closed");

  if (open && (state === "closed" || state === "exiting")) {
    setState(stepPresence(state, "open"));
  } else if (!open && (state === "entering" || state === "open")) {
    setState(stepPresence(state, "close"));
  }

  useEffect(() => {
    if (state !== "entering") {
      return () => {
        void 0;
      };
    }

    const frame = requestAnimationFrame(() => {
      setState((current) => stepPresence(current, "entered"));
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [state]);

  useEffect(() => {
    if (state !== "exiting") {
      return () => {
        void 0;
      };
    }

    const timer = window.setTimeout(() => {
      setState((current) => stepPresence(current, "exited"));
    }, ms);

    return () => {
      window.clearTimeout(timer);
    };
  }, [ms, state]);

  return { present: state !== "closed", shown: state === "open" };
}
