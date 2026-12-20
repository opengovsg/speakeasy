import { Suspense } from "react";

import { LoadingOverlay } from "../components/LoadingOverlay";
import type { MethodologyModalProps } from "../components/MethodologyModal";
import { useDialog } from "../hooks/useDialog";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { getEducationLevel } from "../utils/textAnalysis";
import { AnalysisDetailsModal } from "./analyzed-view/AnalysisDetailsModal";
import { AnalyzedViewMain } from "./analyzed-view/AnalyzedViewMain";

const { Component: MethodologyModal, preload: preloadMethodologyModal } =
  lazyWithPreload<MethodologyModalProps>(async () => {
    const m = await import("../components/MethodologyModal");

    return { default: m.MethodologyModal };
  });

const { preload: preloadAnimatedModal } = lazyWithPreload(async () => {
  const m = await import("../components/AnimatedModal");

  return { default: m.AnimatedModal };
});

export const AnalyzedView = () => {
  const {
    text,
    metrics,
    detectedAcronyms,
    detectedLongSentences,
    generate,
    isGenerating,
    setText,
    back,
  } = useAppStore();

  const generateDisabled = !metrics || isGenerating;

  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;

  const methodology = useDialog();
  const analysisDetails = useDialog();

  return (
    <>
      <div className="flex min-h-0 w-full flex-1 flex-col" inert={isGenerating ? true : undefined}>
        <AnalyzedViewMain
          text={text}
          metrics={metrics}
          educationLevel={educationLevel}
          editable={!isGenerating}
          generateDisabled={generateDisabled}
          isGenerating={isGenerating}
          detectedAcronyms={detectedAcronyms}
          detectedLongSentences={detectedLongSentences}
          onTextChange={setText}
          onGenerate={generate}
          onBack={back}
          onOpenMethodology={methodology.handleOpen}
          onOpenResults={analysisDetails.handleOpen}
          preloadMethodologyModal={preloadMethodologyModal}
          preloadAnimatedModal={preloadAnimatedModal}
        />
        {/* Methodology Modal - lazy-loaded when first opened; stays mounted for close animation */}
        {methodology.isMounted ? (
          <Suspense fallback={null}>
            <MethodologyModal isOpen={methodology.isOpen} onClose={methodology.handleClose} />
          </Suspense>
        ) : null}

        {/* Analysis details modal: Long sentences and Acronyms — tall and scrollable for phones/curved screens */}
        {analysisDetails.isMounted ? (
          <Suspense fallback={null}>
            <AnalysisDetailsModal
              isOpen={analysisDetails.isOpen}
              onClose={analysisDetails.handleClose}
              metrics={metrics}
              detectedAcronyms={detectedAcronyms}
            />
          </Suspense>
        ) : null}
      </div>
      {isGenerating ? <LoadingOverlay /> : null}
    </>
  );
};
