import { AnalysisTextViewer } from "../../components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "../../components/ImprovedVersionViewer";
import type { Replacement } from "../../lib/types";

interface ImprovedMobilePanelsProps {
  textTab: "original" | "improved";
  originalText: string;
  improvedVersion: string;
  detectedLongSentences: string[];
  detectedAcronyms: string[];
  replacements: Replacement[];
  updateImprovedContent: (content: string) => void;
}

export const ImprovedMobilePanels = ({
  textTab,
  originalText,
  improvedVersion,
  detectedLongSentences,
  detectedAcronyms,
  replacements,
  updateImprovedContent,
}: ImprovedMobilePanelsProps) => (
  <div className="min-h-0 flex-1">
    <div
      id="original-panel"
      role="tabpanel"
      aria-labelledby="original-tab"
      hidden={textTab !== "original"}
      className="h-full min-h-0 overflow-hidden"
    >
      {textTab === "original" ? (
        <AnalysisTextViewer
          content={originalText}
          longSentences={detectedLongSentences}
          acronyms={detectedAcronyms}
        />
      ) : null}
    </div>

    <div
      id="improved-panel"
      role="tabpanel"
      aria-labelledby="improved-tab"
      hidden={textTab !== "improved"}
      className="h-full min-h-0 overflow-hidden"
    >
      {textTab === "improved" ? (
        <ImprovedVersionViewer
          content={improvedVersion}
          originalContent={originalText}
          replacements={replacements}
          onContentChange={updateImprovedContent}
          showToolbar={false}
        />
      ) : null}
    </div>
  </div>
);
