import type { ReadabilityMetrics } from "../../utils/textAnalysis";

export interface AnalyzedViewSectionProps {
  text: string;
  editable: boolean;
  metrics: ReadabilityMetrics | null;
  educationLevel: { level: string } | null;
  generateDisabled: boolean;
  isGenerating: boolean;
  detectedAcronyms: string[];
  detectedLongSentences: string[];
  onTextChange: (value: string) => void;
  onGenerate: () => void;
  onBack: () => void;
  onOpenMethodology: () => void;
  onOpenResults: () => void;
  preloadMethodologyModal: () => void;
  preloadAnimatedModal: () => void;
}
