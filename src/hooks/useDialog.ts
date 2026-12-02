import { useCallback, useEffect, useState } from "react";

import { stepCopy, stepDialog } from "../lib/uiMachine";
import type { CopyState, DialogState } from "../lib/uiMachine";

/** Lazy dialog: unmounted until first open, then stays mounted so it can animate closed. */
export function useDialog(closeOnEscape = false) {
  const [state, setState] = useState<DialogState>("unmounted");

  const open = useCallback(() => {
    setState((current) => stepDialog(current, "open"));
  }, []);

  const close = useCallback(() => {
    setState((current) => stepDialog(current, "close"));
  }, []);

  useEffect(() => {
    if (!closeOnEscape || state !== "open") {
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
  }, [close, closeOnEscape, state]);

  return {
    handleClose: close,
    handleOpen: open,
    isMounted: state !== "unmounted",
    isOpen: state === "open",
  };
}

/** Clipboard confirmation that returns to idle after `ms`. */
export function useCopyFeedback(ms: number) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state !== "copied") {
      return () => {
        void 0;
      };
    }

    const timeoutId = window.setTimeout(() => {
      setState((current) => stepCopy(current, "clear"));
    }, ms);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [ms, state]);

  const markCopied = useCallback(() => {
    setState((current) => stepCopy(current, "copy"));
  }, []);

  return { copied: state === "copied", markCopied };
}
