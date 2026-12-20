import { Footer } from "../../components/Footer";
import type { ChangeType } from "../../lib/changeTypes";
import type { Replacement } from "../../lib/types";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { ImprovedMobileHero } from "./ImprovedMobileHero";
import { ImprovedMobilePanels } from "./ImprovedMobilePanels";
import { ImprovedMobileTabs } from "./ImprovedMobileTabs";

export interface ImprovedViewMobileProps {
  totalChangesCount: number;
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
  originalText: string;
  improvedVersion: string;
  detectedLongSentences: string[];
  detectedAcronyms: string[];
  replacements: Replacement[];
  changesMade: ChangeType[];
  textTab: "original" | "improved";
  setTextTab: (tab: "original" | "improved") => void;
  copiedImproved: boolean;
  onCopyImproved: () => void;
  updateImprovedContent: (content: string) => void;
  onOpenMethodology: () => void;
  onOpenStartNew: () => void;
  onOpenResults: () => void;
  preloadMethodologyModal: () => void;
  preloadStartNewModal: () => void;
  preloadAnimatedModal: () => void;
}

export const ImprovedViewMobile = ({
  totalChangesCount,
  metrics,
  improvedMetrics,
  originalText,
  improvedVersion,
  detectedLongSentences,
  detectedAcronyms,
  replacements,
  textTab,
  setTextTab,
  copiedImproved,
  onCopyImproved,
  updateImprovedContent,
  onOpenMethodology,
  onOpenStartNew,
  onOpenResults,
  preloadMethodologyModal,
  preloadStartNewModal,
  preloadAnimatedModal,
}: ImprovedViewMobileProps) => (
  <div className="flex min-h-0 w-full flex-1 flex-col lg:hidden">
    <div className="flex min-h-0 flex-1 flex-col border border-border-ui">
      <ImprovedMobileHero
        totalChangesCount={totalChangesCount}
        metrics={metrics}
        improvedMetrics={improvedMetrics}
        onOpenMethodology={onOpenMethodology}
        onOpenStartNew={onOpenStartNew}
        onOpenResults={onOpenResults}
        preloadMethodologyModal={preloadMethodologyModal}
        preloadStartNewModal={preloadStartNewModal}
        preloadAnimatedModal={preloadAnimatedModal}
      />

      <div className="min-h-120 flex-1 bg-brand-hero p-6">
        <div className="flex h-full min-h-0 flex-col gap-3">
          <ImprovedMobileTabs
            textTab={textTab}
            setTextTab={setTextTab}
            copiedImproved={copiedImproved}
            onCopyImproved={onCopyImproved}
          />

          <ImprovedMobilePanels
            textTab={textTab}
            originalText={originalText}
            improvedVersion={improvedVersion}
            detectedLongSentences={detectedLongSentences}
            detectedAcronyms={detectedAcronyms}
            replacements={replacements}
            updateImprovedContent={updateImprovedContent}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-start justify-center gap-5 self-stretch rounded-none border-t border-border-subtle bg-surface-app px-6 py-3">
        <Footer />
      </div>
    </div>
  </div>
);
