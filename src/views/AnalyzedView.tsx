import { isEmpty } from "lodash-es";
import { Suspense, useEffect, useState } from "react";
import { useBoolean } from "usehooks-ts";

import type { AnimatedModalProps } from "../components/AnimatedModal";
import type { MethodologyModalProps } from "../components/MethodologyModal";
import { useGenerateImproved } from "../hooks/useGenerateImproved";
import { lazyWithPreload } from "../lib/lazyWithPreload";
import { useAppStore } from "../stores/appStore";
import { plural } from "../utils/plural";
import { getEducationLevel } from "../utils/textAnalysis";
import { AnalyzedViewMain } from "./analyzed-view/AnalyzedViewMain";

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

export const AnalyzedView = () => {
  const {
    text,
    metrics,
    detectedAcronyms,
    detectedLongSentences,
    analyseText,
    setImprovedFromAPIResponse,
    setText,
    setViewStep,
  } = useAppStore();

  const generateMutation = useGenerateImproved();
  const isGenerating = generateMutation.isPending;
  const generateDisabled = !metrics || isGenerating;

  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;

  useEffect(() => {
    if (!text.trim()) {
      return;
    }

    analyseText();
  }, [text, analyseText]);

  const generateImprovedVersion = () => {
    if (!text || !metrics) {
      return;
    }

    generateMutation.mutate(
      {
        htmlText: text,
      },
      {
        onSuccess: (data) => {
          setImprovedFromAPIResponse(data);
        },
      }
    );
  };

  // Local UI state for modals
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
    value: isAnalysisDetailsModalOpen,
    setTrue: setIsAnalysisDetailsModalOpenTrue,
    setFalse: setIsAnalysisDetailsModalOpenFalse,
  } = useBoolean(false);

  const [hasEverOpenedAnalysisDetailsModal, setHasEverOpenedAnalysisDetailsModal] = useState(false);

  const openAnalysisDetailsModal = () => {
    setHasEverOpenedAnalysisDetailsModal(true);
    setIsAnalysisDetailsModalOpenTrue();
  };

  return (
    <>
      <AnalyzedViewMain
        text={text}
        metrics={metrics}
        educationLevel={educationLevel}
        generateDisabled={generateDisabled}
        isGenerating={isGenerating}
        detectedAcronyms={detectedAcronyms}
        detectedLongSentences={detectedLongSentences}
        onTextChange={setText}
        onGenerate={generateImprovedVersion}
        onBack={() => {
          setViewStep("default");
        }}
        onOpenMethodology={openMethodologyModal}
        onOpenResults={openAnalysisDetailsModal}
        preloadMethodologyModal={preloadMethodologyModal}
        preloadAnimatedModal={preloadAnimatedModal}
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
            contentClassName="rounded-b-none"
          >
            {/* Long sentences */}
            <section className="mb-6 sm:mb-8" aria-labelledby="section-long-sentences">
              <h3
                id="section-long-sentences"
                className="mb-2 text-[15px] font-semibold text-ink-body sm:text-[16px]"
              >
                Long sentences
              </h3>
              <p className="mb-3 text-[13px] text-ink-secondary sm:mb-4 sm:text-[14px]">
                Sentences with 20+ words are harder to read. Try breaking them into shorter ones.
              </p>
              {metrics ? (
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[20px] font-bold text-ink-stat sm:text-[24px]">
                    {metrics.longSentences}
                  </span>
                  <span className="text-[13px] text-ink-secondary sm:text-[14px]">
                    out of {metrics.sentenceCount} sentence{plural(metrics.sentenceCount)}
                  </span>
                </div>
              ) : (
                <p className="text-[13px] text-ink-placeholder sm:text-[14px]">No data</p>
              )}
            </section>

            <section aria-labelledby="section-acronyms" className="mb-6 sm:mb-8">
              <h3
                id="section-acronyms"
                className="mb-2 text-[15px] font-semibold text-ink-body sm:text-[16px]"
              >
                Acronyms
              </h3>
              <p className="mb-3 text-[13px] text-ink-secondary sm:mb-4 sm:text-[14px]">
                Acronyms should be explained the first time they appear to ensure clarity for all
                readers.
              </p>
              {isEmpty(detectedAcronyms) ? (
                <p className="text-[13px] text-ink-placeholder sm:text-[14px]">
                  No acronyms detected
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {detectedAcronyms.map((acronym) => (
                    <span
                      key={acronym}
                      className="rounded bg-brand-subtle-fill px-2 py-1.5 text-[13px] text-brand sm:text-[14px]"
                    >
                      {acronym}
                    </span>
                  ))}
                </div>
              )}
            </section>
          </AnimatedModal>
        </Suspense>
      ) : null}
    </>
  );
};
