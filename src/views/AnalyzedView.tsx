import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { AnalysisTextViewer } from "../components/AnalysisTextViewer";
import { MethodologyModal } from "../components/MethodologyModal";
import { getEducationLevel, getTargetLevelName } from "../utils/textAnalysis";
import { useAppStore } from "../stores/appStore";

export const AnalyzedView = () => {
  const {
    text,
    metrics,
    detectedAcronyms,
    detectedLongSentences,
    getTargetGradeLevel,
    getDetectedJargon,
  } = useAppStore();

  // Local UI state for modal
  const [isMethodologyModalOpen, setIsMethodologyModalOpen] = useState(false);

  const targetGradeLevel = getTargetGradeLevel();
  const detectedJargon = getDetectedJargon();
  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;

  return (
    <>
      {/* Left side: Analysis Text Viewer */}
      <div className="col-span-7 flex flex-col h-full min-h-0">
        <AnalysisTextViewer
          content={text}
          jargonWords={detectedJargon}
          longSentences={detectedLongSentences}
          acronyms={detectedAcronyms}
        />
      </div>

      {/* Right side: Analysis Cards */}
      <div className="col-span-5 flex flex-col gap-5 overflow-y-auto h-full min-h-0">
        {/* Reading Level Card */}
        <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-[20px] font-semibold text-[#333]">Reading level</h3>
              <button
                onClick={() => setIsMethodologyModalOpen(true)}
                className="text-[#2c492e] hover:text-[#1f3321] cursor-pointer"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[14px] text-[#606060]">
              Recommended target is Secondary 1-2. You're aiming for{" "}
              {getTargetLevelName(targetGradeLevel)}.
            </p>
          </div>

          {!metrics ? (
            <div className="text-center py-8">
              <p className="text-[14px] text-[#94a3b8]">Paste in text to see analysis</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div>
                <p className="text-[24px] font-bold text-[#4f4d4d] leading-none mb-1">
                  {educationLevel!.level}
                </p>
                <div className="flex items-center gap-1 text-[14px] font-medium text-[#606060]">
                  <span>Education level</span>
                </div>
              </div>

              <div>
                <p className="text-[24px] font-bold text-[#4f4d4d] leading-none mb-1">
                  {Math.round(metrics.readingEase)}/100
                </p>
                <div className="flex items-center gap-1 text-[14px] font-medium text-[#606060]">
                  <span>Reading ease score</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Long Sentences Card */}
        {metrics && (
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
            <div className="flex flex-col gap-1 mb-3">
              <h3 className="text-[20px] font-semibold text-[#333] mb-0">Long sentences</h3>
              <p className="text-[14px] text-[#606060]">
                Sentences with 20+ words are harder to read. Try breaking them into shorter ones.
              </p>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <p className="text-[18px] font-semibold text-[#4f4d4d] mb-1">
                  {metrics.longSentences}
                </p>
                <div className="flex items-center gap-1 text-[10px] font-medium text-[#606060]">
                  <span>
                    out of {metrics.sentenceCount} sentence
                    {metrics.sentenceCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Jargons Card */}
        {metrics && (
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
            <div className="flex flex-col gap-1 mb-5">
              <h3 className="text-[20px] font-semibold text-[#333] mb-0">Complex words</h3>
              <p className="text-[14px] text-[#606060]">
                Technical, complex words are difficult to understand. Consider replacing them or
                explaining what they mean.
              </p>
            </div>
            {detectedJargon.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {detectedJargon.map((word, index) => (
                  <div
                    key={index}
                    className="bg-[#ddebde] px-2 py-1 rounded text-[14px] text-[#2c492e]"
                  >
                    {word}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-[14px] text-[#94a3b8]">No complex words detected</p>
              </div>
            )}
          </div>
        )}

        {/* Acronyms Card */}
        {metrics && (
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
            <div className="flex flex-col gap-1 mb-5">
              <h3 className="text-[20px] font-semibold text-[#333] mb-0">Acronyms</h3>
              <p className="text-[14px] text-[#606060]">
                Acronyms should be explained the first time they appear to ensure clarity for all
                readers.
              </p>
            </div>
            {detectedAcronyms.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {detectedAcronyms.map((acronym, index) => (
                  <div
                    key={index}
                    className="bg-[#ddebde] px-2 py-1 rounded text-[14px] text-[#2c492e]"
                  >
                    {acronym}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-[14px] text-[#94a3b8]">No acronyms detected</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Methodology Modal - local to this view */}
      <MethodologyModal
        isOpen={isMethodologyModalOpen}
        onClose={() => setIsMethodologyModalOpen(false)}
      />
    </>
  );
};
