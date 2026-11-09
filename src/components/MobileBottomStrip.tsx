import type { ReactNode } from "react";

import { cn } from "../lib/cn";
import { Footer } from "./Footer";

interface MobileBottomStripProps {
  /** Content for the action row (e.g. CTA buttons). */
  children: ReactNode;
  /** Optional class for the action row layout (e.g. "flex justify-end" or "flex items-center gap-4"). */
  actionRowClassName?: string;
}

/**
 * Fixed bottom strip shown on mobile only. Renders an action row (CTAs) and the app Footer.
 * Use with scrollable content that has bottom padding (e.g. pb-[120px] lg:pb-0) so content isn't hidden behind this strip.
 */
export const MobileBottomStrip = ({ children, actionRowClassName }: MobileBottomStripProps) => (
  <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col border-t border-border-subtle bg-surface-app lg:hidden">
    <div className={cn("p-3 sm:p-4", actionRowClassName)}>{children}</div>
    <Footer />
  </div>
);
