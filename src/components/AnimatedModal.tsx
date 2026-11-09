/**
 * AnimatedModal — full-screen overlay with a slide-up panel on mobile/tablet and
 * centered dialog on desktop (lg+). Content scrolls inside the panel; bottom
 * padding accounts for safe areas and curved screens so the last section is never cut off.
 */
import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import { X } from "lucide-react";

import { cn } from "../lib/cn";

/** Shared animation config for backdrop and panel. */
const MODAL_TRANSITION = {
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
  type: "tween" as const,
};

/** Base styles for the inner panel: sheet on mobile/tablet (rounded top), card on desktop (lg+). */
const DEFAULT_PANEL_CLASS =
  "bg-white rounded-t-xl lg:rounded-lg w-full max-w-full lg:max-w-lg min-h-[60vh] max-h-[90vh] lg:min-h-[50vh] lg:max-h-[85vh] overflow-hidden flex flex-col shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)]";

export interface AnimatedModalProps extends Record<string, unknown> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: React.ReactNode;
  /** Optional key for AnimatePresence (useful when multiple modals exist in the tree). */
  modalKey?: string;
  /** Extra class names for the inner panel (e.g. max-w-2xl, different min/max height). */
  panelClassName?: string;
  /** Extra class names for the scrollable content area. */
  contentClassName?: string;
}

export const AnimatedModal = ({
  isOpen,
  onClose,
  title,
  titleId,
  children,
  modalKey = "animated-modal",
  panelClassName,
  contentClassName,
}: AnimatedModalProps) => (
  <LazyMotion features={domAnimation}>
    <AnimatePresence>
      {isOpen ? (
        /* Backdrop: full-screen overlay; bottom-aligned on mobile/tablet, centered on desktop (lg+). */
        <m.div
          key={modalKey}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 lg:items-center lg:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_TRANSITION}
          onClick={onClose}
        >
          {/* Panel: slides up from bottom on mobile/tablet, fades in on desktop (lg+). */}
          <m.div
            className={cn(DEFAULT_PANEL_CLASS, panelClassName)}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={MODAL_TRANSITION}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <dialog open className="contents" aria-labelledby={titleId}>
              {/* Header: sticky title + close button. */}
              <div className="sticky top-0 flex shrink-0 items-center justify-between gap-2 border-b border-[#e5e5e5] bg-white px-3 py-3 lg:px-6 lg:py-4">
                <h2
                  id={titleId}
                  className="min-w-0 flex-1 text-[16px] font-semibold text-[#333333] lg:text-[20px]"
                >
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="-m-2 flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center text-[#999999] transition-colors hover:text-[#333333] lg:m-0"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {/* Scrollable content: extra bottom padding so last section isn't cut off on curved/safe-area screens. */}
              <div
                className={cn(
                  "min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 lg:p-6",
                  "pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pb-[calc(4rem+env(safe-area-inset-bottom))]",
                  contentClassName
                )}
              >
                {children}
              </div>
            </dialog>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  </LazyMotion>
);
