/**
 * AnimatedModal — full-screen overlay with a slide-up panel on mobile and centered
 * dialog on larger screens. Content scrolls inside the panel; bottom padding
 * accounts for safe areas and curved screens so the last section is never cut off.
 */
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "../lib/cn";

/** Shared animation config for backdrop and panel. */
const MODAL_TRANSITION = {
  type: "tween" as const,
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

/** Base styles for the inner panel: sheet on mobile (rounded top), card on sm+. */
const DEFAULT_PANEL_CLASS =
  "bg-white rounded-t-xl sm:rounded-lg max-w-lg w-full min-h-[60vh] max-h-[90vh] sm:min-h-[50vh] sm:max-h-[85vh] overflow-hidden flex flex-col shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)]";

export interface AnimatedModalProps {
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
}: AnimatedModalProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        /* Backdrop: full-screen overlay; bottom-aligned on mobile, centered on sm+. */
        <motion.div
          key={modalKey}
          className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_TRANSITION}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Panel: slides up from bottom on mobile, fades in on sm+. */}
          <motion.div
            className={cn(DEFAULT_PANEL_CLASS, panelClassName)}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={MODAL_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: sticky title + close button. */}
            <div className="sticky top-0 bg-white border-b border-[#e5e5e5] px-3 py-3 sm:px-6 sm:py-4 flex items-center justify-between shrink-0 gap-2">
              <h2
                id={titleId}
                className="text-[#333333] text-[16px] sm:text-[20px] font-semibold min-w-0 flex-1"
              >
                {title}
              </h2>
              <button
                onClick={onClose}
                className="text-[#999999] hover:text-[#333333] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center -m-2 sm:m-0 touch-manipulation"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Scrollable content: extra bottom padding so last section isn't cut off on curved/safe-area screens. */}
            <div
              className={cn(
                "p-3 sm:p-6 overflow-y-auto flex-1 min-h-0 overscroll-contain",
                "pb-[calc(3rem+env(safe-area-inset-bottom))] sm:pb-[calc(4rem+env(safe-area-inset-bottom))]",
                contentClassName,
              )}
            >
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
