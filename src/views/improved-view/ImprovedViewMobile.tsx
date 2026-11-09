import { Check, ChevronRight, CircleHelp, Copy, Plus } from "lucide-react";

import { AnalysisTextViewer } from "../../components/AnalysisTextViewer";
import { Footer } from "../../components/Footer";
import { ImprovedVersionViewer } from "../../components/ImprovedVersionViewer";
import type { ChangeType } from "../../lib/changeTypes";
import { cn } from "../../lib/cn";
import type { Replacement } from "../../lib/types";
import { plural } from "../../utils/plural";
import { getEducationLevel } from "../../utils/textAnalysis";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";

export interface ImprovedViewMobileProps {
  totalChangesCount: number;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  originalText: string;
  improvedVersion: string;
  detectedLongSentences: string[];
  detectedAcronyms: string[];
  replacements: Replacement[];
  changesMade: ChangeType[];
  textTab: "original" | "improved";
  setTextTab: (tab: "original" | "improved") => void;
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

export const ImprovedViewMobile = ({
  totalChangesCount,
  metrics,
  improvedMetrics,
  originalText,
  improvedVersion,
  detectedLongSentences,
  detectedAcronyms,
  replacements,
  textTab,
  setTextTab,
  copiedImproved,
  onCopyImproved,
  updateImprovedContent,
  onOpenMethodology,
  onOpenStartNew,
  onOpenResults,
  preloadMethodologyModal,
  preloadStartNewModal,
  preloadAnimatedModal,
}: ImprovedViewMobileProps) => (
  <>
    {/* Tablet and below: 3 sections within the view (hero, editor, sticky footer) */}
    <div className="flex min-h-0 w-full flex-1 flex-col lg:hidden">
      <div className="flex min-h-0 flex-1 flex-col border border-[#ddd]">
        {/* Hero */}
        <div className="shrink-0 bg-[#fdfdfd] p-6">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1
                className="text-[24px] leading-[100%] text-[#1A201B] sm:text-[40px]"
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
                className="flex cursor-pointer touch-manipulation items-center gap-2 rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]"
              >
                <Plus className="h-4 w-4" />
                <span>Start new</span>
              </button>
            </div>

            {/* Reading level & changes trigger */}
            <div className="relative">
              <div className="w-full overflow-hidden rounded-md border border-[#ddd] bg-white text-left">
                <div className="flex flex-col gap-2 p-3">
                  <div className="mb-2">
                    <div className="mb-0.5 flex items-center gap-1.5 sm:mb-1">
                      <h3 className="text-[15px] font-semibold text-[#333] sm:text-[16px]">
                        Reading level
                      </h3>
                      <button
                        type="button"
                        onClick={onOpenMethodology}
                        onMouseEnter={preloadMethodologyModal}
                        onFocus={preloadMethodologyModal}
                        onTouchStart={preloadMethodologyModal}
                        className="shrink-0 cursor-pointer touch-manipulation text-[#2c492e] hover:text-[#1f3321]"
                        aria-label="How we calculate reading level"
                      >
                        <CircleHelp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                    </div>
                    <p className="text-[12px] text-[#606060] sm:text-[12px]">
                      Target: Secondary 1-2.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#f8f8f8] p-2">
                      <span className="text-[12px] tracking-wide text-[#606060] uppercase">
                        Before
                      </span>
                      <span className="flex flex-col gap-0.5 text-[13px] leading-tight font-medium wrap-break-word text-[#606060]">
                        {metrics ? (
                          <>
                            <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                            <span className="text-[12px] text-[#606060]">
                              Reading ease: {Math.round(metrics.readingEase)}/100
                            </span>
                          </>
                        ) : (
                          "N/A"
                        )}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#ebf1eb] p-2">
                      <span className="text-[12px] tracking-wide text-[#606060] uppercase">
                        After
                      </span>
                      <span className="flex flex-col gap-0.5 text-[13px] leading-tight font-semibold wrap-break-word text-[#2c492e]">
                        {improvedMetrics ? (
                          <>
                            <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                            <span className="text-[12px] text-[#2c492e]">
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

                {/* Only the changes bar should open the results modal */}
                <button
                  type="button"
                  onClick={onOpenResults}
                  onMouseEnter={preloadAnimatedModal}
                  onFocus={preloadAnimatedModal}
                  onTouchStart={preloadAnimatedModal}
                  className="flex w-full cursor-pointer touch-manipulation items-center justify-between gap-2 border-t border-[#eee] px-3 py-2.5 text-left transition-colors hover:bg-[#f8f8f8] active:bg-[#f0f0f0]"
                  aria-label="Open reading level and changes"
                >
                  <span className="text-[13px] text-[#606060]">
                    {totalChangesCount} change{plural(totalChangesCount)} made
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#999]" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Rich text editor area */}
        <div className="min-h-120 flex-1 bg-[rgba(100,123,105,1)] p-6">
          <div className="flex h-full min-h-0 flex-col gap-3">
            <div className="flex min-h-[36px] shrink-0 items-center justify-between gap-3">
              <div
                className="flex w-fit shrink-0 rounded-full border border-[#ddd] bg-[#eee] p-1"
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
                    "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2",
                    textTab === "original"
                      ? "bg-white text-[#2c492e] shadow-sm"
                      : "text-[#606060] hover:text-[#333]"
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
                    "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2",
                    textTab === "improved"
                      ? "bg-white text-[#2c492e] shadow-sm"
                      : "text-[#606060] hover:text-[#333]"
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
                  "flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-medium whitespace-nowrap text-[#2c492e] transition-colors hover:bg-[#ebf1eb]",
                  textTab === "improved"
                    ? "pointer-events-auto cursor-pointer opacity-100"
                    : "pointer-events-none opacity-0"
                )}
              >
                {copiedImproved ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <div className="min-h-0 flex-1">
              <div
                id="original-panel"
                role="tabpanel"
                aria-labelledby="original-tab"
                hidden={textTab !== "original"}
                className="h-full min-h-0 overflow-hidden"
              >
                {textTab === "original" ? (
                  <AnalysisTextViewer
                    content={originalText}
                    longSentences={detectedLongSentences}
                    acronyms={detectedAcronyms}
                  />
                ) : null}
              </div>

              <div
                id="improved-panel"
                role="tabpanel"
                aria-labelledby="improved-tab"
                hidden={textTab !== "improved"}
                className="h-full min-h-0 overflow-hidden"
              >
                {textTab === "improved" ? (
                  <ImprovedVersionViewer
                    content={improvedVersion}
                    originalContent={originalText}
                    replacements={replacements}
                    onContentChange={updateImprovedContent}
                    showToolbar={false}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Footer (sticky bottom within the view) */}
        <div className="flex shrink-0 items-start justify-center gap-5 self-stretch rounded-none border-t border-[#e5e5e5] bg-[#f4f5f4] px-6 py-3">
          <Footer />
        </div>
      </div>
    </div>
  </>
);
