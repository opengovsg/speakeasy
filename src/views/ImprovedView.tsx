import { Effect } from "effect";
import { lazy, Suspense, useRef, useState } from "react";

import { useCopyFeedback, useDialog } from "../hooks/useDialog";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { copyImprovedTextReport } from "./improved-view/copyImprovedText";
import { ImprovedViewDesktop } from "./improved-view/ImprovedViewDesktop";
import { ImprovedViewMobile } from "./improved-view/ImprovedViewMobile";
import { ImprovedViewModals } from "./improved-view/ImprovedViewModals";

const { preload: preloadMethodologyModal } = lazyWithPreload(async () => {
  const m = await import("../components/MethodologyModal");

  return { default: m.MethodologyModal };
});

const { preload: preloadAnimatedModal } = lazyWithPreload(async () => {
  const m = await import("../components/AnimatedModal");

  return { default: m.AnimatedModal };
});

const { preload: preloadStartNewModal } = lazyWithPreload(async () => {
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

  const { copied: copiedImproved, markCopied } = useCopyFeedback(2000);
  const methodology = useDialog();
  const startNew = useDialog(true);
  const results = useDialog();
  const startNewCancelRef = useRef<HTMLButtonElement>(null);

  const openStartNewModal = () => {
    startNew.handleOpen();
    queueMicrotask(() => {
      startNewCancelRef.current?.focus();
    });
  };

  const [textTab, setTextTab] = useState<"original" | "improved">("improved");

  const handleConfirmStartNew = () => {
    startNew.handleClose();
    resetAll();
  };

  const onCopyImproved = () => {
    void Effect.runPromise(copyImprovedTextReport(improvedVersion, markCopied));
  };

  const panelProps = {
    copiedImproved,
    detectedAcronyms,
    detectedLongSentences,
    improvedMetrics,
    improvedVersion,
    metrics,
    onCopyImproved,
    onOpenMethodology: methodology.handleOpen,
    onOpenResults: results.handleOpen,
    onOpenStartNew: openStartNewModal,
    originalText,
    preloadAnimatedModal,
    preloadMethodologyModal,
    preloadStartNewModal,
    replacements,
    totalChangesCount: changesMade.length,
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
      <ImprovedViewModals
        results={results}
        methodology={methodology}
        startNew={startNew}
        metrics={metrics}
        improvedMetrics={improvedMetrics}
        changesMade={changesMade}
        onConfirmStartNew={handleConfirmStartNew}
        onCopyImproved={onCopyImproved}
        copiedImproved={copiedImproved}
        cancelRef={startNewCancelRef}
      />
      <Suspense fallback={null}>
        <Confetti />
      </Suspense>
    </>
  );
};
