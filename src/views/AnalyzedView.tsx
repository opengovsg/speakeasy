import { isEmpty, map } from "lodash-es";
import { ArrowLeft, ChevronRight, CircleHelp } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useBoolean } from "usehooks-ts";

import { AnalysisEditor } from "../components/AnalysisTextViewer";
import { DisabledButtonPopover } from "../components/DisabledButtonPopover";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { MIN_WORDS } from "../constants/validation";
import { lazyWithPreload } from "../lib/lazyWithPreload";

const { Component: MethodologyModal, preload: preloadMethodologyModal } = lazyWithPreload(() =>
  import("../components/MethodologyModal").then((m) => ({ default: m.MethodologyModal })),
);

const { Component: AnimatedModal, preload: preloadAnimatedModal } = lazyWithPreload(() =>
  import("../components/AnimatedModal").then((m) => ({ default: m.AnimatedModal })),
);
import { useGenerateImproved } from "../hooks/useGenerateImproved";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";
import { plural } from "../utils/plural";
import { getEducationLevel, getTargetLevelName } from "../utils/textAnalysis";

export const AnalyzedView = () => {
  const {
    text,
    metrics,
    detectedAcronyms,
    detectedLongSentences,
    analyseText,
    setImprovedFromAPIResponse,
    getTargetGradeLevel,
    getDetectedJargon,
    setViewStep,
  } = useAppStore();

  const generateMutation = useGenerateImproved();
  const isGenerating = generateMutation.isPending;
  const canGenerate = metrics && metrics.wordCount >= MIN_WORDS;
  const generateDisabled = !canGenerate || isGenerating;
  const generateDisabledDueToWords = !canGenerate && !isGenerating;

  const targetGradeLevel = getTargetGradeLevel();
  const detectedJargon = getDetectedJargon();
  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;

  useEffect(() => {
    if (!text.trim()) return;
    analyseText();
  }, [text, analyseText]);

  const generateImprovedVersion = () => {
    if (!text || !metrics) return;

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = text;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";

    const edu = getEducationLevel(metrics.gradeLevel);
    generateMutation.mutate(
      {
        text: plainText,
        htmlText: text,
        metrics: {
          readingEaseScore: metrics.readingEase,
          avgWordsPerSentence: metrics.avgWordsPerSentence,
          avgSyllablesPerWord: metrics.avgSyllablesPerWord,
          jargonCount: detectedJargon.length,
          jargonPercentage: (detectedJargon.length / (metrics.wordCount || 1)) * 100,
          jargonWords: detectedJargon,
          acronyms: map(detectedAcronyms, (acronym) => ({ acronym })),
        },
        readingLevel: edu.level,
        educationLevel: `${edu.level} (ages ${edu.ageRange})`,
        targetGradeLevel,
      },
      {
        onSuccess: (data) => {
          setImprovedFromAPIResponse(data);
        },
      },
    );
  };

  // Local UI state for modals
  const {
    value: isMethodologyModalOpen,
    setTrue: setIsMethodologyModalOpenTrue,
    setFalse: setIsMethodologyModalOpenFalse,
  } = useBoolean(false);
  const [hasEverOpenedMethodologyModal, setHasEverOpenedMethodologyModal] = useState(false);
  useEffect(() => {
    if (isMethodologyModalOpen) setHasEverOpenedMethodologyModal(true);
  }, [isMethodologyModalOpen]);

  const {
    value: isAnalysisDetailsModalOpen,
    setTrue: setIsAnalysisDetailsModalOpenTrue,
    setFalse: setIsAnalysisDetailsModalOpenFalse,
  } = useBoolean(false);
  const [hasEverOpenedAnalysisDetailsModal, setHasEverOpenedAnalysisDetailsModal] = useState(false);
  useEffect(() => {
    if (isAnalysisDetailsModalOpen) setHasEverOpenedAnalysisDetailsModal(true);
  }, [isAnalysisDetailsModalOpen]);

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:p-6">
      {/* Scrollable area: header + content; pb on mobile for fixed CTA + footer */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-[120px] lg:pb-0">
        {/* Header: sticky so CTAs stay visible when scrolling */}
        <div className="sticky top-0 z-10 mb-3 flex flex-col gap-2 border-b border-[#e5e5e5] bg-[#f4f5f4] pb-2 sm:mb-5 sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:border-b-0 lg:pb-0">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] lg:text-[28px]">
              Analysis
            </h1>
          </div>
          <div className="hidden lg:flex lg:shrink-0 lg:items-center lg:gap-2">
            <button
              onClick={() => setViewStep("default")}
              disabled={isGenerating}
              className="flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[14px] font-medium text-[#2c492e] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Edit text
            </button>
            <DisabledButtonPopover
              disabled={generateDisabledDueToWords}
              message={`Add at least ${MIN_WORDS} words to generate an improved version.`}
            >
              <button
                onClick={generateImprovedVersion}
                disabled={generateDisabled}
                title={
                  generateDisabledDueToWords
                    ? `Add at least ${MIN_WORDS} words to generate an improved version.`
                    : undefined
                }
                className="cursor-pointer rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#2c492e]"
              >
                {isGenerating ? "Generating..." : "Generate improved version"}
              </button>
            </DisabledButtonPopover>
          </div>
        </div>

        {/* Content: on mobile/tablet, natural flow (viewer then cards); on desktop (lg+), grid with scroll regions */}
        <div className="flex grid-cols-12 flex-col-reverse gap-3 sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:flex-col">
          {/* Left: Analysis Text Editor */}
          <div className="col-span-7 flex h-[clamp(260px,50vh,500px)] flex-col lg:h-full lg:min-h-0">
            <AnalysisEditor
              value={text}
              onChange={useAppStore.getState().setText}
              longSentences={detectedLongSentences}
              acronyms={detectedAcronyms}
            />
          </div>

          {/* Right: Analysis — mobile: one joined card; tablet/desktop: separate cards with gaps */}
          <div className="col-span-5 flex shrink-0 flex-col gap-3 sm:gap-5 lg:h-full lg:min-h-0 lg:overflow-y-auto">
            {/* Mobile only: Reading level + 3 analysis joined in one card */}
            <div className="flex shrink-0 flex-col overflow-hidden rounded-md border border-[#ddd] bg-[#fdfdfd] lg:hidden">
              <div className="p-3 sm:p-4">
                <div className="mb-2 sm:mb-4">
                  <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                    <h3 className="text-[17px] font-semibold text-[#333] sm:text-[20px]">
                      Reading level
                    </h3>
                    <button
                      onClick={setIsMethodologyModalOpenTrue}
                      onMouseEnter={preloadMethodologyModal}
                      onFocus={preloadMethodologyModal}
                      onTouchStart={preloadMethodologyModal}
                      className="cursor-pointer touch-manipulation text-[#2c492e] hover:text-[#1f3321]"
                      aria-label="How we calculate reading level"
                    >
                      <CircleHelp className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#606060] sm:text-[12px]">
                    Target: {getTargetLevelName(targetGradeLevel)}.
                  </p>
                </div>
                {!metrics ? (
                  <div className="py-6 text-center">
                    <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                      Paste in text to see analysis
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                        {educationLevel!.level}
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
                )}
              </div>
              {metrics ? (
                <div className="shrink-0 border-t border-[#ddd]">
                  <button
                    type="button"
                    onClick={setIsAnalysisDetailsModalOpenTrue}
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

            {/* Tablet/desktop only: separate cards with gaps (original layout) */}
            <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:block lg:p-5">
              <div className="mb-2 sm:mb-4 lg:mb-6">
                <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                  <h3 className="text-[17px] font-semibold text-[#333] sm:text-[20px]">
                    Reading level
                  </h3>
                  <button
                    onClick={setIsMethodologyModalOpenTrue}
                    onMouseEnter={preloadMethodologyModal}
                    onFocus={preloadMethodologyModal}
                    onTouchStart={preloadMethodologyModal}
                    className="cursor-pointer touch-manipulation text-[#2c492e] hover:text-[#1f3321]"
                    aria-label="How we calculate reading level"
                  >
                    <CircleHelp className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
                <p className="text-[11px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                  Recommended target is Secondary 1-2. You're aiming for{" "}
                  {getTargetLevelName(targetGradeLevel)}.
                </p>
              </div>
              {!metrics ? (
                <div className="py-6 text-center lg:py-8">
                  <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                    Paste in text to see analysis
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <p className="mb-1 text-[15px] leading-none font-bold text-[#4f4d4d] sm:text-[20px]">
                      {educationLevel!.level}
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
              )}
            </div>

            {metrics ? (
              <>
                <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:block lg:p-5">
                  <div className="mb-2 flex flex-col gap-0.5 sm:mb-3 sm:gap-1">
                    <h3 className="mb-0 text-[17px] font-semibold text-[#333] sm:text-[20px]">
                      Long sentences
                    </h3>
                    <p className="text-[11px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                      Sentences with 20+ words are harder to read. Try breaking them into shorter
                      ones.
                    </p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <p className="mb-1 text-[16px] font-semibold text-[#4f4d4d] sm:text-[18px]">
                        {metrics.longSentences}
                      </p>
                      <div className="flex items-center gap-1 text-[10px] font-medium text-[#606060]">
                        <span>
                          out of {metrics.sentenceCount} sentence{plural(metrics.sentenceCount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden shrink-0 rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:block lg:p-5">
                  <div className="mb-2 flex flex-col gap-0.5 sm:mb-5 sm:gap-1">
                    <h3 className="mb-0 text-[17px] font-semibold text-[#333] sm:text-[20px]">
                      Acronyms
                    </h3>
                    <p className="text-[11px] text-[#606060] sm:text-[12px] lg:text-[14px]">
                      Acronyms should be explained the first time they appear to ensure clarity for
                      all readers.
                    </p>
                  </div>
                  {!isEmpty(detectedAcronyms) ? (
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {detectedAcronyms.map((acronym, index) => (
                        <div
                          key={index}
                          className="rounded bg-[#ddebde] px-2 py-1 text-[12px] text-[#2c492e] sm:text-[14px]"
                        >
                          {acronym}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center lg:py-8">
                      <p className="text-[12px] text-[#94a3b8] sm:text-[14px]">
                        No acronyms detected
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <MobileBottomStrip actionRowClassName="flex items-center gap-4">
        <button
          onClick={() => setViewStep("default")}
          disabled={isGenerating}
          className={cn(
            "flex min-h-[44px] shrink-0 touch-manipulation items-center gap-1.5 rounded-md border border-[#2c492e]/40 px-3 py-2.5 text-[14px] font-medium text-[#2c492e] transition-colors hover:bg-[#2c492e]/5",
            isGenerating ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          )}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          Edit text
        </button>
        <DisabledButtonPopover
          disabled={generateDisabledDueToWords}
          message={`Add at least ${MIN_WORDS} words to generate an improved version.`}
        >
          <button
            onClick={generateImprovedVersion}
            disabled={generateDisabled}
            title={
              generateDisabledDueToWords
                ? `Add at least ${MIN_WORDS} words to generate an improved version.`
                : undefined
            }
            className={cn(
              "min-h-[44px] flex-1 rounded-md bg-[#2c492e] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]",
              generateDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
            )}
          >
            {isGenerating ? "Generating..." : "Generate improved version"}
          </button>
        </DisabledButtonPopover>
      </MobileBottomStrip>

      <LoadingOverlay
        key={String(isGenerating)}
        isVisible={isGenerating}
        message="Generating improved version..."
      />

      {/* Methodology Modal - lazy-loaded when first opened; stays mounted for close animation */}
      {hasEverOpenedMethodologyModal ? (
        <Suspense fallback={null}>
          <MethodologyModal
            isOpen={isMethodologyModalOpen}
            onClose={setIsMethodologyModalOpenFalse}
          />
        </Suspense>
      ) : null}

      {/* Analysis details modal: Long sentences and Acronyms — tall and scrollable for phones/curved screens */}
      {hasEverOpenedAnalysisDetailsModal ? (
        <Suspense fallback={null}>
          <AnimatedModal
            isOpen={isAnalysisDetailsModalOpen}
            onClose={setIsAnalysisDetailsModalOpenFalse}
            title="Analysis details"
            titleId="analysis-details-modal-title"
            modalKey="analysis-details-modal"
            panelClassName="font-dm-sans"
            contentClassName="rounded-b-none"
          >
            {/* Long sentences */}
            <section className="mb-6 sm:mb-8" aria-labelledby="section-long-sentences">
              <h3
                id="section-long-sentences"
                className="mb-2 text-[15px] font-semibold text-[#333333] sm:text-[16px]"
              >
                Long sentences
              </h3>
              <p className="mb-3 text-[13px] text-[#606060] sm:mb-4 sm:text-[14px]">
                Sentences with 20+ words are harder to read. Try breaking them into shorter ones.
              </p>
              {metrics ? (
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[20px] font-bold text-[#4f4d4d] sm:text-[24px]">
                    {metrics.longSentences}
                  </span>
                  <span className="text-[13px] text-[#606060] sm:text-[14px]">
                    out of {metrics.sentenceCount} sentence{plural(metrics.sentenceCount)}
                  </span>
                </div>
              ) : (
                <p className="text-[13px] text-[#94a3b8] sm:text-[14px]">No data</p>
              )}
            </section>

            <section aria-labelledby="section-acronyms" className="mb-6 sm:mb-8">
              <h3
                id="section-acronyms"
                className="mb-2 text-[15px] font-semibold text-[#333333] sm:text-[16px]"
              >
                Acronyms
              </h3>
              <p className="mb-3 text-[13px] text-[#606060] sm:mb-4 sm:text-[14px]">
                Acronyms should be explained the first time they appear to ensure clarity for all
                readers.
              </p>
              {!isEmpty(detectedAcronyms) ? (
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {detectedAcronyms.map((acronym, index) => (
                    <span
                      key={index}
                      className="rounded bg-[#ddebde] px-2 py-1.5 text-[13px] text-[#2c492e] sm:text-[14px]"
                    >
                      {acronym}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#94a3b8] sm:text-[14px]">No acronyms detected</p>
              )}
            </section>
          </AnimatedModal>
        </Suspense>
      ) : null}
    </div>
  );
};
