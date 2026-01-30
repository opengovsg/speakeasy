import { useState } from "react";
import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { getEducationLevel } from "../utils/textAnalysis";
import { useAppStore } from "../stores/appStore";

interface ImprovedViewProps {
  // These callbacks are passed because they involve side effects (clipboard, metrics recalculation)
  onImprovedContentChange: (content: string) => void;
  onCopyImproved: () => void;
}

export const ImprovedView = ({ onImprovedContentChange, onCopyImproved }: ImprovedViewProps) => {
  const {
    originalText,
    improvedVersion,
    metrics,
    improvedMetrics,
    detectedAcronyms,
    detectedLongSentences,
    changesMade,
    criticalChanges,
    replacements,
    copiedImproved,
    getDetectedJargon,
  } = useAppStore();

  const detectedJargon = getDetectedJargon();
  const [showAllChanges, setShowAllChanges] = useState(false);

  return (
    <>
      {/* Left side: Original text (4 columns) */}
      <div className="col-span-4 flex flex-col h-full min-h-0">
        <h2 className="text-[20px] font-semibold text-[#333] mb-4 flex-shrink-0">Original</h2>
        <div className="flex-1 min-h-0">
          <AnalysisTextViewer
            content={originalText}
            jargonWords={detectedJargon}
            longSentences={detectedLongSentences}
            acronyms={detectedAcronyms}
          />
        </div>
      </div>

      {/* Middle: Improved Version (4 columns) */}
      <div className="col-span-4 flex flex-col h-full min-h-0">
        <div className="mb-4">
          <h2 className="text-[20px] font-semibold text-[#333]">Improved version</h2>
        </div>
        <div className="flex-1 min-h-0">
          <ImprovedVersionViewer
            content={improvedVersion}
            originalContent={originalText}
            replacements={replacements}
            onContentChange={onImprovedContentChange}
            onCopy={onCopyImproved}
            copied={copiedImproved}
          />
        </div>
      </div>

      {/* Right side: Reading Level + Changes Made (4 columns) */}
      <div className="col-span-4 flex flex-col gap-5 overflow-y-auto h-full min-h-0">
        {/* Reading Level Comparison */}
        <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
          <h3 className="text-[20px] font-semibold text-[#333] mb-3">Reading level</h3>
          <div className="space-y-3">
            {/* Before */}
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-[#606060]">Before:</span>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-medium text-[#606060]">
                  {metrics
                    ? `${getEducationLevel(metrics.gradeLevel).level} (Score: ${metrics.gradeLevel})`
                    : "N/A"}
                </span>
              </div>
            </div>
            {/* After */}
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-[#606060]">After:</span>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-[#2c492e]">
                  {improvedMetrics
                    ? `${getEducationLevel(improvedMetrics.gradeLevel).level} (Score: ${improvedMetrics.gradeLevel})`
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Changes Made */}
        <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-1 min-h-0 flex flex-col overflow-hidden">
          <h3 className="text-[20px] font-semibold text-[#333] mb-4">Changes made</h3>
          <div className="overflow-y-auto flex-1 min-h-0">
            {criticalChanges.length === 0 && changesMade.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
              </div>
            ) : (
              <>
                {metrics && (
                  <p className="text-[14px] text-[#606060] mb-4">
                    Your original text was at a {getEducationLevel(metrics.gradeLevel).level} level.
                  </p>
                )}
                <ul className="space-y-3">
                  {/* Critical changes - highlighted */}
                  {criticalChanges.map((change, index) => (
                    <li key={`critical-${index}`} className="flex items-start">
                      <span className="mr-2 text-[#2c492e] font-bold">•</span>
                      <span className="text-[14px] text-[#2c492e] font-medium">{change}</span>
                    </li>
                  ))}

                  {/* Regular changes - filter out critical changes to avoid duplicates */}
                  {(() => {
                    const regularChanges = changesMade.filter(
                      (change) => !criticalChanges.includes(change),
                    );
                    const totalRegularChanges = regularChanges.length;

                    if (totalRegularChanges <= 5) {
                      return regularChanges.map((change, index) => (
                        <li key={`change-${index}`} className="flex items-start">
                          <span className="mr-2 text-[#606060]">•</span>
                          <span className="text-[14px] text-[#606060]">{change}</span>
                        </li>
                      ));
                    }

                    if (!showAllChanges) {
                      return (
                        <>
                          {regularChanges.slice(0, 3).map((change, index) => (
                            <li key={`change-${index}`} className="flex items-start">
                              <span className="mr-2 text-[#606060]">•</span>
                              <span className="text-[14px] text-[#606060]">{change}</span>
                            </li>
                          ))}
                          <li>
                            <button
                              onClick={() => setShowAllChanges(true)}
                              className="text-[14px] text-[#2c492e] hover:underline font-medium"
                            >
                              See more ({totalRegularChanges - 3} more changes)
                            </button>
                          </li>
                        </>
                      );
                    }

                    return regularChanges.map((change, index) => (
                      <li key={`change-${index}`} className="flex items-start">
                        <span className="mr-2 text-[#606060]">•</span>
                        <span className="text-[14px] text-[#606060]">{change}</span>
                      </li>
                    ));
                  })()}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
