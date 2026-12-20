import { ChevronRight, CircleHelp, Plus } from "lucide-react";

import { plural } from "../../utils/plural";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { ImprovedReadingLevelPairCompact } from "./ImprovedReadingLevelPair";

interface ImprovedMobileHeroProps {
  totalChangesCount: number;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  onOpenMethodology: () => void;
  onOpenStartNew: () => void;
  onOpenResults: () => void;
  preloadMethodologyModal: () => void;
  preloadStartNewModal: () => void;
  preloadAnimatedModal: () => void;
}

export const ImprovedMobileHero = ({
  totalChangesCount,
  metrics,
  improvedMetrics,
  onOpenMethodology,
  onOpenStartNew,
  onOpenResults,
  preloadMethodologyModal,
  preloadStartNewModal,
  preloadAnimatedModal,
}: ImprovedMobileHeroProps) => (
  <div className="shrink-0 bg-surface-elevated p-6">
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          className="text-[24px] leading-[100%] text-ink sm:text-[40px]"
          style={{ fontFamily: "Instrument Serif" }}
        >
          Improved
        </h1>
        <button
          type="button"
          onClick={onOpenStartNew}
          onMouseEnter={preloadStartNewModal}
          onFocus={preloadStartNewModal}
          onTouchStart={preloadStartNewModal}
          className="flex cursor-pointer touch-manipulation items-center gap-2 rounded-md bg-brand px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-brand-hover"
        >
          <Plus className="size-4" />
          <span>Start new</span>
        </button>
      </div>

      <div className="relative">
        <div className="w-full overflow-hidden rounded-md border border-border-ui bg-white text-left">
          <div className="flex flex-col gap-2 p-3">
            <div className="mb-2">
              <div className="mb-0.5 flex items-center gap-1.5 sm:mb-1">
                <h3 className="text-[15px] font-semibold text-ink-body-soft sm:text-[16px]">
                  Reading level
                </h3>
                <button
                  type="button"
                  onClick={onOpenMethodology}
                  onMouseEnter={preloadMethodologyModal}
                  onFocus={preloadMethodologyModal}
                  onTouchStart={preloadMethodologyModal}
                  className="shrink-0 cursor-pointer touch-manipulation text-brand hover:text-brand-hover"
                  aria-label="How we calculate reading level"
                >
                  <CircleHelp className="size-3.5 sm:size-4" />
                </button>
              </div>
              <p className="text-[12px] text-ink-secondary">Target: Secondary 1-2.</p>
            </div>
            <ImprovedReadingLevelPairCompact metrics={metrics} improvedMetrics={improvedMetrics} />
          </div>

          <button
            type="button"
            onClick={onOpenResults}
            onMouseEnter={preloadAnimatedModal}
            onFocus={preloadAnimatedModal}
            onTouchStart={preloadAnimatedModal}
            className="flex w-full cursor-pointer touch-manipulation items-center justify-between gap-2 border-t border-border-muted px-3 py-2.5 text-left transition-colors hover:bg-surface-soft active:bg-surface-active"
            aria-label="Open reading level and changes"
          >
            <span className="text-[13px] text-ink-secondary">
              {totalChangesCount} change{plural(totalChangesCount)} made
            </span>
            <ChevronRight className="size-4 shrink-0 text-ink-icon" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  </div>
);
