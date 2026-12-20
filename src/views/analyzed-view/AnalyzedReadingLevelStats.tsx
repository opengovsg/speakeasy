import type { ReadabilityMetrics } from "../../utils/textAnalysis";

interface AnalyzedReadingLevelStatsProps {
  metrics: ReadabilityMetrics | null;
  educationLevel: { level: string } | null;
}

export const AnalyzedReadingLevelStats = ({
  metrics,
  educationLevel,
}: AnalyzedReadingLevelStatsProps) => {
  if (!metrics) {
    return (
      <div className="py-6 text-center lg:py-8">
        <p className="text-[12px] text-ink-placeholder sm:text-[14px]">
          Paste in text to see analysis
        </p>
      </div>
    );
  }

  return (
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
    </div>
  );
};
