import { useCallback, useEffect } from "react";

import { copyMachine, dialogMachine } from "../lib/uiMachine";
import { useActor } from "./useActor";

/** Lazy dialog: unmounted until first open, then stays mounted so it can animate closed. */
export function useDialog(closeOnEscape = false) {
  const { send, snapshot } = useActor(dialogMachine);

  const open = useCallback(() => {
    send({ type: "OPEN" });
  }, [send]);

  const close = useCallback(() => {
    send({ type: "CLOSE" });
  }, [send]);

  const isOpen = snapshot.matches("open");

  useEffect(() => {
    if (!closeOnEscape || !isOpen) {
      return () => {
        void 0;
      };
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [close, closeOnEscape, isOpen]);

  return {
    handleClose: close,
    handleOpen: open,
    isMounted: !snapshot.matches("unmounted"),
    isOpen,
  };
}

/** Clipboard confirmation that returns to idle after `ms`. */
export function useCopyFeedback(ms: number) {
  const { send, snapshot } = useActor(copyMachine);
  const copied = snapshot.matches("copied");

  useEffect(() => {
    if (!copied) {
      return () => {
        void 0;
      };
    }

    const timeoutId = window.setTimeout(() => {
      send({ type: "CLEAR" });
    }, ms);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [copied, ms, send]);

  const markCopied = useCallback(() => {
    send({ type: "COPY" });
  }, [send]);

  return { copied, markCopied };
}
