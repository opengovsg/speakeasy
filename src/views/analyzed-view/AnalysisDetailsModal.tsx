import { AnimatedModal } from "../../components/AnimatedModal";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { AnalysisDetailsSections } from "./AnalysisDetailsSections";

interface AnalysisDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: ReadabilityMetrics | null;
  detectedAcronyms: string[];
}

export const AnalysisDetailsModal = ({
  isOpen,
  onClose,
  metrics,
  detectedAcronyms,
}: AnalysisDetailsModalProps) => (
  <AnimatedModal
    isOpen={isOpen}
    onClose={onClose}
    title="Analysis details"
    titleId="analysis-details-modal-title"
    modalKey="analysis-details-modal"
    contentClassName="rounded-b-none"
  >
    <AnalysisDetailsSections metrics={metrics} detectedAcronyms={detectedAcronyms} />
  </AnimatedModal>
);
