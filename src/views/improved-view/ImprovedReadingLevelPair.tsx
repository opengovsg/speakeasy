import { getEducationLevel } from "../../utils/textAnalysis";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";

interface ImprovedReadingLevelPairProps {
  metrics: ReadabilityMetrics | null;
  improvedMetrics: ReadabilityMetrics | null;
}

export const ImprovedReadingLevelPair = ({
  metrics,
  improvedMetrics,
}: ImprovedReadingLevelPairProps) => (
  <div className="flex gap-3 sm:gap-4">
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-surface-soft p-2.5 sm:p-3">
      <span className="text-[12px] tracking-wide text-ink-secondary uppercase sm:text-[14px]">
        Before
      </span>
      <span className="flex flex-col gap-0.5 text-[14px] font-medium wrap-break-word text-ink-secondary">
        {metrics ? (
          <>
            <span>{getEducationLevel(metrics.gradeLevel).level}</span>
            <span className="text-[12px] text-ink-secondary sm:text-[13px]">
              Reading ease: {Math.round(metrics.readingEase)}/100
            </span>
          </>
        ) : (
          "N/A"
        )}
      </span>
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-brand-subtle p-2.5 sm:p-3">
      <span className="text-[12px] tracking-wide text-ink-secondary uppercase sm:text-[14px]">
        After
      </span>
      <span className="flex flex-col gap-0.5 text-[14px] font-semibold wrap-break-word text-brand">
        {improvedMetrics ? (
          <>
            <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
            <span className="text-[12px] text-brand sm:text-[13px]">
              Reading ease: {Math.round(improvedMetrics.readingEase)}/100
            </span>
          </>
        ) : (
          "N/A"
        )}
      </span>
    </div>
  </div>
);

export const ImprovedReadingLevelPairCompact = ({
  metrics,
  improvedMetrics,
}: ImprovedReadingLevelPairProps) => (
  <div className="flex gap-2">
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-surface-soft p-2">
      <span className="text-[12px] tracking-wide text-ink-secondary uppercase">Before</span>
      <span className="flex flex-col gap-0.5 text-[13px] leading-tight font-medium wrap-break-word text-ink-secondary">
        {metrics ? (
          <>
            <span>{getEducationLevel(metrics.gradeLevel).level}</span>
            <span className="text-[12px] text-ink-secondary">
              Reading ease: {Math.round(metrics.readingEase)}/100
            </span>
          </>
        ) : (
          "N/A"
        )}
      </span>
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-brand-subtle p-2">
      <span className="text-[12px] tracking-wide text-ink-secondary uppercase">After</span>
      <span className="flex flex-col gap-0.5 text-[13px] leading-tight font-semibold wrap-break-word text-brand">
        {improvedMetrics ? (
          <>
            <span>{getEducationLevel(improvedMetrics.gradeLevel).level}</span>
            <span className="text-[12px] text-brand">
              Reading ease: {Math.round(improvedMetrics.readingEase)}/100
            </span>
          </>
        ) : (
          "N/A"
        )}
      </span>
    </div>
  </div>
);
