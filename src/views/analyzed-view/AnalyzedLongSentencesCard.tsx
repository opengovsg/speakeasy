import { plural } from "../../utils/plural";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";

export const AnalyzedLongSentencesCard = ({ metrics }: { metrics: ReadabilityMetrics }) => (
  <div className="hidden shrink-0 rounded-md border border-border-ui bg-white p-5 lg:block">
    <div className="mb-2 flex flex-col gap-0.5 sm:mb-3 sm:gap-1">
      <h3 className="mb-0 text-[17px] font-semibold text-ink-body-soft sm:text-[20px]">
        Long sentences
      </h3>
      <p className="text-[12px] text-ink-secondary sm:text-[12px] lg:text-[14px]">
        Sentences with 20+ words are harder to read. Try breaking them into shorter ones.
      </p>
    </div>
    <div className="flex items-start gap-4">
      <div className="flex-1">
        <p className="mb-1 text-[16px] font-semibold text-ink-stat sm:text-[18px]">
          {metrics.longSentences}
        </p>
        <div className="flex items-center gap-1 text-[12px] font-medium text-ink-secondary">
          <span>
            out of {metrics.sentenceCount} sentence
            {plural(metrics.sentenceCount)}
          </span>
        </div>
      </div>
    </div>
  </div>
);
