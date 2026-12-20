import { CircleHelp, Plus } from "lucide-react";

import { AnalysisTextViewer } from "../../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../../components/ImprovedVersionViewer";
import type { ChangeType } from "../../lib/changeTypes";
import type { Replacement } from "../../lib/types";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { ImprovedChangesList } from "./ImprovedChangesList";
import { ImprovedReadingLevelPair } from "./ImprovedReadingLevelPair";

export interface ImprovedViewDesktopProps {
  totalChangesCount: number;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  originalText: string;
  improvedVersion: string;
  detectedLongSentences: string[];
  detectedAcronyms: string[];
  replacements: Replacement[];
  changesMade: ChangeType[];
  copiedImproved: boolean;
  onCopyImproved: () => void;
  updateImprovedContent: (content: string) => void;
  onOpenMethodology: () => void;
  onOpenStartNew: () => void;
  onOpenResults: () => void;
  preloadMethodologyModal: () => void;
  preloadStartNewModal: () => void;
  preloadAnimatedModal: () => void;
}

export const ImprovedViewDesktop = ({
  totalChangesCount: _totalChangesCount,
  metrics,
  improvedMetrics,
  originalText,
  improvedVersion,
  detectedLongSentences,
  detectedAcronyms,
  replacements,
  changesMade,
  copiedImproved,
  onCopyImproved,
  updateImprovedContent,
  onOpenMethodology,
  onOpenStartNew,
  onOpenResults: _onOpenResults,
  preloadMethodologyModal,
  preloadStartNewModal,
  preloadAnimatedModal: _preloadAnimatedModal,
}: ImprovedViewDesktopProps) => (
  <>
    {/* Desktop (lg+): keep existing layout */}
    <div className="mx-auto hidden min-h-0 w-full max-w-342.25 flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:flex lg:p-6">
      {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
      <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:overflow-visible lg:pb-0">
        {/* Main container: header + 3-column grid */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-border-ui bg-white lg:h-[calc(100vh-222px)]">
          {/* Header row: title + Start new (inside container) */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 p-7">
            <h1
              className="text-[24px] leading-[28px] text-ink lg:text-[32px] lg:leading-[36px]"
              style={{ fontFamily: "Instrument Serif" }}
            >
              Improved version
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

          {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
          <div className="flex min-h-0 flex-1 grid-cols-12 flex-col-reverse gap-3 overflow-y-scroll px-3 pt-0 pb-3 sm:gap-5 sm:px-7 sm:pb-5 lg:grid lg:h-0 lg:grid-cols-[minmax(0,30fr)_minmax(0,35fr)_minmax(0,35fr)] lg:flex-col lg:gap-5 lg:px-7 lg:pb-7">
            {/* Left side (40%): title, Start new, Reading level, Changes made — same order as AnalyzedView */}
            <div className="flex shrink-0 flex-col lg:col-span-1 lg:h-full lg:min-h-0 lg:overflow-y-auto">
              <div className="flex h-full flex-col bg-surface-elevated p-7 lg:p-0">
                {/* Desktop: Reading level card */}
                <div className="shrink-0 lg:block">
                  <div className="rounded-md bg-white">
                    <div className="mb-2 sm:mb-3 lg:mb-6">
                      <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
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
                    <ImprovedReadingLevelPair metrics={metrics} improvedMetrics={improvedMetrics} />
                  </div>
                </div>

                {/* Desktop: Changes made */}
                <div className="mt-6 min-h-0 flex-1 flex-col overflow-hidden lg:flex">
                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md bg-white">
                    <h3 className="mb-3 text-[17px] font-semibold text-ink-body-soft sm:mb-4 sm:text-[20px]">
                      Changes made
                    </h3>
                    <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
                      <ImprovedChangesList changesMade={changesMade} metrics={metrics} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle column: Original */}
            <div className="flex-col bg-surface-elevated lg:col-span-1 lg:flex lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="flex h-0 min-h-0 flex-1 flex-col gap-1 lg:p-0">
                <div className="flex shrink-0 items-center justify-between gap-3 px-1">
                  <h2 className="mb-2 shrink-0 text-[20px] font-semibold text-ink-body-soft">
                    Original
                  </h2>
                </div>
                <div className="h-0 min-h-0 flex-1 overflow-hidden">
                  <AnalysisTextViewer
                    content={originalText}
                    longSentences={detectedLongSentences}
                    acronyms={detectedAcronyms}
                  />
                </div>
              </div>
            </div>

            {/* Right column: Improved */}
            <div className="flex-col bg-surface-elevated lg:col-span-1 lg:flex lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="flex h-0 min-h-0 flex-1 flex-col gap-1 lg:p-0">
                <div className="flex shrink-0 items-center justify-between gap-3 px-1">
                  <h2 className="mb-2 shrink-0 text-[20px] font-semibold text-ink-body-soft">
                    Improved version
                  </h2>
                </div>
                <div className="h-0 min-h-0 flex-1 overflow-hidden">
                  <ImprovedVersionViewer
                    content={improvedVersion}
                    originalContent={originalText}
                    replacements={replacements}
                    onContentChange={updateImprovedContent}
                    onCopy={onCopyImproved}
                    copied={copiedImproved}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </>
);
