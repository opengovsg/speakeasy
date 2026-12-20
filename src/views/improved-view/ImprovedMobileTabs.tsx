import { Check, Copy } from "lucide-react";

import { cn } from "../../lib/cn";

interface ImprovedMobileTabsProps {
  textTab: "original" | "improved";
  setTextTab: (tab: "original" | "improved") => void;
  copiedImproved: boolean;
  onCopyImproved: () => void;
}

export const ImprovedMobileTabs = ({
  textTab,
  setTextTab,
  copiedImproved,
  onCopyImproved,
}: ImprovedMobileTabsProps) => (
  <div className="flex min-h-[36px] shrink-0 items-center justify-between gap-3">
    <div
      className="flex w-fit shrink-0 rounded-full border border-border-ui bg-surface-muted p-1"
      role="tablist"
      aria-label="Choose view: Original or Improved version"
    >
      <button
        type="button"
        role="tab"
        id="original-tab"
        aria-selected={textTab === "original"}
        aria-controls="original-panel"
        onClick={() => {
          setTextTab("original");
        }}
        className={cn(
          "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
          textTab === "original"
            ? "bg-white text-brand shadow-sm"
            : "text-ink-secondary hover:text-ink-body-soft"
        )}
      >
        Original
      </button>
      <button
        type="button"
        role="tab"
        id="improved-tab"
        aria-selected={textTab === "improved"}
        aria-controls="improved-panel"
        onClick={() => {
          setTextTab("improved");
        }}
        className={cn(
          "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
          textTab === "improved"
            ? "bg-white text-brand shadow-sm"
            : "text-ink-secondary hover:text-ink-body-soft"
        )}
      >
        Improved version
      </button>
    </div>

    <button
      type="button"
      onClick={onCopyImproved}
      disabled={textTab !== "improved"}
      aria-hidden={textTab !== "improved"}
      tabIndex={textTab === "improved" ? 0 : -1}
      className={cn(
        "flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-medium whitespace-nowrap text-brand transition-colors hover:bg-brand-subtle",
        textTab === "improved"
          ? "pointer-events-auto cursor-pointer opacity-100"
          : "pointer-events-none opacity-0"
      )}
    >
      {copiedImproved ? (
        <>
          <Check className="size-3.5 shrink-0" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="size-3.5 shrink-0" />
          Copy
        </>
      )}
    </button>
  </div>
);
