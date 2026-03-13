import "@opengovsg/confetti/confetti.css";
import { PopoverConfetti, useVisibleAfterDelay } from "@opengovsg/confetti";
import { AnimatePresence, motion } from "framer-motion";
import { difference } from "lodash-es";
import { Plus, Copy, Check, ChevronRight, FilePen, CircleHelp } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { useBoolean } from "usehooks-ts";

import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { AnimatedModal } from "../components/AnimatedModal";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";
import { plural } from "../utils/plural";
import { getEducationLevel, getTargetLevelName } from "../utils/textAnalysis";

const MethodologyModal = lazy(() =>
  import("../components/MethodologyModal").then((m) => ({ default: m.MethodologyModal })),
);

// Base = regular style; critical overrides merged via cn/twMerge
const bulletBase = "shrink-0 text-[14px] leading-normal text-[#606060]";
const textBase = "text-[14px] leading-normal wrap-break-word min-w-0 text-[#606060]";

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
    getTargetGradeLevel,
  } = useAppStore();

  // Add 7 second delay to the confetti popup
  const { isVisible } = useVisibleAfterDelay({ delay: 7 * 1000 });

  // Local UI state
  const [copiedImproved, setCopiedImproved] = useState(false);
  const {
    value: isMethodologyModalOpen,
    setTrue: setIsMethodologyModalOpenTrue,
    setFalse: setIsMethodologyModalOpenFalse,
  } = useBoolean(false);
  const [hasEverOpenedMethodologyModal, setHasEverOpenedMethodologyModal] = useState(false);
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

  const targetGradeLevel = getTargetGradeLevel();

  useEffect(() => {
    if (isMethodologyModalOpen) setHasEverOpenedMethodologyModal(true);
  }, [isMethodologyModalOpen]);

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

  // Regular changes (excluding critical); React Compiler auto-optimizes
  const regularChanges = difference(changesMade, criticalChanges);
  const totalChangesCount = criticalChanges.length + regularChanges.length;
  const allChangesWithType: { change: string; critical: boolean }[] = [
    ...criticalChanges.map((change) => ({ change, critical: true })),
    ...regularChanges.map((change) => ({ change, critical: false })),
  ];

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:p-6">
      {/* Header */}
      <div className="mb-3 flex flex-col gap-2 sm:mb-5 sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] lg:text-[28px]">
            Analysis
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button
            onClick={setIsStartNewModalOpenTrue}
            className="flex cursor-pointer touch-manipulation items-center gap-2 rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]"
          >
            <Plus className="h-4 w-4" />
            <span>Start new</span>
          </button>
        </div>
      </div>

      {/* Content: mobile = right on top + tabbed Original/Improved; desktop = 3-column grid */}
      <div className="flex min-h-0 flex-1 grid-cols-12 flex-col gap-3 sm:gap-5 lg:grid lg:h-[calc(100vh-222px)]">
        {/* Mobile only: Reading level (before/after) + trigger to open Changes in modal */}
        <div className="order-1 shrink-0 lg:hidden">
          <button
            type="button"
            onClick={setIsResultsModalOpenTrue}
            className="w-full touch-manipulation overflow-hidden rounded-md border border-[#ddd] bg-[#fdfdfd] text-left transition-colors hover:bg-[#f8f8f8] active:bg-[#f0f0f0]"
          >
            {/* Reading level: Before | After (green-after design) */}
            <div className="flex flex-col gap-2 p-3">
              <div className="mb-2">
                <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                  <h3 className="text-[15px] font-semibold text-[#333] sm:text-[16px]">
                    Reading level
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setIsMethodologyModalOpenTrue();
                    }}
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
              <div className="flex gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#f8f8f8] p-2">
                  <span className="text-[11px] tracking-wide text-[#606060] uppercase">Before</span>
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
                  <span className="text-[11px] tracking-wide text-[#606060] uppercase">After</span>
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
            {/* Changes made: open modal */}
            <div className="flex items-center justify-between gap-2 border-t border-[#eee] px-3 py-2.5">
              <span className="text-[13px] text-[#606060]">
                {totalChangesCount} change{plural(totalChangesCount)} made
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#999]" aria-hidden />
            </div>
          </button>
        </div>

        {/* Right side: Reading Level + Changes — desktop only (third column) */}
        <div className="col-span-4 hidden min-h-0 shrink-0 flex-col gap-3 overflow-y-auto sm:gap-5 lg:order-3 lg:flex lg:h-full">
          {/* Reading Level Comparison */}
          <div className="shrink-0 rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:p-5">
            <div className="mb-2 sm:mb-3 lg:mb-6">
              <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                <h3 className="text-[17px] font-semibold text-[#333] sm:text-[20px]">
                  Reading level
                </h3>
                <button
                  type="button"
                  onClick={setIsMethodologyModalOpenTrue}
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
            <div className="flex gap-3 sm:gap-4">
              {/* Before */}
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
              {/* After */}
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

          {/* Changes Made */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:p-5">
            <h3 className="mb-3 text-[17px] font-semibold text-[#333] sm:mb-4 sm:text-[20px]">
              Changes made
            </h3>
            <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
              {criticalChanges.length === 0 && changesMade.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
                </div>
              ) : (
                <>
                  {metrics ? (
                    <p className="mb-4 text-[14px] wrap-break-word text-[#606060]">
                      Your original text was at a {getEducationLevel(metrics.gradeLevel).level}{" "}
                      level.
                    </p>
                  ) : null}
                  <ul className="space-y-3 sm:space-y-3">
                    {allChangesWithType.map(({ change, critical }, index) => (
                      <li
                        key={critical ? `critical-${index}` : `change-${index}`}
                        className="flex min-w-0 items-baseline gap-2"
                      >
                        <span className={cn(bulletBase, critical && "font-bold text-[#2c492e]")}>
                          •
                        </span>
                        <span className={cn(textBase, critical && "font-medium text-[#2c492e]")}>
                          {change}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Left side: Original — desktop only */}
        <div className="col-span-4 hidden h-full min-h-0 flex-col lg:order-1 lg:flex">
          <h2 className="mb-4 shrink-0 text-[20px] font-semibold text-[#333]">Original</h2>
          <div className="min-h-0 flex-1">
            <AnalysisTextViewer
              content={originalText}
              longSentences={detectedLongSentences}
              acronyms={detectedAcronyms}
            />
          </div>
        </div>

        {/* Middle: Improved Version — desktop only */}
        <div className="col-span-4 hidden h-full min-h-0 flex-col lg:order-2 lg:flex">
          <div className="mb-4">
            <h2 className="text-[20px] font-semibold text-[#333]">Improved version</h2>
          </div>
          <div className="min-h-0 flex-1">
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
        <div className="order-2 flex min-h-[300px] flex-1 flex-col lg:hidden">
          <div className="mb-3 flex w-full shrink-0 items-center justify-between gap-3">
            <div
              className="flex w-fit shrink-0 rounded-full border border-[#ddd] bg-[#eee] p-1"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={textTab === "original"}
                onClick={() => setTextTab("original")}
                className={cn(
                  "touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                  textTab === "original"
                    ? "bg-white text-[#2c492e] shadow-sm"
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
                  "touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                  textTab === "improved"
                    ? "bg-white text-[#2c492e] shadow-sm"
                    : "text-[#606060] hover:text-[#333]",
                )}
              >
                Improved version
              </button>
            </div>
            {textTab === "improved" ? (
              <button
                type="button"
                onClick={handleCopyImproved}
                className="flex min-h-[36px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-[#2c492e] bg-white px-3 py-1.5 text-[12px] font-medium text-[#2c492e] transition-colors hover:bg-[#ebf1eb]"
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
            ) : null}
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {textTab === "original" ? (
              <AnalysisTextViewer
                content={originalText}
                longSentences={detectedLongSentences}
                acronyms={detectedAcronyms}
              />
            ) : null}
            {textTab === "improved" ? (
              <ImprovedVersionViewer
                content={improvedVersion}
                originalContent={originalText}
                replacements={replacements}
                onContentChange={updateImprovedContent}
                onCopy={handleCopyImproved}
                copied={copiedImproved}
              />
            ) : null}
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
            className="mb-2 text-[15px] font-semibold text-[#333] sm:mb-3 sm:text-[16px]"
          >
            Reading level
          </h3>
          <p className="mb-2 text-[11px] text-[#606060] sm:text-[12px] lg:text-[14px]">
            Target: {getTargetLevelName(targetGradeLevel)}.
          </p>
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
                      Reading ease score: {Math.round(metrics.readingEase)}/100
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
                      Reading ease score: {Math.round(improvedMetrics.readingEase)}/100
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
            className="mb-2 text-[15px] font-semibold text-[#333] sm:mb-3 sm:text-[16px]"
          >
            Changes made
          </h3>
          {criticalChanges.length === 0 && changesMade.length === 0 ? (
            <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
          ) : (
            <>
              {metrics ? (
                <p className="mb-4 text-[14px] wrap-break-word text-[#606060]">
                  Your original text was at a {getEducationLevel(metrics.gradeLevel).level} level.
                </p>
              ) : null}
              <ul className="space-y-3">
                {allChangesWithType.map(({ change, critical }, index) => (
                  <li
                    key={critical ? `modal-critical-${index}` : `modal-change-${index}`}
                    className="flex min-w-0 items-baseline gap-2"
                  >
                    <span className={cn(bulletBase, critical && "font-bold text-[#2c492e]")}>
                      •
                    </span>
                    <span className={cn(textBase, critical && "font-medium text-[#2c492e]")}>
                      {change}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </AnimatedModal>

      {/* Methodology Modal - lazy-loaded when first opened; stays mounted for close animation */}
      {hasEverOpenedMethodologyModal ? (
        <Suspense fallback={null}>
          <MethodologyModal
            isOpen={isMethodologyModalOpen}
            onClose={setIsMethodologyModalOpenFalse}
          />
        </Suspense>
      ) : null}

      {/* Start new confirmation modal — responsive: mobile (full-width card, touch targets) + tablet/desktop */}
      <AnimatePresence>
        {isStartNewModalOpen ? (
          <motion.div
            key="start-new-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 p-4 backdrop-blur-[6px] sm:p-6"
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
              className="mx-4 max-h-[90vh] w-full max-w-[400px] overflow-y-auto rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-xl sm:mx-6 sm:max-w-[420px] sm:rounded-2xl sm:p-6"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-5 flex gap-2.5 sm:mb-6 sm:gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8f5e9] sm:h-9 sm:w-9">
                  <FilePen className="h-4 w-4 text-[#2c492e] sm:h-[18px] sm:w-[18px]" aria-hidden />
                </div>
                <div className="min-w-0">
                  <h2
                    id="start-new-modal-title"
                    className="font-dm-sans text-[17px] font-semibold text-[#1a1a1a] sm:text-[18px]"
                  >
                    Start a new analysis?
                  </h2>
                  <p
                    id="start-new-modal-desc"
                    className="mt-1 font-dm-sans text-[13px] leading-snug text-[#606060] sm:text-[14px]"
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
                  className="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg px-3 py-3 font-inter text-[13px] font-medium text-[#2c492e] transition-colors hover:bg-[#f4f5f4] hover:text-[#1f3321] sm:min-h-0 sm:w-auto sm:self-start sm:py-2.5 sm:text-[14px]"
                >
                  {copiedImproved ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0" />
                      Copy improved text first
                    </>
                  )}
                </button>
                <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-between sm:gap-3">
                  <button
                    type="button"
                    ref={startNewCancelRef}
                    onClick={setIsStartNewModalOpenFalse}
                    className="min-h-[52px] cursor-pointer touch-manipulation rounded-lg bg-[#f4f5f4] px-4 py-3 font-inter text-[14px] font-medium text-[#2c492e] transition-colors hover:bg-[#e8ebe8] sm:min-h-[44px] sm:py-2.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmStartNew}
                    className="min-h-[52px] cursor-pointer touch-manipulation rounded-lg bg-[#2c492e] px-4 py-3 font-inter text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321] sm:min-h-[44px] sm:py-2.5"
                  >
                    Start new
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div style={{ position: "fixed", bottom: "1rem", right: "1rem" }}>
        <PopoverConfetti
          surveyId="zol13qa4flssa9yh2n7lfi38"
          publishableKey="cfti_pk_0997d2597f71f89b3f90e1e70aa4dcb6"
          isSurveyVisible={isVisible}
        />
      </div>
    </div>
  );
};
