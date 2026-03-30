import { Plus, Copy, Check, ChevronRight, CircleHelp } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { useBoolean, useTimeout } from "usehooks-ts";

import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { Footer } from "../components/Footer";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { CHANGE_TYPE_LABELS } from "../lib/changeTypes";
import { cn } from "../lib/cn";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { plural } from "../utils/plural";
import { getEducationLevel } from "../utils/textAnalysis";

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
    replacements,
    updateImprovedContent,
    resetAll,
  } = useAppStore();

  // Local UI state
  const [copiedImproved, setCopiedImproved] = useState(false);
  useTimeout(() => setCopiedImproved(false), copiedImproved ? 2000 : null);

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

  const showCopiedFeedback = () => setCopiedImproved(true);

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
          showCopiedFeedback();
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
        showCopiedFeedback();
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

  const totalChangesCount = changesMade.length;

  const mobileView = (
    <>
      {/* Tablet and below: 3 sections within the view (hero, editor, sticky footer) */}
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden lg:hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden border border-[#ddd]">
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
                          onClick={setIsMethodologyModalOpenTrue}
                          onMouseEnter={preloadMethodologyModal}
                          onFocus={preloadMethodologyModal}
                          onTouchStart={preloadMethodologyModal}
                          className="shrink-0 cursor-pointer touch-manipulation text-[#2c492e] hover:text-[#1f3321]"
                          aria-label="How we calculate reading level"
                        >
                          <CircleHelp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#606060] sm:text-[12px]">
                        Target: Secondary 1-2.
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

                  {/* Only the changes bar should open the results modal */}
                  <button
                    type="button"
                    onClick={setIsResultsModalOpenTrue}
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
                    onClick={() => setTextTab("original")}
                    className={cn(
                      "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2",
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
                      "cursor-pointer touch-manipulation rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2c492e] focus-visible:ring-offset-2",
                      textTab === "improved"
                        ? "bg-white text-[#2c492e] shadow-sm"
                        : "text-[#606060] hover:text-[#333]",
                    )}
                  >
                    Improved version
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyImproved}
                  disabled={textTab !== "improved"}
                  aria-hidden={textTab !== "improved"}
                  tabIndex={textTab !== "improved" ? -1 : 0}
                  className={cn(
                    "flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-medium whitespace-nowrap text-[#2c492e] transition-colors hover:bg-[#ebf1eb]",
                    textTab === "improved"
                      ? "pointer-events-auto cursor-pointer opacity-100"
                      : "pointer-events-none opacity-0",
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

  {
    /* Desktop (lg+): keep existing layout */
  }
  const desktopView = (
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
                              {changesMade.map((change, index) => (
                                <li
                                  key={`${change}-${index}`}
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
                    <h2 className="mb-2 shrink-0 text-[20px] font-semibold text-[#333]">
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
                      onCopy={handleCopyImproved}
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

  return (
    <>
      {mobileView}
      {desktopView}

      {/* Reading level & changes modal */}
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
                Target: Secondary 1-2.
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
              {changesMade.length === 0 ? (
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
                    {changesMade.map((change, index) => (
                      <li
                        key={`modal-${change}-${index}`}
                        className="flex min-w-0 items-baseline gap-2"
                      >
                        <span className={bulletBase}>•</span>
                        <span className={textBase}>{CHANGE_TYPE_LABELS[change]}</span>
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
    </>
  );
};
