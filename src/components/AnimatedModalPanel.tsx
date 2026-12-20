import { X } from "lucide-react";

import { cn } from "../lib/cn";

/** Base styles for the inner panel: sheet on mobile/tablet (rounded top), card on desktop (lg+). */
const DEFAULT_PANEL_CLASS =
  "bg-white rounded-t-xl lg:rounded-lg w-full max-w-full lg:max-w-lg min-h-[60vh] max-h-[90vh] lg:min-h-[50vh] lg:max-h-[85vh] overflow-hidden flex flex-col shadow-modal";

interface AnimatedModalPanelProps {
  shown: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: React.ReactNode;
  panelClassName?: string;
  contentClassName?: string;
}

export const AnimatedModalPanel = ({
  shown,
  onClose,
  title,
  titleId,
  children,
  panelClassName,
  contentClassName,
}: AnimatedModalPanelProps) => (
  /* Panel: slides up from bottom on mobile/tablet, fades in on desktop (lg+). */
  <div
    className={cn(
      DEFAULT_PANEL_CLASS,
      panelClassName,
      "transition-transform duration-180",
      shown ? "translate-y-0" : "translate-y-full"
    )}
    role="presentation"
    onClick={(e) => {
      e.stopPropagation();
    }}
    onKeyDown={(e) => {
      e.stopPropagation();
    }}
  >
    <dialog open className="contents" aria-labelledby={titleId}>
      {/* Header: sticky title + close button. */}
      <div className="sticky top-0 flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-white p-3 lg:px-6 lg:py-4">
        <h2
          id={titleId}
          className="min-w-0 flex-1 text-[16px] font-semibold text-ink-body lg:text-[20px]"
        >
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="-m-2 flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center text-ink-faint transition-colors hover:text-ink-body lg:m-0"
          aria-label="Close"
        >
          <X className="size-5" />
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
  </div>
);
