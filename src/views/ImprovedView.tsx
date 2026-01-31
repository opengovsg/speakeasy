import { useState } from "react";
import { toast } from "sonner";
import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../components/ImprovedVersionViewer";
import { getEducationLevel } from "../utils/textAnalysis";
import { useAppStore } from "../stores/appStore";

export const ImprovedView = () => {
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
    updateImprovedContent,
    getDetectedJargon,
  } = useAppStore();

  const detectedJargon = getDetectedJargon();

  // Local UI state
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [copiedImproved, setCopiedImproved] = useState(false);

  // Copy handler - local to this view
  const handleCopyImproved = async () => {
    try {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = improvedVersion;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";

      if (navigator.clipboard && window.ClipboardItem) {
        try {
          const htmlBlob = new Blob([improvedVersion], { type: "text/html" });
          const textBlob = new Blob([plainText], { type: "text/plain" });
          const clipboardItem = new ClipboardItem({
            "text/html": htmlBlob,
            "text/plain": textBlob,
          });

          await navigator.clipboard.write([clipboardItem]);
          setCopiedImproved(true);
          setTimeout(() => setCopiedImproved(false), 2000);
          return;
        } catch {
          console.log("Clipboard API with HTML failed, trying fallback");
        }
      }

      const listener = (e: ClipboardEvent) => {
        if (e.clipboardData) {
          e.clipboardData.setData("text/html", improvedVersion);
          e.clipboardData.setData("text/plain", plainText);
          e.preventDefault();
        }
      };

      document.addEventListener("copy", listener);
      const successful = document.execCommand("copy");
      document.removeEventListener("copy", listener);

      if (successful) {
        setCopiedImproved(true);
        setTimeout(() => setCopiedImproved(false), 2000);
      } else {
        console.error("Fallback copy method failed");
        toast.error("Failed to copy to clipboard. Please try selecting and copying manually.");
      }
    } catch (error) {
      console.error("Failed to copy:", error);
      toast.error("Failed to copy to clipboard. Please try selecting and copying manually.");
    }
  };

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
            onContentChange={updateImprovedContent}
            onCopy={handleCopyImproved}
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
