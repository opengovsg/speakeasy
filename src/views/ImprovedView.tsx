import { difference } from "lodash-es";
import { Plus, Copy, Check, ChevronRight, CircleHelp } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { useBoolean } from "usehooks-ts";

import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { cn } from "../lib/cn";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { plural } from "../utils/plural";
import { getEducationLevel, getTargetLevelName } from "../utils/textAnalysis";

const { Component: MethodologyModal, preload: preloadMethodologyModal } = lazyWithPreload(() =>
  import("../components/MethodologyModal").then((m) => ({ default: m.MethodologyModal })),
);

const { Component: AnimatedModal, preload: preloadAnimatedModal } = lazyWithPreload(() =>
  import("../components/AnimatedModal").then((m) => ({ default: m.AnimatedModal })),
);

const { Component: StartNewModal, preload: preloadStartNewModal } = lazyWithPreload(() =>
  import("../components/StartNewModal").then((m) => ({ default: m.StartNewModal })),
);

const { Component: Confetti } = lazyWithPreload(() =>
  import("../components/Confetti").then((m) => ({ default: m.Confetti })),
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

  // Local UI state
  const [copiedImproved, setCopiedImproved] = useState(false);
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
    value: isStartNewModalOpen,
    setTrue: setIsStartNewModalOpenTrue,
    setFalse: setIsStartNewModalOpenFalse,
  } = useBoolean(false);
  const [hasEverOpenedStartNewModal, setHasEverOpenedStartNewModal] = useState(false);

  const {
    value: isResultsModalOpen,
    setTrue: setIsResultsModalOpenTrue,
    setFalse: setIsResultsModalOpenFalse,
  } = useBoolean(false);
  const [hasEverOpenedResultsModal, setHasEverOpenedResultsModal] = useState(false);
  useEffect(() => {
    if (isResultsModalOpen) setHasEverOpenedResultsModal(true);
  }, [isResultsModalOpen]);

  const [textTab, setTextTab] = useState<"original" | "improved">("improved");

  const targetGradeLevel = getTargetGradeLevel();

  const startNewCancelRef = useRef<HTMLButtonElement>(null);

  const handleConfirmStartNew = () => {
    setIsStartNewModalOpenFalse();
    resetAll();
  };

  // Escape closes the Start new modal; focus cancel when opened
  useEffect(() => {
    if (!isStartNewModalOpen) return;
    setHasEverOpenedStartNewModal(true);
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
    <div className="mx-auto flex min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:p-6">
      {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
      <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:overflow-visible lg:pb-0">
        {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
        <div className="flex grid-cols-12 flex-col-reverse gap-3 overflow-hidden rounded-[12px] border border-[#ddd] sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:flex-col lg:gap-0">
          {/* Left side (40%): title, Start new, Reading level, Changes made — same order as AnalyzedView */}
          <div className="flex shrink-0 flex-col lg:col-span-2 lg:h-full lg:min-h-0 lg:overflow-y-auto">
            <div className="flex h-full flex-col bg-[#fdfdfd] p-9 lg:border-r lg:border-[#ddd]">
              {/* Top section: title + desktop Start new */}
              <div className="flex flex-col gap-6">
                <h1
                  className="text-[24px] leading-[28px] text-[#1A201B] lg:text-[32px] lg:leading-[36px]"
                  style={{ fontFamily: "Instrument Serif" }}
                >
                  Improved
                </h1>
                <div className="hidden lg:block">
                  <button
                    onClick={setIsStartNewModalOpenTrue}
                    onMouseEnter={preloadStartNewModal}
                    onFocus={preloadStartNewModal}
                    onTouchStart={preloadStartNewModal}
                    className="flex cursor-pointer touch-manipulation items-center gap-2 rounded-md bg-[#2c492e] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Start new</span>
                  </button>
                </div>
              </div>

              {/* Mobile only: Reading level (before/after) + trigger to open Changes in modal */}
              <div className="mt-6 lg:hidden">
                <button
                  type="button"
                  onClick={setIsResultsModalOpenTrue}
                  onMouseEnter={preloadAnimatedModal}
                  onFocus={preloadAnimatedModal}
                  onTouchStart={preloadAnimatedModal}
                  className="w-full touch-manipulation overflow-hidden rounded-md border border-[#ddd] bg-white text-left transition-colors hover:bg-[#f8f8f8] active:bg-[#f0f0f0]"
                >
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
                    <div className="flex gap-2">
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#f8f8f8] p-2">
                        <span className="text-[11px] tracking-wide text-[#606060] uppercase">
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
                        <span className="text-[11px] tracking-wide text-[#606060] uppercase">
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
                  <div className="flex items-center justify-between gap-2 border-t border-[#eee] px-3 py-2.5">
                    <span className="text-[13px] text-[#606060]">
                      {totalChangesCount} change{plural(totalChangesCount)} made
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#999]" aria-hidden />
                  </div>
                </button>
              </div>

              {/* Desktop: Reading level card */}
              <div className="mt-6 hidden shrink-0 lg:block">
                <div className="rounded-md border border-[#ddd] bg-white p-5">
                  <div className="mb-2 sm:mb-3 lg:mb-6">
                    <div className="mb-0.5 flex items-center gap-2 sm:mb-1">
                      <h3 className="text-[17px] font-semibold text-[#333] sm:text-[20px]">
                        Reading level
                      </h3>
                      <button
                        type="button"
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
              <div className="mt-6 hidden min-h-0 flex-1 flex-col overflow-hidden lg:flex">
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-[#ddd] bg-white p-5">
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
                            Your original text was at a{" "}
                            {getEducationLevel(metrics.gradeLevel).level} level.
                          </p>
                        ) : null}
                        <ul className="space-y-3 sm:space-y-3">
                          {allChangesWithType.map(({ change, critical }, index) => (
                            <li
                              key={critical ? `critical-${index}` : `change-${index}`}
                              className="flex min-w-0 items-baseline gap-2"
                            >
                              <span
                                className={cn(bulletBase, critical && "font-bold text-[#2c492e]")}
                              >
                                •
                              </span>
                              <span
                                className={cn(textBase, critical && "font-medium text-[#2c492e]")}
                              >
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
            </div>
          </div>

          {/* Right side (60%): Original + Improved — before/after editor, same as AnalyzedView */}
          <div className="flex flex-col bg-[rgba(100,123,105,1)] lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
            <div className="flex min-h-[300px] flex-1 flex-col p-[36px] lg:h-full lg:max-h-[calc(100vh-100px)] lg:min-h-0">
              {/* Toggle: Original / Improved (mobile + desktop) */}
              <div className="mb-3 flex w-full shrink-0 items-center justify-between gap-3">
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
                    onClick={() => setTextTab("original")}
                    className={cn(
                      "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2 lg:px-4 lg:py-2 lg:text-[14px]",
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
                    id="improved-tab"
                    aria-selected={textTab === "improved"}
                    aria-controls="improved-panel"
                    onClick={() => setTextTab("improved")}
                    className={cn(
                      "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2 lg:px-4 lg:py-2 lg:text-[14px]",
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
                    className="flex min-h-[36px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-[#2c492e] bg-white px-3 py-1.5 text-[12px] font-medium text-[#2c492e] transition-colors hover:bg-[#ebf1eb] lg:min-h-[40px] lg:px-4 lg:py-2 lg:text-[14px]"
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
              {/* Content: one of Original or Improved based on toggle */}
              <div
                id="original-panel"
                role="tabpanel"
                aria-labelledby="original-tab"
                hidden={textTab !== "original"}
                className="min-h-0 flex-1 overflow-hidden"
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
                className="min-h-0 flex-1 overflow-hidden"
              >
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
        </div>
      </div>

      <MobileBottomStrip actionRowClassName="flex justify-end">
        <button
          onClick={setIsStartNewModalOpenTrue}
          onMouseEnter={preloadStartNewModal}
          onFocus={preloadStartNewModal}
          onTouchStart={preloadStartNewModal}
          className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-md bg-[#2c492e] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#1f3321]"
        >
          <Plus className="h-4 w-4" />
          <span>Start new</span>
        </button>
      </MobileBottomStrip>

      {/* Reading level & changes modal (mobile): bottom sheet with same content */}
      {hasEverOpenedResultsModal ? (
        <Suspense fallback={null}>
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
                      Your original text was at a {getEducationLevel(metrics.gradeLevel).level}{" "}
                      level.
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
        </Suspense>
      ) : null}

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
      {hasEverOpenedStartNewModal ? (
        <Suspense fallback={null}>
          <StartNewModal
            isOpen={isStartNewModalOpen}
            onClose={setIsStartNewModalOpenFalse}
            onConfirm={handleConfirmStartNew}
            onCopyImproved={handleCopyImproved}
            copiedImproved={copiedImproved}
            cancelRef={startNewCancelRef}
          />
        </Suspense>
      ) : null}

      <Suspense fallback={null}>
        <Confetti />
      </Suspense>
    </div>
  );
};
