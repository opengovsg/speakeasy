import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEventListener } from "usehooks-ts";

import { cn } from "../lib/cn";

interface DisabledButtonPopoverProps {
  disabled: boolean;
  message: string;
  children: ReactNode;
  className?: string;
}

/**
 * Wraps a button and shows a popover on hover (or focus) when the button is disabled.
 * Renders the popover in a portal so it is never clipped by overflow.
 * Positions the popover above the button (fixed to viewport).
 */
export const DisabledButtonPopover = ({
  disabled,
  message,
  children,
  className,
}: DisabledButtonPopoverProps) => {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ bottom: number; left: number } | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPosition({
      bottom: window.innerHeight - rect.top + 8,
      left: rect.left + rect.width / 2,
    });
  };

  const isActive = open && disabled;
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  useLayoutEffect(() => {
    if (isActive) updatePosition();
  }, [isActive]);

  const handleScrollOrResize = () => {
    if (isActiveRef.current) updatePosition();
  };
  useEventListener("scroll", handleScrollOrResize, undefined, { capture: true });
  useEventListener("resize", handleScrollOrResize);

  const show = disabled && open;

  return (
    <>
      <div
        ref={wrapperRef}
        className={cn("relative inline-flex", className, disabled && "group")}
        onMouseEnter={() => disabled && setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocusCapture={(e) => {
          if (disabled && e.target instanceof HTMLElement && e.target.closest("button")) {
            setOpen(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        {children}
      </div>
      {show &&
        position &&
        createPortal(
          <div
            className="fixed z-9999 -translate-x-1/2 rounded-md border border-[#ddd] bg-[#333] px-3 py-2 text-[13px] whitespace-nowrap text-white shadow-md"
            role="tooltip"
            style={{ bottom: `${position.bottom}px`, left: `${position.left}px` }}
          >
            {message}
          </div>,
          document.body,
        )}
    </>
  );
};
