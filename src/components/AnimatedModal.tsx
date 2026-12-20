/**
 * AnimatedModal — full-screen overlay with a slide-up panel on mobile/tablet and
 * centered dialog on desktop (lg+). Content scrolls inside the panel; bottom
 * padding accounts for safe areas and curved screens so the last section is never cut off.
 */
import { usePresence } from "../hooks/usePresence";
import { cn } from "../lib/cn";
import { AnimatedModalPanel } from "./AnimatedModalPanel";

const EXIT_MS = 180;

export interface AnimatedModalProps extends Record<string, unknown> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: React.ReactNode;
  /** Optional key when multiple modals exist in the tree. */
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
  const { present, shown } = usePresence(isOpen, EXIT_MS);

  if (!present) {
    return null;
  }

  return (
    /* Backdrop: full-screen overlay; bottom-aligned on mobile/tablet, centered on desktop (lg+). */
    <div
      key={modalKey}
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 transition-opacity duration-180 lg:items-center lg:p-4",
        shown ? "opacity-100" : "opacity-0"
      )}
      role="presentation"
      onClick={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <AnimatedModalPanel
        shown={shown}
        onClose={onClose}
        title={title}
        titleId={titleId}
        panelClassName={panelClassName}
        contentClassName={contentClassName}
      >
        {children}
      </AnimatedModalPanel>
    </div>
  );
};
