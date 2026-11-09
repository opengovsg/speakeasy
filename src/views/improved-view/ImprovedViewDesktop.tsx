import { CircleHelp, Plus } from "lucide-react";

import { AnalysisTextViewer } from "../../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../../components/ImprovedVersionViewer";
import { CHANGE_TYPE_LABELS } from "../../lib/changeTypes";
import type { ChangeType } from "../../lib/changeTypes";
import type { Replacement } from "../../lib/types";
import { getEducationLevel } from "../../utils/textAnalysis";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";

const bulletBase = "shrink-0 text-[14px] leading-normal text-[#606060]";
const textBase = "text-[14px] leading-normal wrap-break-word min-w-0 text-[#606060]";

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
    <div className="mx-auto hidden min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:flex lg:p-6">
      {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
      <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:overflow-visible lg:pb-0">
        {/* Main container: header + 3-column grid */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-[#ddd] bg-white lg:h-[calc(100vh-222px)] lg:min-h-0">
          {/* Header row: title + Start new (inside container) */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 p-7">
            <h1
              className="text-[24px] leading-[28px] text-[#1A201B] lg:text-[32px] lg:leading-[36px]"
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
              className="flex cursor-pointer touch-manipulation items-center gap-2 rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]"
            >
              <Plus className="h-4 w-4" />
              <span>Start new</span>
            </button>
          </div>

          {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
          <div className="flex min-h-0 flex-1 grid-cols-12 flex-col-reverse gap-3 overflow-y-scroll px-3 pt-0 pb-3 sm:gap-5 sm:px-7 sm:pt-0 sm:pb-5 lg:grid lg:h-0 lg:grid-cols-[minmax(0,30fr)_minmax(0,35fr)_minmax(0,35fr)] lg:flex-col lg:gap-5 lg:px-7 lg:pt-0 lg:pb-7">
            {/* Left side (40%): title, Start new, Reading level, Changes made — same order as AnalyzedView */}
            <div className="flex shrink-0 flex-col lg:col-span-1 lg:h-full lg:min-h-0 lg:overflow-y-auto">
              <div className="flex h-full flex-col bg-[#fdfdfd] p-7 lg:p-0">
                {/* Desktop: Reading level card */}
                <div className="shrink-0 lg:block">
                  <div className="rounded-md bg-white">
                    <div className="mb-2 sm:mb-3 lg:mb-6">
                      <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                        <h3 className="text-[17px] font-semibold text-[#333] sm:text-[20px]">
                          Reading level
                        </h3>
                        <button
                          type="button"
                          onClick={onOpenMethodology}
                          onMouseEnter={preloadMethodologyModal}
                          onFocus={preloadMethodologyModal}
                          onTouchStart={preloadMethodologyModal}
                          className="cursor-pointer touch-manipulation text-[#2c492e] hover:text-[#1f3321]"
                          aria-label="How we calculate reading level"
                        >
                          <CircleHelp className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                      </div>
                      <p className="text-[12px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                        Recommended target: Secondary 1-2.
                      </p>
                    </div>
                    <div className="flex gap-3 sm:gap-4">
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#f8f8f8] p-2.5 sm:p-3">
                        <span className="text-[12px] tracking-wide text-[#606060] uppercase sm:text-[14px]">
                          Before
                        </span>
                        <span className="flex flex-col gap-0.5 text-[14px] font-medium wrap-break-word text-[#606060]">
                          {metrics ? (
                            <>
                              <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                              <span className="text-[12px] text-[#606060] sm:text-[13px]">
                                Reading ease: {Math.round(metrics.readingEase)}/100
                              </span>
                            </>
                          ) : (
                            "N/A"
                          )}
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#ebf1eb] p-2.5 sm:p-3">
                        <span className="text-[12px] tracking-wide text-[#606060] uppercase sm:text-[14px]">
                          After
                        </span>
                        <span className="flex flex-col gap-0.5 text-[14px] font-semibold wrap-break-word text-[#2c492e]">
                          {improvedMetrics ? (
                            <>
                              <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                              <span className="text-[12px] text-[#2c492e] sm:text-[13px]">
                                Reading ease: {Math.round(improvedMetrics.readingEase)}/100
                              </span>
                            </>
                          ) : (
                            "N/A"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Desktop: Changes made */}
                <div className="mt-6 min-h-0 flex-1 flex-col overflow-hidden lg:flex">
                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md bg-white">
                    <h3 className="mb-3 text-[17px] font-semibold text-[#333] sm:mb-4 sm:text-[20px]">
                      Changes made
                    </h3>
                    <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
                      {changesMade.length === 0 ? (
                        <div className="py-8 text-center">
                          <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
                        </div>
                      ) : (
                        <>
                          {metrics ? (
                            <p className="mb-4 text-[14px] wrap-break-word text-[#606060]">
                              Your original text was at a{" "}
                              {getEducationLevel(metrics.gradeLevel).level} level.
                            </p>
                          ) : null}
                          <ul className="space-y-3 sm:space-y-3">
                            {changesMade.map((change) => (
                              <li
                                key={`desktop-${change}`}
                                className="flex min-w-0 items-baseline gap-2"
                              >
                                <span className={bulletBase}>•</span>
                                <span className={textBase}>{CHANGE_TYPE_LABELS[change]}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle column: Original */}
            <div className="flex-col bg-[#fdfdfd] lg:col-span-1 lg:flex lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="flex h-0 min-h-0 flex-1 flex-col gap-1 lg:p-0">
                <div className="flex shrink-0 items-center justify-between gap-3 px-1">
                  <h2 className="mb-2 shrink-0 text-[20px] font-semibold text-[#333]">Original</h2>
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
            <div className="flex-col bg-[#fdfdfd] lg:col-span-1 lg:flex lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="flex h-0 min-h-0 flex-1 flex-col gap-1 lg:p-0">
                <div className="flex shrink-0 items-center justify-between gap-3 px-1">
                  <h2 className="mb-2 shrink-0 text-[20px] font-semibold text-[#333]">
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
