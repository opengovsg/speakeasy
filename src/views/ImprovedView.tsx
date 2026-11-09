import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { sileo } from "sileo";
import { useBoolean, useTimeout } from "usehooks-ts";

import type { AnimatedModalProps } from "../components/AnimatedModal";
import type { MethodologyModalProps } from "../components/MethodologyModal";
import type { StartNewModalProps } from "../components/StartNewModal";
import { CHANGE_TYPE_LABELS } from "../lib/changeTypes";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { getEducationLevel } from "../utils/textAnalysis";
import {
  changeListBulletClassName,
  changeListTextClassName,
} from "./improved-view/changeListItemClasses";
import { ImprovedViewDesktop } from "./improved-view/ImprovedViewDesktop";
import { ImprovedViewMobile } from "./improved-view/ImprovedViewMobile";

const { Component: MethodologyModal, preload: preloadMethodologyModal } =
  lazyWithPreload<MethodologyModalProps>(async () => {
    const m = await import("../components/MethodologyModal");

    return { default: m.MethodologyModal };
  });

const { Component: AnimatedModal, preload: preloadAnimatedModal } =
  lazyWithPreload<AnimatedModalProps>(async () => {
    const m = await import("../components/AnimatedModal");

    return { default: m.AnimatedModal };
  });

const { Component: StartNewModal, preload: preloadStartNewModal } =
  lazyWithPreload<StartNewModalProps>(async () => {
    const m = await import("../components/StartNewModal");

    return { default: m.StartNewModal };
  });

const Confetti = lazy(async () => {
  const m = await import("../components/Confetti");

  return { default: m.Confetti };
});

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

  const [copiedImproved, setCopiedImproved] = useState(false);
  useTimeout(
    () => {
      setCopiedImproved(false);
    },
    copiedImproved ? 2000 : null
  );

  const {
    value: isMethodologyModalOpen,
    setTrue: setIsMethodologyModalOpenTrue,
    setFalse: setIsMethodologyModalOpenFalse,
  } = useBoolean(false);

  const [hasEverOpenedMethodologyModal, setHasEverOpenedMethodologyModal] = useState(false);

  const openMethodologyModal = () => {
    setHasEverOpenedMethodologyModal(true);
    setIsMethodologyModalOpenTrue();
  };

  const {
    value: isStartNewModalOpen,
    setTrue: setIsStartNewModalOpenTrue,
    setFalse: setIsStartNewModalOpenFalse,
  } = useBoolean(false);

  const [hasEverOpenedStartNewModal, setHasEverOpenedStartNewModal] = useState(false);

  const startNewCancelRef = useRef<HTMLButtonElement>(null);

  const openStartNewModal = () => {
    setHasEverOpenedStartNewModal(true);
    setIsStartNewModalOpenTrue();
    queueMicrotask(() => {
      startNewCancelRef.current?.focus();
    });
  };

  const {
    value: isResultsModalOpen,
    setTrue: setIsResultsModalOpenTrue,
    setFalse: setIsResultsModalOpenFalse,
  } = useBoolean(false);

  const [hasEverOpenedResultsModal, setHasEverOpenedResultsModal] = useState(false);

  const openResultsModal = () => {
    setHasEverOpenedResultsModal(true);
    setIsResultsModalOpenTrue();
  };

  const [textTab, setTextTab] = useState<"original" | "improved">("improved");

  const handleConfirmStartNew = () => {
    setIsStartNewModalOpenFalse();
    resetAll();
  };

  useEffect(() => {
    if (!isStartNewModalOpen) {
      return () => {
        void 0;
      };
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsStartNewModalOpenFalse();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isStartNewModalOpen, setIsStartNewModalOpenFalse]);

  const showCopiedFeedback = () => {
    setCopiedImproved(true);
  };

  const handleCopyImproved = async () => {
    try {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = improvedVersion;
      const plainText = tempDiv.textContent ?? "";

      const htmlForClipboard = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${improvedVersion}</body></html>`;

      const supportsRichClipboard =
        "clipboard" in navigator && typeof ClipboardItem !== "undefined";

      if (!supportsRichClipboard) {
        await navigator.clipboard.writeText(plainText);
        showCopiedFeedback();

        return;
      }

      const htmlBlob = new Blob([htmlForClipboard], { type: "text/html" });
      const textBlob = new Blob([plainText], { type: "text/plain" });

      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": htmlBlob,
          "text/plain": textBlob,
        }),
      ]);
      showCopiedFeedback();
    } catch (error) {
      console.error("Failed to copy:", error);
      sileo.error({
        description: "Please try selecting and copying manually.",
        title: "Failed to copy to clipboard.",
      });
    }
  };

  const onCopyImproved = () => {
    void handleCopyImproved();
  };

  const totalChangesCount = changesMade.length;

  const panelProps = {
    copiedImproved,
    detectedAcronyms,
    detectedLongSentences,
    improvedMetrics,
    improvedVersion,
    metrics,
    onCopyImproved,
    onOpenMethodology: openMethodologyModal,
    onOpenResults: openResultsModal,
    onOpenStartNew: openStartNewModal,
    originalText,
    preloadAnimatedModal,
    preloadMethodologyModal,
    preloadStartNewModal,
    replacements,
    totalChangesCount,
    updateImprovedContent,
  };

  return (
    <>
      <ImprovedViewMobile
        {...panelProps}
        changesMade={changesMade}
        setTextTab={setTextTab}
        textTab={textTab}
      />
      <ImprovedViewDesktop {...panelProps} changesMade={changesMade} />

      {hasEverOpenedResultsModal ? (
        <Suspense fallback={null}>
          <AnimatedModal
            isOpen={isResultsModalOpen}
            onClose={setIsResultsModalOpenFalse}
            title="Reading level & changes"
            titleId="results-modal-title"
            modalKey="results-modal"
          >
            <section className="mb-6 sm:mb-8" aria-labelledby="results-reading-level">
              <h3
                id="results-reading-level"
                className="mb-2 text-[15px] font-semibold text-ink-body-soft sm:mb-3 sm:text-[16px]"
              >
                Reading level
              </h3>
              <p className="mb-2 text-[12px] text-ink-secondary sm:text-[12px] lg:text-[14px]">
                Target: Secondary 1-2.
              </p>
              <div className="flex gap-3 sm:gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-surface-soft p-2.5 sm:p-3">
                  <span className="text-[12px] tracking-wide text-ink-secondary uppercase sm:text-[14px]">
                    Before
                  </span>
                  <span className="flex flex-col gap-0.5 text-[14px] font-medium wrap-break-word text-ink-secondary">
                    {metrics === null ? (
                      "N/A"
                    ) : (
                      <>
                        <span>{getEducationLevel(metrics.gradeLevel).level}</span>
                        <span className="text-[12px] text-ink-secondary sm:text-[13px]">
                          Reading ease score: {Math.round(metrics.readingEase)}/100
                        </span>
                      </>
                    )}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-brand-subtle p-2.5 sm:p-3">
                  <span className="text-[12px] tracking-wide text-ink-secondary uppercase sm:text-[14px]">
                    After
                  </span>
                  <span className="flex flex-col gap-0.5 text-[14px] font-semibold wrap-break-word text-brand">
                    {improvedMetrics === null ? (
                      "N/A"
                    ) : (
                      <>
                        <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
                        <span className="text-[12px] text-brand sm:text-[13px]">
                          Reading ease score: {Math.round(improvedMetrics.readingEase)}/100
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </section>
            <section aria-labelledby="results-changes-made" className="mb-6 sm:mb-8">
              <h3
                id="results-changes-made"
                className="mb-2 text-[15px] font-semibold text-ink-body-soft sm:mb-3 sm:text-[16px]"
              >
                Changes made
              </h3>
              {changesMade.length === 0 ? (
                <p className="text-[14px] text-ink-placeholder">No changes detected</p>
              ) : (
                <>
                  {metrics === null ? null : (
                    <p className="mb-4 text-[14px] wrap-break-word text-ink-secondary">
                      Your original text was at a {getEducationLevel(metrics.gradeLevel).level}{" "}
                      level.
                    </p>
                  )}
                  <ul className="space-y-3">
                    {changesMade.map((change) => (
                      <li key={`modal-${change}`} className="flex min-w-0 items-baseline gap-2">
                        <span className={changeListBulletClassName}>•</span>
                        <span className={changeListTextClassName}>
                          {CHANGE_TYPE_LABELS[change]}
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

      {hasEverOpenedMethodologyModal ? (
        <Suspense fallback={null}>
          <MethodologyModal
            isOpen={isMethodologyModalOpen}
            onClose={setIsMethodologyModalOpenFalse}
          />
        </Suspense>
      ) : null}

      {hasEverOpenedStartNewModal ? (
        <Suspense fallback={null}>
          <StartNewModal
            isOpen={isStartNewModalOpen}
            onClose={setIsStartNewModalOpenFalse}
            onConfirm={handleConfirmStartNew}
            onCopyImproved={onCopyImproved}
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
