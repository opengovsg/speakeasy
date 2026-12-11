import { useEffect } from "react";

import { presenceMachine } from "../lib/uiMachine";
import { useActor } from "./useActor";

/** Keep a node mounted until its exit transition finishes. */
export function usePresence(open: boolean, ms: number) {
  const { send, snapshot } = useActor(presenceMachine, (actor) => {
    if (open) {
      actor.send({ type: "OPEN" });
    }
  });

  if (open && (snapshot.matches("closed") || snapshot.matches("exiting"))) {
    send({ type: "OPEN" });
  } else if (!open && (snapshot.matches("entering") || snapshot.matches("open"))) {
    send({ type: "CLOSE" });
  }

  useEffect(() => {
    if (!snapshot.matches("entering")) {
      return () => {
        void 0;
      };
    }

    const frame = requestAnimationFrame(() => {
      send({ type: "ENTERED" });
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [send, snapshot]);

  useEffect(() => {
    if (!snapshot.matches("exiting")) {
      return () => {
        void 0;
      };
    }

    const timer = window.setTimeout(() => {
      send({ type: "EXITED" });
    }, ms);

    return () => {
      window.clearTimeout(timer);
    };
  }, [ms, send, snapshot]);

  return { present: !snapshot.matches("closed"), shown: snapshot.matches("open") };
}
