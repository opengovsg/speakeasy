import { CircleHelp } from "lucide-react";

import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { AnalyzedAcronymsCard } from "./AnalyzedAcronymsCard";
import { AnalyzedLongSentencesCard } from "./AnalyzedLongSentencesCard";
import { AnalyzedReadingLevelStats } from "./AnalyzedReadingLevelStats";

interface AnalyzedDesktopCardsProps {
  metrics: ReadabilityMetrics | null;
  educationLevel: { level: string } | null;
  detectedAcronyms: string[];
  onOpenMethodology: () => void;
  preloadMethodologyModal: () => void;
}

export const AnalyzedDesktopCards = ({
  metrics,
  educationLevel,
  detectedAcronyms,
  onOpenMethodology,
  preloadMethodologyModal,
}: AnalyzedDesktopCardsProps) => (
  <div className="mt-6 flex flex-col gap-4 lg:gap-5">
    <div className="hidden shrink-0 rounded-md border border-border-ui bg-white p-5 lg:block">
      <div className="mb-6">
        <div className="mb-0.5 flex items-center gap-2">
          <h3 className="text-[17px] font-semibold text-ink-body-soft sm:text-[20px]">
            Reading level
          </h3>
          <button
            type="button"
            onClick={onOpenMethodology}
            onMouseEnter={preloadMethodologyModal}
            onFocus={preloadMethodologyModal}
            onTouchStart={preloadMethodologyModal}
            className="cursor-pointer touch-manipulation text-brand hover:text-brand-hover"
            aria-label="How we calculate reading level"
          >
            <CircleHelp className="size-4 sm:size-5" />
          </button>
        </div>
        <p className="text-[12px] text-ink-secondary sm:text-[12px] lg:text-[14px]">
          Recommended target: Secondary 1-2.
        </p>
      </div>
      <AnalyzedReadingLevelStats metrics={metrics} educationLevel={educationLevel} />
    </div>

    {metrics ? (
      <>
        <AnalyzedLongSentencesCard metrics={metrics} />
        <AnalyzedAcronymsCard detectedAcronyms={detectedAcronyms} />
      </>
    ) : null}
  </div>
);
