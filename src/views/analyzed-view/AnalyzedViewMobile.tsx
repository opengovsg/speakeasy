import { AnalysisEditor } from "../../components/AnalysisEditor";
import { Footer } from "../../components/Footer";
import { cn } from "../../lib/cn";
import { AnalyzedMobileHero } from "./AnalyzedMobileHero";
import type { AnalyzedViewSectionProps } from "./analyzedViewSectionProps";

export const AnalyzedViewMobile = ({
  text,
  editable,
  metrics,
  educationLevel,
  generateDisabled,
  isGenerating,
  detectedAcronyms,
  detectedLongSentences,
  onTextChange,
  onGenerate,
  onBack,
  onOpenMethodology,
  onOpenResults,
  preloadMethodologyModal,
  preloadAnimatedModal,
}: AnalyzedViewSectionProps) => (
  <div className="flex min-h-0 w-full flex-1 flex-col overflow-y-scroll lg:hidden">
    <div className="flex min-h-0 flex-1 flex-col border border-border-ui">
      <AnalyzedMobileHero
        metrics={metrics}
        educationLevel={educationLevel}
        detectedAcronyms={detectedAcronyms}
        isGenerating={isGenerating}
        onBack={onBack}
        onOpenMethodology={onOpenMethodology}
        onOpenResults={onOpenResults}
        preloadMethodologyModal={preloadMethodologyModal}
        preloadAnimatedModal={preloadAnimatedModal}
      />

      <div className="min-h-120 flex-1 bg-brand-hero p-6">
        <AnalysisEditor
          value={text}
          editable={editable}
          onChange={onTextChange}
          longSentences={detectedLongSentences}
          acronyms={detectedAcronyms}
          floatingBottom={
            <button
              type="button"
              onClick={onGenerate}
              disabled={generateDisabled}
              className={cn(
                "flex w-full items-start justify-center gap-5 rounded-[6px] bg-brand-secondary px-6 py-2 text-[14px] font-medium text-white shadow-dropdown",
                generateDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
              )}
            >
              {isGenerating ? "Generating..." : "Generate improved version"}
            </button>
          }
        />
      </div>

      <div className="flex shrink-0 items-start justify-center gap-5 self-stretch rounded-none border-t border-border-subtle bg-surface-app px-6 py-3">
        <Footer />
      </div>
    </div>
  </div>
);
