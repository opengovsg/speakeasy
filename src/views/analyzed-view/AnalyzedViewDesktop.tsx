import { isEmpty } from "lodash-es";
import { ArrowLeft, ChevronRight, CircleHelp } from "lucide-react";

import { AnalysisEditor } from "../../components/AnalysisTextViewer";
import { plural } from "../../utils/plural";
import type { AnalyzedViewSectionProps } from "./analyzedViewSectionProps";

export const AnalyzedViewDesktop = ({
  text,
  metrics,
  educationLevel,
  generateDisabled,
  isGenerating,
  detectedAcronyms,
  detectedLongSentences,
  onTextChange,
  onGenerate,
  onBack,
  onOpenMethodology,
  onOpenResults,
  preloadMethodologyModal,
  preloadAnimatedModal,
}: AnalyzedViewSectionProps) => (
  <div className="mx-auto hidden min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:flex lg:p-6">
    {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
    <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:overflow-visible lg:pb-0">
      {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
      <div className="flex grid-cols-12 flex-col-reverse gap-3 overflow-hidden rounded-[12px] border border-[#ddd] sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:flex-col lg:gap-0">
        {/* Left side (40%): Analysis title, CTAs, cards, footer */}
        <div className="flex shrink-0 flex-col  bg-[#fdfdfd] lg:col-span-2 lg:h-full lg:min-h-0 lg:overflow-y-auto">
          <div className="flex h-full flex-col p-7 lg:border-r lg:border-[#ddd]">
            {/* Top section: title + Edit text to the right of header */}
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1
                  className="text-[24px] leading-[28px] text-[#1A201B] lg:text-[32px] lg:leading-[36px]"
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
                  className="flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[14px] font-medium text-[#2c492e] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Edit text
                </button>
              </div>
            </div>

            {/* Analysis cards */}
            <div className="mt-6 flex flex-col gap-4 lg:gap-5">
              {/* Mobile only: Reading level + Analysis details joined in one card */}
              <div className="flex shrink-0 flex-col overflow-hidden rounded-md border border-[#ddd] bg-white lg:hidden">
                <div className="p-3 sm:p-4">
                  <div className="mb-2 sm:mb-4">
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
                  {metrics ? (
                    <div className="grid grid-cols-2 gap-3 pt-2 sm:gap-4">
                      <div>
                        <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                          {educationLevel?.level ?? "—"}
                        </p>
                        <div className="text-[12px] font-medium text-[#606060] sm:text-[14px]">
                          Education level
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                          {Math.round(metrics.readingEase)}/100
                        </p>
                        <div className="text-[12px] font-medium text-[#606060] sm:text-[14px]">
                          Reading ease score
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center">
                      <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                        Paste in text to see analysis
                      </p>
                    </div>
                  )}
                </div>
                {metrics ? (
                  <div className="shrink-0 border-t border-[#ddd]">
                    <button
                      type="button"
                      onClick={onOpenResults}
                      onMouseEnter={preloadAnimatedModal}
                      onFocus={preloadAnimatedModal}
                      onTouchStart={preloadAnimatedModal}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-black/3 active:bg-black/5 sm:px-4 sm:py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium text-[#333] sm:text-[15px]">
                          Analysis details
                        </span>
                        <span className="mt-0.5 block text-[12px] text-[#606060] sm:text-[13px]">
                          {metrics.longSentences} long sentence{plural(metrics.longSentences)} ·{" "}
                          {detectedAcronyms.length} acronym{plural(detectedAcronyms.length)}
                        </span>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#999]" aria-hidden />
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Desktop (lg+): Reading level card */}
              <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-white p-5 lg:block">
                <div className="mb-6">
                  <div className="mb-0.5 flex items-center gap-2">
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
                {metrics ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                        {educationLevel?.level ?? "—"}
                      </p>
                      <div className="flex items-center gap-1 text-[12px] font-medium text-[#606060] sm:text-[14px]">
                        <span>Education level</span>
                      </div>
                    </div>
                    <div>
                      <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                        {Math.round(metrics.readingEase)}/100
                      </p>
                      <div className="flex items-center gap-1 text-[12px] font-medium text-[#606060] sm:text-[14px]">
                        <span>Reading ease score</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center lg:py-8">
                    <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                      Paste in text to see analysis
                    </p>
                  </div>
                )}
              </div>

              {metrics ? (
                <>
                  <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-white p-5 lg:block">
                    <div className="mb-2 flex flex-col gap-0.5 sm:mb-3 sm:gap-1">
                      <h3 className="mb-0 text-[17px] font-semibold text-[#333] sm:text-[20px]">
                        Long sentences
                      </h3>
                      <p className="text-[12px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                        Sentences with 20+ words are harder to read. Try breaking them into shorter
                        ones.
                      </p>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <p className="mb-1 text-[16px] font-semibold text-[#4f4d4d] sm:text-[18px]">
                          {metrics.longSentences}
                        </p>
                        <div className="flex items-center gap-1 text-[12px] font-medium text-[#606060]">
                          <span>
                            out of {metrics.sentenceCount} sentence
                            {plural(metrics.sentenceCount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-white p-5 lg:block">
                    <div className="mb-2 flex flex-col gap-0.5 sm:mb-5 sm:gap-1">
                      <h3 className="mb-0 text-[17px] font-semibold text-[#333] sm:text-[20px]">
                        Acronyms
                      </h3>
                      <p className="text-[12px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                        Acronyms should be explained the first time they appear to ensure clarity
                        for all readers.
                      </p>
                    </div>
                    {isEmpty(detectedAcronyms) ? (
                      <div className="py-6 text-center lg:py-8">
                        <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                          No acronyms detected
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {detectedAcronyms.map((acronym) => (
                          <div
                            key={acronym}
                            className="rounded bg-[#ddebde] px-2 py-1 text-[12px] text-[#2c492e] sm:text-[14px]"
                          >
                            {acronym}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right side (60%): Analysis editor + Generate improved version CTA (same UI as DefaultView "Start analysis") */}
        <div className="flex flex-col bg-[rgba(100,123,105,1)] lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
          <div className="min-h-0 flex-1 p-7 lg:h-full lg:max-h-[calc(100vh-100px)]">
            <div className="relative h-full">
              <AnalysisEditor
                value={text}
                onChange={onTextChange}
                longSentences={detectedLongSentences}
                acronyms={detectedAcronyms}
              />
              {/* Generate improved version — same placement as DefaultView "Start analysis" in rich text editor */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:flex lg:px-8 lg:pb-8">
                <div className="pointer-events-auto w-full">
                  <button
                    type="button"
                    onClick={onGenerate}
                    disabled={generateDisabled}
                    className="w-full cursor-pointer rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white shadow-[0_10px_25px_rgba(0,0,0,0.12)] transition-colors hover:bg-[#1f3321] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#2c492e]"
                  >
                    {isGenerating ? "Generating..." : "Generate improved version"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
