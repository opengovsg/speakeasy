import { useEffect, useState } from "react";

/** Keep a node mounted until its exit transition finishes. */
export function usePresence(open: boolean, ms: number) {
  const [present, setPresent] = useState(open);
  const [entered, setEntered] = useState(false);

  if (open && !present) {
    setPresent(true);
  }

  if (!open && entered) {
    setEntered(false);
  }

  useEffect(() => {
    if (!open || !present) {
      return () => {
        void 0;
      };
    }

    const frame = requestAnimationFrame(() => {
      setEntered(true);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open, present]);

  useEffect(() => {
    if (open || !present) {
      return () => {
        void 0;
      };
    }

    const timer = window.setTimeout(() => {
      setPresent(false);
    }, ms);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, present, ms]);

  return { present, shown: open && entered };
}
