import { Suspense } from "react";
import type { RefObject } from "react";

import type { MethodologyModalProps } from "../../components/MethodologyModal";
import type { StartNewModalProps } from "../../components/StartNewModal";
import type { ChangeType } from "../../lib/changeTypes";
import { lazyWithPreload } from "../../lib/lazyWithPreload";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { ImprovedResultsModal } from "./ImprovedResultsModal";

const { Component: MethodologyModal } = lazyWithPreload<MethodologyModalProps>(async () => {
  const m = await import("../../components/MethodologyModal");

  return { default: m.MethodologyModal };
});

const { Component: StartNewModal } = lazyWithPreload<StartNewModalProps>(async () => {
  const m = await import("../../components/StartNewModal");

  return { default: m.StartNewModal };
});

interface DialogState {
  isMounted: boolean;
  isOpen: boolean;
  handleClose: () => void;
}

interface ImprovedViewModalsProps {
  results: DialogState;
  methodology: DialogState;
  startNew: DialogState;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  changesMade: ChangeType[];
  onConfirmStartNew: () => void;
  onCopyImproved: () => void;
  copiedImproved: boolean;
  cancelRef: RefObject<HTMLButtonElement | null>;
}

export const ImprovedViewModals = ({
  results,
  methodology,
  startNew,
  metrics,
  improvedMetrics,
  changesMade,
  onConfirmStartNew,
  onCopyImproved,
  copiedImproved,
  cancelRef,
}: ImprovedViewModalsProps) => (
  <>
    {results.isMounted ? (
      <Suspense fallback={null}>
        <ImprovedResultsModal
          isOpen={results.isOpen}
          onClose={results.handleClose}
          metrics={metrics}
          improvedMetrics={improvedMetrics}
          changesMade={changesMade}
        />
      </Suspense>
    ) : null}

    {methodology.isMounted ? (
      <Suspense fallback={null}>
        <MethodologyModal isOpen={methodology.isOpen} onClose={methodology.handleClose} />
      </Suspense>
    ) : null}

    {startNew.isMounted ? (
      <Suspense fallback={null}>
        <StartNewModal
          isOpen={startNew.isOpen}
          onClose={startNew.handleClose}
          onConfirm={onConfirmStartNew}
          onCopyImproved={onCopyImproved}
          copiedImproved={copiedImproved}
          cancelRef={cancelRef}
        />
      </Suspense>
    ) : null}
  </>
);
