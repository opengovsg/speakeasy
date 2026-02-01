import { useBoolean } from "usehooks-ts";
import { AnimatePresence, motion } from "framer-motion";
import { isEmpty, map } from "lodash-es";
import { ArrowLeft, ChevronRight, HelpCircle, X } from "lucide-react";
import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { Footer } from "../components/Footer";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { MethodologyModal } from "../components/MethodologyModal";
import { useGenerateImproved } from "../hooks/useGenerateImproved";
import { getEducationLevel, getTargetLevelName } from "../utils/textAnalysis";
import { useAppStore } from "../stores/appStore";
import { cn } from "../lib/cn";

const plural = (n: number) => (n !== 1 ? "s" : "");

const DETAIL_MODAL_TRANSITION = {
  type: "tween" as const,
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

export const AnalyzedView = () => {
  const {
    text,
    metrics,
    detectedAcronyms,
    detectedLongSentences,
    setImprovedFromAPIResponse,
    getTargetGradeLevel,
    getDetectedJargon,
    setViewStep,
  } = useAppStore();

  const generateMutation = useGenerateImproved();
  const isGenerating = generateMutation.isPending;

  const targetGradeLevel = getTargetGradeLevel();
  const detectedJargon = getDetectedJargon();
  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;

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
  const {
    value: isAnalysisDetailsModalOpen,
    setTrue: setIsAnalysisDetailsModalOpenTrue,
    setFalse: setIsAnalysisDetailsModalOpenFalse,
  } = useBoolean(false);

  return (
    <div className="flex-1 w-full mx-auto flex flex-col min-h-0 pt-3 px-3 pb-0 sm:pt-4 sm:px-4 md:p-6 max-w-[1280px]">
      {/* Scrollable area: header + content; pb on mobile for fixed CTA + footer */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col pb-[120px] md:pb-0">
        {/* Header: sticky so CTAs stay visible when scrolling */}
        <div className="sticky top-0 z-10 flex flex-col gap-2 mb-3 sm:gap-4 sm:mb-5 md:flex-row md:items-center md:justify-between md:gap-3 bg-[#f4f5f4] pb-2 md:pb-0 border-b border-[#e5e5e5] md:border-b-0">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] md:text-[28px]">
              Analysis
            </h1>
          </div>
          <div className="hidden md:flex md:items-center md:gap-2 md:shrink-0">
            <button
              onClick={() => setViewStep("default")}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 text-[14px] font-medium text-[#2c492e] hover:bg-black/5 rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              Edit text
            </button>
            <button
              onClick={generateImprovedVersion}
              disabled={isGenerating}
              className="px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#2c492e]"
            >
              {isGenerating ? "Generating..." : "Generate improved version"}
            </button>
          </div>
        </div>

        {/* Content: on mobile, natural flow (viewer then cards); on md+, grid with scroll regions */}
        <div className="flex flex-col-reverse md:flex-col md:grid grid-cols-12 gap-3 sm:gap-5 md:flex-1 md:h-[calc(100vh-222px)] md:min-h-0">
          {/* Left: Analysis Text Viewer */}
          <div className="col-span-7 flex flex-col h-[clamp(260px,50vh,500px)] md:h-full md:min-h-0">
            <AnalysisTextViewer
              content={text}
              jargonWords={detectedJargon}
              longSentences={detectedLongSentences}
              acronyms={detectedAcronyms}
            />
          </div>

          {/* Right: Analysis — mobile: one joined card; tablet/desktop: separate cards with gaps */}
          <div className="col-span-5 flex flex-col gap-3 sm:gap-5 md:overflow-y-auto md:h-full md:min-h-0 shrink-0">
            {/* Mobile only: Reading level + 3 analysis joined in one card */}
            <div className="md:hidden rounded-md border border-[#ddd] overflow-hidden bg-[#fdfdfd] shrink-0 flex flex-col">
              <div className="p-3 sm:p-4">
                <div className="mb-2 sm:mb-4">
                  <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
                    <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333]">
                      Reading level
                    </h3>
                    <button
                      onClick={setIsMethodologyModalOpenTrue}
                      className="text-[#2c492e] hover:text-[#1f3321] cursor-pointer touch-manipulation"
                      aria-label="How we calculate reading level"
                    >
                      <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                  <p className="text-[11px] sm:text-[12px] text-[#606060]">
                    Target: {getTargetLevelName(targetGradeLevel)}.
                  </p>
                </div>
                {!metrics ? (
                  <div className="text-center py-6">
                    <p className="text-[12px] sm:text-[14px] text-[#94a3b8]">
                      Paste in text to see analysis
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <p className="text-[15px] sm:text-[20px] font-bold text-[#4f4d4d] leading-none mb-1">
                        {educationLevel!.level}
                      </p>
                      <div className="text-[12px] sm:text-[14px] font-medium text-[#606060]">
                        Education level
                      </div>
                    </div>
                    <div>
                      <p className="text-[15px] sm:text-[20px] font-bold text-[#4f4d4d] leading-none mb-1">
                        {Math.round(metrics.readingEase)}/100
                      </p>
                      <div className="text-[12px] sm:text-[14px] font-medium text-[#606060]">
                        Reading ease score
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {metrics && (
                <div className="shrink-0 border-t border-[#ddd]">
                  <button
                    type="button"
                    onClick={setIsAnalysisDetailsModalOpenTrue}
                    className="w-full flex items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-4 text-left hover:bg-black/[0.03] active:bg-black/[0.05] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[14px] sm:text-[15px] font-medium text-[#333] block">
                        Analysis details
                      </span>
                      <span className="text-[12px] sm:text-[13px] text-[#606060] mt-0.5 block">
                        {metrics.longSentences} long sentence{plural(metrics.longSentences)} ·{" "}
                        {detectedJargon.length} complex word{plural(detectedJargon.length)} ·{" "}
                        {detectedAcronyms.length} acronym{plural(detectedAcronyms.length)}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#999] shrink-0" aria-hidden />
                  </button>
                </div>
              )}
            </div>

            {/* Tablet/desktop only: separate cards with gaps (original layout) */}
            <div className="hidden md:block bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 md:p-5 shrink-0">
              <div className="mb-2 sm:mb-4 md:mb-6">
                <div className="flex items-center gap-2 mb-0.5 sm:mb-1">
                  <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333]">
                    Reading level
                  </h3>
                  <button
                    onClick={setIsMethodologyModalOpenTrue}
                    className="text-[#2c492e] hover:text-[#1f3321] cursor-pointer touch-manipulation"
                    aria-label="How we calculate reading level"
                  >
                    <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
                <p className="text-[11px] sm:text-[12px] text-[#606060] md:text-[14px]">
                  Recommended target is Secondary 1-2. You're aiming for{" "}
                  {getTargetLevelName(targetGradeLevel)}.
                </p>
              </div>
              {!metrics ? (
                <div className="text-center py-6 md:py-8">
                  <p className="text-[12px] sm:text-[14px] text-[#94a3b8]">
                    Paste in text to see analysis
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <p className="text-[15px] sm:text-[20px] font-bold text-[#4f4d4d] leading-none mb-1">
                      {educationLevel!.level}
                    </p>
                    <div className="flex items-center gap-1 text-[12px] sm:text-[14px] font-medium text-[#606060]">
                      <span>Education level</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[15px] sm:text-[20px] font-bold text-[#4f4d4d] leading-none mb-1">
                      {Math.round(metrics.readingEase)}/100
                    </p>
                    <div className="flex items-center gap-1 text-[12px] sm:text-[14px] font-medium text-[#606060]">
                      <span>Reading ease score</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {metrics && (
              <>
                <div className="hidden md:block bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 md:p-5 shrink-0">
                  <div className="flex flex-col gap-0.5 sm:gap-1 mb-2 sm:mb-3">
                    <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-0">
                      Long sentences
                    </h3>
                    <p className="text-[11px] sm:text-[12px] text-[#606060] md:text-[14px]">
                      Sentences with 20+ words are harder to read. Try breaking them into shorter
                      ones.
                    </p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <p className="text-[16px] sm:text-[18px] font-semibold text-[#4f4d4d] mb-1">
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

                <div className="hidden md:block bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 md:p-5 shrink-0">
                  <div className="flex flex-col gap-0.5 sm:gap-1 mb-2 sm:mb-5">
                    <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-0">
                      Complex words
                    </h3>
                    <p className="text-[11px] sm:text-[12px] text-[#606060] md:text-[14px]">
                      Technical, complex words are difficult to understand. Consider replacing them
                      or explaining what they mean.
                    </p>
                  </div>
                  {!isEmpty(detectedJargon) ? (
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {detectedJargon.map((word, index) => (
                        <div
                          key={index}
                          className="bg-[#ddebde] px-2 py-1 rounded text-[12px] sm:text-[14px] text-[#2c492e]"
                        >
                          {word}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 md:py-8">
                      <p className="text-[12px] sm:text-[14px] text-[#94a3b8]">
                        No complex words detected
                      </p>
                    </div>
                  )}
                </div>

                <div className="hidden md:block bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 md:p-5 shrink-0">
                  <div className="flex flex-col gap-0.5 sm:gap-1 mb-2 sm:mb-5">
                    <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-0">
                      Acronyms
                    </h3>
                    <p className="text-[11px] sm:text-[12px] text-[#606060] md:text-[14px]">
                      Acronyms should be explained the first time they appear to ensure clarity for
                      all readers.
                    </p>
                  </div>
                  {!isEmpty(detectedAcronyms) ? (
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {detectedAcronyms.map((acronym, index) => (
                        <div
                          key={index}
                          className="bg-[#ddebde] px-2 py-1 rounded text-[12px] sm:text-[14px] text-[#2c492e]"
                        >
                          {acronym}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 md:py-8">
                      <p className="text-[12px] sm:text-[14px] text-[#94a3b8]">
                        No acronyms detected
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile: fixed bottom strip = CTA bar + footer (always visible together) */}
      <div className="fixed bottom-0 left-0 right-0 z-20 md:hidden flex flex-col bg-[#f4f5f4] border-t border-[#e5e5e5]">
        <div className="py-3 sm:py-4 px-3 sm:px-4 flex items-center gap-4">
          <button
            onClick={() => setViewStep("default")}
            disabled={isGenerating}
            className={cn(
              "shrink-0 min-h-[44px] flex items-center gap-1.5 px-3 py-2.5 text-[14px] font-medium text-[#2c492e] rounded-md border border-[#2c492e]/40 hover:bg-[#2c492e]/5 transition-colors touch-manipulation",
              isGenerating ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
            )}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Edit text
          </button>
          <button
            onClick={generateImprovedVersion}
            disabled={isGenerating}
            className={cn(
              "flex-1 min-h-[44px] px-4 py-2.5 text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e] hover:bg-[#1f3321]",
              isGenerating ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
            )}
          >
            {isGenerating ? "Generating..." : "Generate improved version"}
          </button>
        </div>
        <Footer />
      </div>

      <LoadingOverlay isVisible={isGenerating} message="Generating improved version..." />

      {/* Methodology Modal - local to this view */}
      <MethodologyModal isOpen={isMethodologyModalOpen} onClose={setIsMethodologyModalOpenFalse} />

      {/* Analysis details modal: one sheet with Long sentences, Complex words, Acronyms — tall and scrollable for phones/curved screens */}
      <AnimatePresence>
        {isAnalysisDetailsModalOpen && (
          <motion.div
            key="analysis-details-modal"
            className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={DETAIL_MODAL_TRANSITION}
            onClick={setIsAnalysisDetailsModalOpenFalse}
            role="dialog"
            aria-modal="true"
            aria-labelledby="analysis-details-modal-title"
          >
            <motion.div
              className="bg-white rounded-t-xl sm:rounded-lg max-w-lg w-full min-h-[60vh] max-h-[90vh] sm:min-h-[50vh] sm:max-h-[85vh] overflow-hidden font-dm-sans shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)] flex flex-col"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={DETAIL_MODAL_TRANSITION}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-[#e5e5e5] px-3 py-3 sm:px-6 sm:py-4 flex items-center justify-between shrink-0 gap-2">
                <h2
                  id="analysis-details-modal-title"
                  className="text-[#333333] text-[16px] sm:text-[20px] font-semibold min-w-0 flex-1"
                >
                  Analysis details
                </h2>
                <button
                  onClick={setIsAnalysisDetailsModalOpenFalse}
                  className="text-[#999999] hover:text-[#333333] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center -m-2 sm:m-0 touch-manipulation"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-3 sm:p-6 overflow-y-auto flex-1 min-h-0 overscroll-contain rounded-b-none pb-[calc(2rem+env(safe-area-inset-bottom))]">
                {/* Long sentences */}
                <section className="mb-6 sm:mb-8" aria-labelledby="section-long-sentences">
                  <h3
                    id="section-long-sentences"
                    className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2"
                  >
                    Long sentences
                  </h3>
                  <p className="text-[13px] sm:text-[14px] text-[#606060] mb-3 sm:mb-4">
                    Sentences with 20+ words are harder to read. Try breaking them into shorter
                    ones.
                  </p>
                  {metrics ? (
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[20px] sm:text-[24px] font-bold text-[#4f4d4d]">
                        {metrics.longSentences}
                      </span>
                      <span className="text-[13px] sm:text-[14px] text-[#606060]">
                        out of {metrics.sentenceCount} sentence{plural(metrics.sentenceCount)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-[13px] sm:text-[14px] text-[#94a3b8]">No data</p>
                  )}
                </section>

                {/* Complex words */}
                <section className="mb-6 sm:mb-8" aria-labelledby="section-complex-words">
                  <h3
                    id="section-complex-words"
                    className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2"
                  >
                    Complex words
                  </h3>
                  <p className="text-[13px] sm:text-[14px] text-[#606060] mb-3 sm:mb-4">
                    Technical, complex words are difficult to understand. Consider replacing them or
                    explaining what they mean.
                  </p>
                  {!isEmpty(detectedJargon) ? (
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {detectedJargon.map((word, index) => (
                        <span
                          key={index}
                          className="bg-[#ddebde] px-2 py-1.5 rounded text-[13px] sm:text-[14px] text-[#2c492e]"
                        >
                          {word}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13px] sm:text-[14px] text-[#94a3b8]">
                      No complex words detected
                    </p>
                  )}
                </section>

                {/* Acronyms — extra bottom padding so last section isn't cut off on curved screens */}
                <section aria-labelledby="section-acronyms" className="pb-12 sm:pb-16">
                  <h3
                    id="section-acronyms"
                    className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2"
                  >
                    Acronyms
                  </h3>
                  <p className="text-[13px] sm:text-[14px] text-[#606060] mb-3 sm:mb-4">
                    Acronyms should be explained the first time they appear to ensure clarity for
                    all readers.
                  </p>
                  {!isEmpty(detectedAcronyms) ? (
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {detectedAcronyms.map((acronym, index) => (
                        <span
                          key={index}
                          className="bg-[#ddebde] px-2 py-1.5 rounded text-[13px] sm:text-[14px] text-[#2c492e]"
                        >
                          {acronym}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13px] sm:text-[14px] text-[#94a3b8]">
                      No acronyms detected
                    </p>
                  )}
                </section>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
