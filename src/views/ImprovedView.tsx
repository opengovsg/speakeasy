import { useState, useEffect, useRef } from "react";
import { useBoolean } from "usehooks-ts";
import { difference } from "lodash-es";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Copy, Check, ChevronRight, FileEdit } from "lucide-react";
import { sileo } from "sileo";
import { AnimatedModal } from "../components/AnimatedModal";
import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { getEducationLevel } from "../utils/textAnalysis";
import { plural } from "../utils/plural";
import { useAppStore } from "../stores/appStore";
import { cn } from "../lib/cn";

export const ImprovedView = () => {
  const {
    originalText,
    improvedVersion,
    metrics,
    improvedMetrics,
    detectedAcronyms,
    detectedLongSentences,
    changesMade,
    criticalChanges,
    replacements,
    updateImprovedContent,
    resetAll,
    getDetectedJargon,
  } = useAppStore();

  const detectedJargon = getDetectedJargon();

  // Local UI state
  const { value: showAllChanges, setTrue: setShowAllChangesTrue } = useBoolean(false);
  const [copiedImproved, setCopiedImproved] = useState(false);
  const {
    value: isStartNewModalOpen,
    setTrue: setIsStartNewModalOpenTrue,
    setFalse: setIsStartNewModalOpenFalse,
  } = useBoolean(false);
  const {
    value: isResultsModalOpen,
    setTrue: setIsResultsModalOpenTrue,
    setFalse: setIsResultsModalOpenFalse,
  } = useBoolean(false);
  const [textTab, setTextTab] = useState<"original" | "improved">("improved");

  const startNewCancelRef = useRef<HTMLButtonElement>(null);

  const handleConfirmStartNew = () => {
    setIsStartNewModalOpenFalse();
    resetAll();
  };

  // Escape closes the Start new modal; focus cancel when opened
  useEffect(() => {
    if (!isStartNewModalOpen) return;
    startNewCancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsStartNewModalOpenFalse();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isStartNewModalOpen, setIsStartNewModalOpenFalse]);

  // Copy handler - copies HTML as-is so formatting (h1, h2, strong, etc.) is preserved when pasting
  const handleCopyImproved = async () => {
    try {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = improvedVersion;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";

      // Wrap fragment in a minimal document so paste targets (Word, Google Docs, etc.) preserve headings and formatting
      const htmlForClipboard = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${improvedVersion}</body></html>`;

      if (navigator.clipboard && window.ClipboardItem) {
        try {
          const htmlBlob = new Blob([htmlForClipboard], { type: "text/html" });
          const textBlob = new Blob([plainText], { type: "text/plain" });
          const clipboardItem = new ClipboardItem({
            "text/html": htmlBlob,
            "text/plain": textBlob,
          });

          await navigator.clipboard.write([clipboardItem]);
          setCopiedImproved(true);
          setTimeout(() => setCopiedImproved(false), 2000);
          return;
        } catch {
          console.log("Clipboard API with HTML failed, trying fallback");
        }
      }

      const listener = (e: ClipboardEvent) => {
        if (e.clipboardData) {
          e.clipboardData.setData("text/html", htmlForClipboard);
          e.clipboardData.setData("text/plain", plainText);
          e.preventDefault();
        }
      };

      document.addEventListener("copy", listener);
      const successful = document.execCommand("copy");
      document.removeEventListener("copy", listener);

      if (successful) {
        setCopiedImproved(true);
        setTimeout(() => setCopiedImproved(false), 2000);
      } else {
        console.error("Fallback copy method failed");
        sileo.error({
          title: "Failed to copy to clipboard.",
          description: "Please try selecting and copying manually.",
        });
      }
    } catch (error) {
      console.error("Failed to copy:", error);
      sileo.error({
        title: "Failed to copy to clipboard.",
        description: "Please try selecting and copying manually.",
      });
    }
  };

  // Regular changes (excluding critical)
  const regularChanges = difference(changesMade, criticalChanges);
  const totalChangesCount = criticalChanges.length + regularChanges.length;
  // For non-mobile sidebar: show first 3, then "See more"
  const showSeeMore = regularChanges.length > 3 && !showAllChanges;
  const visibleRegularChanges = showSeeMore ? regularChanges.slice(0, 3) : regularChanges;
  const moreCount = regularChanges.length - 3;

  return (
    <div className="flex-1 w-full mx-auto flex flex-col min-h-0 pt-3 px-3 pb-0 sm:pt-4 sm:px-4 lg:p-6 max-w-[1440px]">
      {/* Header */}
      <div className="flex flex-col gap-2 mb-3 sm:gap-4 sm:mb-5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] lg:text-[28px]">
            Analysis
          </h1>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={setIsStartNewModalOpenTrue}
            className="flex items-center gap-2 px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors cursor-pointer touch-manipulation"
          >
            <Plus className="w-4 h-4" />
            <span>Start new</span>
          </button>
        </div>
      </div>

      {/* Content: mobile = right on top + tabbed Original/Improved; desktop = 3-column grid */}
      <div className="flex flex-col lg:grid grid-cols-12 gap-3 sm:gap-5 flex-1 lg:h-[calc(100vh-222px)] min-h-0">
        {/* Mobile only: Reading level (before/after) + trigger to open Changes in modal */}
        <div className="order-1 lg:hidden shrink-0">
          <button
            type="button"
            onClick={setIsResultsModalOpenTrue}
            className="w-full rounded-md border border-[#ddd] bg-[#fdfdfd] text-left hover:bg-[#f8f8f8] active:bg-[#f0f0f0] transition-colors touch-manipulation overflow-hidden"
          >
            {/* Reading level: Before | After (green-after design) */}
            <div className="flex gap-2 p-3">
              <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2 rounded-lg bg-[#f8f8f8]">
                <span className="text-[11px] text-[#606060] uppercase tracking-wide">Before</span>
                <span className="text-[13px] font-medium text-[#606060] wrap-break-word leading-tight flex flex-col gap-0.5">
                  {metrics ? (
                    <>
                      <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                      <span className="text-[12px] text-[#606060]">
                        Score: {metrics.gradeLevel}
                      </span>
                    </>
                  ) : (
                    "N/A"
                  )}
                </span>
              </div>
              <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2 rounded-lg bg-[#ebf1eb]">
                <span className="text-[11px] text-[#606060] uppercase tracking-wide">After</span>
                <span className="text-[13px] font-semibold text-[#2c492e] wrap-break-word leading-tight flex flex-col gap-0.5">
                  {improvedMetrics ? (
                    <>
                      <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                      <span className="text-[12px] text-[#2c492e]">
                        Score: {improvedMetrics.gradeLevel}
                      </span>
                    </>
                  ) : (
                    "N/A"
                  )}
                </span>
              </div>
            </div>
            {/* Changes made: open modal */}
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-[#eee]">
              <span className="text-[13px] text-[#606060]">
                {totalChangesCount} change{plural(totalChangesCount)} made
              </span>
              <ChevronRight className="w-4 h-4 text-[#999] shrink-0" aria-hidden />
            </div>
          </button>
        </div>

        {/* Right side: Reading Level + Changes — desktop only (third column) */}
        <div className="hidden lg:flex lg:order-3 col-span-4 flex-col gap-3 sm:gap-5 overflow-y-auto lg:h-full min-h-0 shrink-0">
          {/* Reading Level Comparison */}
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 lg:p-5 shrink-0">
            <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-2 sm:mb-3">
              Reading level
            </h3>
            <div className="flex gap-3 sm:gap-4">
              {/* Before */}
              <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2.5 sm:p-3 rounded-lg bg-[#f8f8f8]">
                <span className="text-[12px] sm:text-[14px] text-[#606060] uppercase tracking-wide">
                  Before
                </span>
                <span className="text-[14px] font-medium text-[#606060] wrap-break-word flex flex-col gap-0.5">
                  {metrics ? (
                    <>
                      <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                      <span className="text-[12px] sm:text-[13px] text-[#606060]">
                        Score: {metrics.gradeLevel}
                      </span>
                    </>
                  ) : (
                    "N/A"
                  )}
                </span>
              </div>
              {/* After */}
              <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2.5 sm:p-3 rounded-lg bg-[#ebf1eb]">
                <span className="text-[12px] sm:text-[14px] text-[#606060] uppercase tracking-wide">
                  After
                </span>
                <span className="text-[14px] font-semibold text-[#2c492e] wrap-break-word flex flex-col gap-0.5">
                  {improvedMetrics ? (
                    <>
                      <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                      <span className="text-[12px] sm:text-[13px] text-[#2c492e]">
                        Score: {improvedMetrics.gradeLevel}
                      </span>
                    </>
                  ) : (
                    "N/A"
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Changes Made */}
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 lg:p-5 flex-1 min-h-0 flex flex-col overflow-hidden">
            <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-3 sm:mb-4">
              Changes made
            </h3>
            <div className="overflow-y-auto flex-1 min-h-0 -mx-1 px-1">
              {criticalChanges.length === 0 && changesMade.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
                </div>
              ) : (
                <>
                  {metrics && (
                    <p className="text-[14px] text-[#606060] mb-4 wrap-break-word">
                      Your original text was at a {getEducationLevel(metrics.gradeLevel).level}{" "}
                      level.
                    </p>
                  )}
                  <ul className="space-y-3 sm:space-y-3">
                    {/* Critical changes - highlighted */}
                    {criticalChanges.map((change, index) => (
                      <li key={`critical-${index}`} className="flex items-start gap-2 min-w-0">
                        <span className="shrink-0 text-[#2c492e] font-bold mt-0.5">•</span>
                        <span className="text-[14px] text-[#2c492e] font-medium wrap-break-word min-w-0">
                          {change}
                        </span>
                      </li>
                    ))}

                    {/* Regular changes - exclude critical to avoid duplicates (sidebar: show more) */}
                    {visibleRegularChanges.map((change, index) => (
                      <li key={`change-${index}`} className="flex items-start gap-2 min-w-0">
                        <span className="shrink-0 text-[#606060] mt-0.5">•</span>
                        <span className="text-[14px] text-[#606060] wrap-break-word min-w-0">
                          {change}
                        </span>
                      </li>
                    ))}
                    {showSeeMore && (
                      <li>
                        <button
                          onClick={setShowAllChangesTrue}
                          className="text-[14px] text-[#2c492e] hover:underline font-medium py-2 -my-1 px-1 rounded touch-manipulation active:bg-[#ebf1eb]"
                        >
                          See more ({moreCount} more changes)
                        </button>
                      </li>
                    )}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Left side: Original — desktop only */}
        <div className="hidden lg:flex lg:order-1 col-span-4 flex-col h-full min-h-0">
          <h2 className="text-[20px] font-semibold text-[#333] mb-4 shrink-0">Original</h2>
          <div className="flex-1 min-h-0">
            <AnalysisTextViewer
              content={originalText}
              jargonWords={detectedJargon}
              longSentences={detectedLongSentences}
              acronyms={detectedAcronyms}
            />
          </div>
        </div>

        {/* Middle: Improved Version — desktop only */}
        <div className="hidden lg:flex lg:order-2 col-span-4 flex-col h-full min-h-0">
          <div className="mb-4">
            <h2 className="text-[20px] font-semibold text-[#333]">Improved version</h2>
          </div>
          <div className="flex-1 min-h-0">
            <ImprovedVersionViewer
              content={improvedVersion}
              originalContent={originalText}
              replacements={replacements}
              onContentChange={updateImprovedContent}
              onCopy={handleCopyImproved}
              copied={copiedImproved}
            />
          </div>
        </div>

        {/* Mobile only: tabbed Original / Improved version — pill-style tabs + Copy when Improved */}
        <div className="order-2 lg:hidden flex flex-col min-h-[300px] flex-1">
          <div className="flex items-center justify-between gap-3 mb-3 shrink-0 w-full">
            <div
              className="flex p-1 rounded-full bg-[#eee] border border-[#ddd] shrink-0 w-fit"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={textTab === "original"}
                onClick={() => setTextTab("original")}
                className={cn(
                  "py-1.5 px-3 text-[12px] font-medium rounded-full transition-colors touch-manipulation",
                  textTab === "original"
                    ? "text-[#2c492e] bg-white shadow-sm"
                    : "text-[#606060] hover:text-[#333]",
                )}
              >
                Original
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={textTab === "improved"}
                onClick={() => setTextTab("improved")}
                className={cn(
                  "py-1.5 px-3 text-[12px] font-medium rounded-full transition-colors touch-manipulation",
                  textTab === "improved"
                    ? "text-[#2c492e] bg-white shadow-sm"
                    : "text-[#606060] hover:text-[#333]",
                )}
              >
                Improved version
              </button>
            </div>
            {textTab === "improved" && (
              <button
                type="button"
                onClick={handleCopyImproved}
                className="flex items-center gap-1.5 py-1.5 px-3 min-h-[36px] text-[12px] font-medium text-[#2c492e] bg-white border border-[#2c492e] rounded-full hover:bg-[#ebf1eb] transition-colors cursor-pointer touch-manipulation shrink-0"
              >
                {copiedImproved ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            {textTab === "original" && (
              <AnalysisTextViewer
                content={originalText}
                jargonWords={detectedJargon}
                longSentences={detectedLongSentences}
                acronyms={detectedAcronyms}
              />
            )}
            {textTab === "improved" && (
              <ImprovedVersionViewer
                content={improvedVersion}
                originalContent={originalText}
                replacements={replacements}
                onContentChange={updateImprovedContent}
                onCopy={handleCopyImproved}
                copied={copiedImproved}
              />
            )}
          </div>
        </div>
      </div>

      {/* Reading level & changes modal (mobile): bottom sheet with same content */}
      <AnimatedModal
        isOpen={isResultsModalOpen}
        onClose={setIsResultsModalOpenFalse}
        title="Reading level & changes"
        titleId="results-modal-title"
        modalKey="results-modal"
      >
        {/* Reading Level */}
        <section className="mb-6 sm:mb-8" aria-labelledby="results-reading-level">
          <h3
            id="results-reading-level"
            className="text-[#333] text-[15px] sm:text-[16px] font-semibold mb-2 sm:mb-3"
          >
            Reading level
          </h3>
          <div className="flex gap-3 sm:gap-4">
            <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2.5 sm:p-3 rounded-lg bg-[#f8f8f8]">
              <span className="text-[12px] sm:text-[14px] text-[#606060] uppercase tracking-wide">
                Before
              </span>
              <span className="text-[14px] font-medium text-[#606060] wrap-break-word flex flex-col gap-0.5">
                {metrics ? (
                  <>
                    <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                    <span className="text-[12px] sm:text-[13px] text-[#606060]">
                      Score: {metrics.gradeLevel}
                    </span>
                  </>
                ) : (
                  "N/A"
                )}
              </span>
            </div>
            <div className="flex-1 flex flex-col gap-0.5 min-w-0 p-2.5 sm:p-3 rounded-lg bg-[#ebf1eb]">
              <span className="text-[12px] sm:text-[14px] text-[#606060] uppercase tracking-wide">
                After
              </span>
              <span className="text-[14px] font-semibold text-[#2c492e] wrap-break-word flex flex-col gap-0.5">
                {improvedMetrics ? (
                  <>
                    <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                    <span className="text-[12px] sm:text-[13px] text-[#2c492e]">
                      Score: {improvedMetrics.gradeLevel}
                    </span>
                  </>
                ) : (
                  "N/A"
                )}
              </span>
            </div>
          </div>
        </section>
        {/* Changes Made */}
        <section aria-labelledby="results-changes-made" className="mb-6 sm:mb-8">
          <h3
            id="results-changes-made"
            className="text-[#333] text-[15px] sm:text-[16px] font-semibold mb-2 sm:mb-3"
          >
            Changes made
          </h3>
          {criticalChanges.length === 0 && changesMade.length === 0 ? (
            <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
          ) : (
            <>
              {metrics && (
                <p className="text-[14px] text-[#606060] mb-4 wrap-break-word">
                  Your original text was at a {getEducationLevel(metrics.gradeLevel).level} level.
                </p>
              )}
              <ul className="space-y-3">
                {criticalChanges.map((change, index) => (
                  <li key={`modal-critical-${index}`} className="flex items-start gap-2 min-w-0">
                    <span className="shrink-0 text-[#2c492e] font-bold mt-0.5">•</span>
                    <span className="text-[14px] text-[#2c492e] font-medium wrap-break-word min-w-0">
                      {change}
                    </span>
                  </li>
                ))}
                {regularChanges.map((change, index) => (
                  <li key={`modal-change-${index}`} className="flex items-start gap-2 min-w-0">
                    <span className="shrink-0 text-[#606060] mt-0.5">•</span>
                    <span className="text-[14px] text-[#606060] wrap-break-word min-w-0">
                      {change}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </AnimatedModal>

      {/* Start new confirmation modal — responsive: mobile (full-width card, touch targets) + tablet/desktop */}
      <AnimatePresence>
        {isStartNewModalOpen && (
          <motion.div
            key="start-new-modal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-[6px] bg-black/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={setIsStartNewModalOpenFalse}
            role="dialog"
            aria-modal="true"
            aria-labelledby="start-new-modal-title"
            aria-describedby="start-new-modal-desc"
          >
            <motion.div
              className="bg-white rounded-xl sm:rounded-2xl p-5 sm:p-6 max-w-[400px] sm:max-w-[420px] w-full mx-4 sm:mx-6 border border-[#e2e8f0] shadow-xl max-h-[90vh] overflow-y-auto"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex gap-2.5 sm:gap-3 mb-5 sm:mb-6">
                <div className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#e8f5e9] flex items-center justify-center">
                  <FileEdit
                    className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#2c492e]"
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <h2
                    id="start-new-modal-title"
                    className="text-[17px] sm:text-[18px] font-semibold text-[#1a1a1a] font-dm-sans"
                  >
                    Start a new analysis?
                  </h2>
                  <p
                    id="start-new-modal-desc"
                    className="text-[13px] sm:text-[14px] text-[#606060] mt-1 font-dm-sans leading-snug"
                  >
                    Your current analysis and improved text will be cleared. Copy your improved text
                    first if you’d like to keep it.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-5 sm:gap-4">
                <button
                  type="button"
                  onClick={handleCopyImproved}
                  className="flex items-center justify-center gap-2 w-full sm:w-auto sm:self-start min-h-[48px] sm:min-h-0 py-3 sm:py-2.5 px-3 rounded-lg text-[13px] sm:text-[14px] font-medium text-[#2c492e] hover:text-[#1f3321] hover:bg-[#f4f5f4] transition-colors cursor-pointer font-inter touch-manipulation"
                >
                  {copiedImproved ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      Copy improved text first
                    </>
                  )}
                </button>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-4 sm:gap-3">
                  <button
                    type="button"
                    ref={startNewCancelRef}
                    onClick={setIsStartNewModalOpenFalse}
                    className="min-h-[52px] sm:min-h-[44px] px-4 py-3 sm:py-2.5 text-[14px] font-medium text-[#2c492e] bg-[#f4f5f4] hover:bg-[#e8ebe8] rounded-lg transition-colors cursor-pointer font-inter touch-manipulation"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmStartNew}
                    className="min-h-[52px] sm:min-h-[44px] px-4 py-3 sm:py-2.5 bg-[#2c492e] text-white rounded-lg text-[14px] font-medium hover:bg-[#1f3321] transition-colors cursor-pointer font-inter touch-manipulation"
                  >
                    Start new
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
