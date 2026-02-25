import type { ReactNode } from "react";

import { cn } from "../lib/cn";
import { Footer } from "./Footer";

type MobileBottomStripProps = {
  /** Content for the action row (e.g. CTA buttons). */
  children: ReactNode;
  /** Optional class for the action row layout (e.g. "flex justify-end" or "flex items-center gap-4"). */
  actionRowClassName?: string;
};

/**
 * Fixed bottom strip shown on mobile only. Renders an action row (CTAs) and the app Footer.
 * Use with scrollable content that has bottom padding (e.g. pb-[120px] lg:pb-0) so content isn't hidden behind this strip.
 */
export function MobileBottomStrip({ children, actionRowClassName }: MobileBottomStripProps) {
  return (
    <div className="fixed right-0 bottom-0 left-0 z-20 flex flex-col border-t border-[#e5e5e5] bg-[#f4f5f4] lg:hidden">
      <div className={cn("px-3 py-3 sm:px-4 sm:py-4", actionRowClassName)}>{children}</div>
      <Footer />
    </div>
  );
}
