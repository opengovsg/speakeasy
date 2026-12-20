import { AnimatedModal } from "../../components/AnimatedModal";
import type { ChangeType } from "../../lib/changeTypes";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { ImprovedReadingLevelPair } from "./ImprovedReadingLevelPair";
import { ImprovedResultsChanges } from "./ImprovedResultsChanges";

interface ImprovedResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  changesMade: ChangeType[];
}

export const ImprovedResultsModal = ({
  isOpen,
  onClose,
  metrics,
  improvedMetrics,
  changesMade,
}: ImprovedResultsModalProps) => (
  <AnimatedModal
    isOpen={isOpen}
    onClose={onClose}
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
      <p className="mb-2 text-[12px] text-ink-secondary lg:text-[14px]">Target: Secondary 1-2.</p>
      <ImprovedReadingLevelPair metrics={metrics} improvedMetrics={improvedMetrics} />
    </section>
    <ImprovedResultsChanges metrics={metrics} changesMade={changesMade} />
  </AnimatedModal>
);
