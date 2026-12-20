import { plural } from "../../utils/plural";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";

interface AnalysisDetailsSectionsProps {
  metrics: ReadabilityMetrics | null;
  detectedAcronyms: string[];
}

export const AnalysisDetailsSections = ({
  metrics,
  detectedAcronyms,
}: AnalysisDetailsSectionsProps) => (
  <>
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
        Acronyms should be explained the first time they appear to ensure clarity for all readers.
      </p>
      {detectedAcronyms.length === 0 ? (
        <p className="text-[13px] text-ink-placeholder sm:text-[14px]">No acronyms detected</p>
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
  </>
);
