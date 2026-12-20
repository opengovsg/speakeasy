import { ArrowLeft, ChevronRight, CircleHelp } from "lucide-react";

import { plural } from "../../utils/plural";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { AnalyzedReadingLevelStats } from "./AnalyzedReadingLevelStats";

interface AnalyzedMobileHeroProps {
  metrics: ReadabilityMetrics | null;
  educationLevel: { level: string } | null;
  detectedAcronyms: string[];
  isGenerating: boolean;
  onBack: () => void;
  onOpenMethodology: () => void;
  onOpenResults: () => void;
  preloadMethodologyModal: () => void;
  preloadAnimatedModal: () => void;
}

export const AnalyzedMobileHero = ({
  metrics,
  educationLevel,
  detectedAcronyms,
  isGenerating,
  onBack,
  onOpenMethodology,
  onOpenResults,
  preloadMethodologyModal,
  preloadAnimatedModal,
}: AnalyzedMobileHeroProps) => (
  <div className="shrink-0 bg-surface-elevated p-6">
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          className="text-[24px] text-ink sm:text-[40px] sm:leading-[40px]"
          style={{ fontFamily: "Instrument Serif" }}
        >
          Analysis
        </h1>
        <button
          type="button"
          onClick={() => {
            onBack();
          }}
          disabled={isGenerating}
          className="flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[14px] font-medium text-brand transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft className="size-4" />
          Edit text
        </button>
      </div>

      <div className="flex shrink-0 flex-col overflow-hidden rounded-md border border-border-ui bg-white">
        <div className="p-3 sm:p-4">
          <div className="mb-2 sm:mb-4">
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

          <AnalyzedReadingLevelStats metrics={metrics} educationLevel={educationLevel} />
        </div>

        {metrics ? (
          <div className="shrink-0 border-t border-border-ui">
            <button
              type="button"
              onClick={onOpenResults}
              onMouseEnter={preloadAnimatedModal}
              onFocus={preloadAnimatedModal}
              onTouchStart={preloadAnimatedModal}
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-black/3 active:bg-black/5 sm:p-4"
            >
              <div className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink-body-soft sm:text-[15px]">
                  Analysis details
                </span>
                <span className="mt-0.5 block text-[12px] text-ink-secondary sm:text-[13px]">
                  {metrics.longSentences} long sentence{plural(metrics.longSentences)} ·{" "}
                  {detectedAcronyms.length} acronym{plural(detectedAcronyms.length)}
                </span>
              </div>
              <ChevronRight className="size-4 shrink-0 text-ink-icon" aria-hidden />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  </div>
);
