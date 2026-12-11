import { ArrowLeft, ChevronRight, CircleHelp } from "lucide-react";

import { AnalysisEditor } from "../../components/AnalysisTextViewer";
import { Footer } from "../../components/Footer";
import { cn } from "../../lib/cn";
import { plural } from "../../utils/plural";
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
      {/* Hero */}
      <div className="shrink-0 bg-surface-elevated p-6">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1
              className="text-[24px] text-ink sm:text-[40px] sm:leading-[40px]"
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

          {/* Analysis cards (mobile) */}
          <div className="flex shrink-0 flex-col overflow-hidden rounded-md border border-border-ui bg-white">
            <div className="p-3 sm:p-4">
              <div className="mb-2 sm:mb-4">
                <div className="mb-0.5 flex items-center gap-1.5 sm:mb-1">
                  <h3 className="text-[15px] font-semibold text-ink-body-soft sm:text-[16px]">
                    Reading level
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenMethodology}
                    onMouseEnter={preloadMethodologyModal}
                    onFocus={preloadMethodologyModal}
                    onTouchStart={preloadMethodologyModal}
                    className="shrink-0 cursor-pointer touch-manipulation text-brand hover:text-brand-hover"
                    aria-label="How we calculate reading level"
                  >
                    <CircleHelp className="size-3.5 sm:size-4" />
                  </button>
                </div>
                <p className="text-[12px] text-ink-secondary">Target: Secondary 1-2.</p>
              </div>

              {metrics ? (
                <div className="grid grid-cols-2 gap-3 pt-2 sm:gap-4">
                  <div>
                    <p className="mb-1 text-[15px] leading-none font-bold text-ink-stat sm:text-[20px]">
                      {educationLevel?.level ?? "—"}
                    </p>
                    <div className="text-[12px] font-medium text-ink-secondary sm:text-[14px]">
                      Education level
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[15px] leading-none font-bold text-ink-stat sm:text-[20px]">
                      {Math.round(metrics.readingEase)}/100
                    </p>
                    <div className="text-[12px] font-medium text-ink-secondary sm:text-[14px]">
                      Reading ease score
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[15px] leading-none font-bold text-ink-stat sm:text-[20px]">
                      {metrics.avgWordsPerSentence.toFixed(1)}
                    </p>
                    <div className="text-[12px] font-medium text-ink-secondary sm:text-[14px]">
                      Avg. words per sentence
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center">
                  <p className="text-[12px] text-ink-placeholder sm:text-[14px]">
                    Paste in text to see analysis
                  </p>
                </div>
              )}
            </div>

            {metrics ? (
              <div className="shrink-0 border-t border-border-ui">
                <button
                  type="button"
                  onClick={onOpenResults}
                  onMouseEnter={preloadAnimatedModal}
                  onFocus={preloadAnimatedModal}
                  onTouchStart={preloadAnimatedModal}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-black/3 active:bg-black/5 sm:p-4"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium text-ink-body-soft sm:text-[15px]">
                      Analysis details
                    </span>
                    <span className="mt-0.5 block text-[12px] text-ink-secondary sm:text-[13px]">
                      {metrics.longSentences} long sentence{plural(metrics.longSentences)} ·{" "}
                      {detectedAcronyms.length} acronym{plural(detectedAcronyms.length)}
                    </span>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-ink-icon" aria-hidden />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Rich text editor */}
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

      {/* Footer (sticky bottom within the view) */}
      <div className="flex shrink-0 items-start justify-center gap-5 self-stretch rounded-none border-t border-border-subtle bg-surface-app px-6 py-3">
        <Footer />
      </div>
    </div>
  </div>
);
