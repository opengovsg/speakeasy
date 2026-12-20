import { ArrowLeft } from "lucide-react";

import { AnalysisEditor } from "../../components/AnalysisEditor";
import { AnalyzedDesktopCards } from "./AnalyzedDesktopCards";
import type { AnalyzedViewSectionProps } from "./analyzedViewSectionProps";

export const AnalyzedViewDesktop = ({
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
  preloadMethodologyModal,
}: AnalyzedViewSectionProps) => (
  <div className="mx-auto hidden min-h-0 w-full max-w-342.25 flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:flex lg:p-6">
    <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:overflow-visible lg:pb-0">
      <div className="flex grid-cols-12 flex-col-reverse gap-3 overflow-hidden rounded-[12px] border border-border-ui sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:flex-col lg:gap-0">
        <div className="flex shrink-0 flex-col bg-surface-elevated lg:col-span-2 lg:h-full lg:min-h-0 lg:overflow-y-auto">
          <div className="flex h-full flex-col p-7 lg:border-r lg:border-border-ui">
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1
                  className="text-[24px] leading-[28px] text-ink lg:text-[32px] lg:leading-[36px]"
                  style={{ fontFamily: "Instrument Serif" }}
                >
                  Analysis
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    onBack();
                  }}
                  disabled={isGenerating}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[14px] font-medium text-brand transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowLeft className="size-4" />
                  Edit text
                </button>
              </div>
            </div>

            <AnalyzedDesktopCards
              metrics={metrics}
              educationLevel={educationLevel}
              detectedAcronyms={detectedAcronyms}
              onOpenMethodology={onOpenMethodology}
              preloadMethodologyModal={preloadMethodologyModal}
            />
          </div>
        </div>

        <div className="flex flex-col bg-brand-hero lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
          <div className="min-h-0 flex-1 p-7 lg:h-full lg:max-h-[calc(100vh-100px)]">
            <div className="relative h-full">
              <AnalysisEditor
                value={text}
                editable={editable}
                onChange={onTextChange}
                longSentences={detectedLongSentences}
                acronyms={detectedAcronyms}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:flex lg:px-8 lg:pb-8">
                <div className="pointer-events-auto w-full">
                  <button
                    type="button"
                    onClick={onGenerate}
                    disabled={generateDisabled}
                    className="w-full cursor-pointer rounded-md bg-brand px-4 py-2 text-[14px] font-medium text-white shadow-brand-button transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 hover:disabled:bg-brand"
                  >
                    {isGenerating ? "Generating..." : "Generate improved version"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
