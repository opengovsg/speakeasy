import { useEffect } from "react";
import { Info, Plus, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { isAcronym } from "./utils/acronyms";
import { allWhitelistedWords } from "./utils/allWhitelistedWords";
import {
  extractPlainTextFromHTML,
  getSentences,
  getWords,
  calculateReadability,
  getEducationLevel,
} from "./utils/textAnalysis";

import { MethodologyModal } from "./components/MethodologyModal";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { useGenerateImproved } from "./hooks/useGenerateImproved";

import { DefaultView } from "./views/DefaultView";
import { AnalyzedView } from "./views/AnalyzedView";
import { ImprovedView } from "./views/ImprovedView";

import { useAppStore } from "./stores/appStore";

const DEMO_TEXT = `<h1>Loss of Singapore passport</h1>
<p>Information on what to do if you have lost your passport while travelling in Japan, and applying for a Document of Identity for urgent return to Singapore.</p>

<p>Singaporean travellers who have lost their passport should visit <a href="https://www.ica.gov.sg" target="_blank" rel="noopener noreferrer">ICA's website</a> to (i) report the loss of their Singapore passport; and (ii) apply for a temporary travel document known as a Document of Identity (DOI) to facilitate their return home.</p>

<p>When reporting the loss of the passport, <strong>please indicate "Japan" as the location of loss</strong> and proceed to make online payment of SGD15 (or JPY1,900) for the DOI. Once the application for the DOI is approved, ICA will send the DOI via PDF format to the Singaporean's designated email.</p>

<p>The DOI must be <strong>printed in colour and presented as a physical copy</strong> to the Japanese immigration authorities for exit from the country.</p>

<p>Please note that the DOI is for one-way travel to Singapore only, and needs to be surrendered to the Immigration Officer upon return. A new passport needs to be applied at ICA for replacement. <strong>The passport which was reported lost would be cancelled with immediate effect</strong> and cannot be used for travel even if it is recovered subsequently. Should you recover your lost passport, you must surrender it to ICA or the Embassy personally within 14 days.</p>

<p>If you are not able to access the MyICA e-Services portal with your SingPass or if you face issues with the application process, please contact the Embassy.</p>`;

const App = () => {
  // Get state and actions from store
  const {
    text,
    setOriginalText,
    metrics,
    setMetrics,
    improvedVersion,
    setImprovedVersion,
    setImprovedMetrics,
    setChangesMade,
    setCriticalChanges,
    setReplacements,
    targetGradeLevel,
    isMethodologyModalOpen,
    setIsMethodologyModalOpen,
    setCopiedImproved,
    isStartNewModalOpen,
    setIsStartNewModalOpen,
    detectedJargon,
    setDetectedJargon,
    detectedAcronyms,
    setDetectedAcronyms,
    setDetectedLongSentences,
    hasAnalysed,
    setHasAnalysed,
    setShowImprovedEditor,
    resetAnalysis,
    resetAll,
    getAppState,
    getHasTextContent,
  } = useAppStore();

  // TanStack Query mutation for generating improved text
  const generateMutation = useGenerateImproved();
  const isGenerating = generateMutation.isPending;

  // Derived state
  const appState = getAppState();
  const hasTextContent = getHasTextContent();

  // Reset analysis when text changes
  useEffect(() => {
    if (text.trim() === "") {
      resetAnalysis();
    } else if (hasAnalysed) {
      setHasAnalysed(false);
    }
  }, [text]);

  // Function to perform analysis
  const analyseText = () => {
    if (!hasTextContent) return;

    const plainText = extractPlainTextFromHTML(text, document);
    const results = calculateReadability(text, document);
    setMetrics(results);

    // Detect jargon using whitelist-based system
    setDetectedJargon(results.jargonWords);

    // Get sentences and words for analysis
    const sentences = getSentences(plainText);
    const words = getWords(plainText);

    // Detect acronyms
    const acronyms = new Set<string>();
    words.forEach((word) => {
      const cleanWord = word.replace(/[^a-zA-Z&]/g, "");
      if (isAcronym(cleanWord, allWhitelistedWords)) {
        acronyms.add(cleanWord);
      }
    });
    setDetectedAcronyms(Array.from(acronyms).sort());

    // Get long sentences (20+ words)
    const longSents = sentences.filter((s) => getWords(s).length >= 20);
    setDetectedLongSentences(longSents);

    setHasAnalysed(true);
  };

  // Helper to convert plain text to HTML
  const convertTextToHTML = (textContent: string): string => {
    const paragraphs = textContent.split(/\n\n+/);

    return paragraphs
      .map((para) => {
        const trimmed = para.trim();
        if (!trimmed) return "";

        if (trimmed.match(/^[*\-+]\s/)) {
          const items = trimmed.split(/\n/).filter((line) => line.trim());
          const listItems = items
            .map((item) => {
              const content = item.replace(/^[*\-+]\s+/, "");
              return `<li>${content}</li>`;
            })
            .join("");
          return `<ul>${listItems}</ul>`;
        } else if (trimmed.match(/^\d+\.\s/)) {
          const items = trimmed.split(/\n/).filter((line) => line.trim());
          const listItems = items
            .map((item) => {
              const content = item.replace(/^\d+\.\s+/, "");
              return `<li>${content}</li>`;
            })
            .join("");
          return `<ol>${listItems}</ol>`;
        } else if (trimmed.startsWith("#")) {
          const match = trimmed.match(/^(#{1,3})\s+(.+)$/);
          if (match) {
            const level = match[1].length;
            const content = match[2];
            return `<h${level}>${content}</h${level}>`;
          }
        }

        return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  };

  // Function to generate improved version using backend API
  const generateImprovedVersion = () => {
    if (!text || !metrics) return;

    setOriginalText(text);

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = text;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";

    generateMutation.mutate(
      {
        text: plainText,
        htmlText: text,
        metrics: {
          readingEaseScore: metrics.readingEase,
          avgWordsPerSentence: metrics.avgWordsPerSentence,
          avgSyllablesPerWord: metrics.avgSyllablesPerWord,
          jargonCount: detectedJargon.length,
          jargonPercentage: (detectedJargon.length / (metrics.wordCount || 1)) * 100,
          jargonWords: detectedJargon,
          acronyms: detectedAcronyms.map((acronym) => ({ acronym })),
        },
        readingLevel: getEducationLevel(metrics.gradeLevel).level,
        educationLevel: `${getEducationLevel(metrics.gradeLevel).level} (ages ${getEducationLevel(metrics.gradeLevel).ageRange})`,
        targetGradeLevel,
      },
      {
        onSuccess: (data) => {
          if (!data.improvedText) return;

          let improvedHTML = data.improvedText;
          if (!improvedHTML.includes("<p>") && !improvedHTML.includes("<h")) {
            improvedHTML = convertTextToHTML(data.improvedText);
          }

          setImprovedVersion(improvedHTML);
          setShowImprovedEditor(true);

          const newMetrics = calculateReadability(improvedHTML, document);
          setImprovedMetrics(newMetrics);

          setChangesMade(data.changesMade ?? []);
          setCriticalChanges(data.criticalChanges ?? []);
          setReplacements(data.replacements ?? []);
        },
      },
    );
  };

  const copyImprovedVersion = async () => {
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

  const handleImprovedContentChange = (newContent: string) => {
    setImprovedVersion(newContent);
    const newMetrics = calculateReadability(newContent, document);
    setImprovedMetrics(newMetrics);
  };

  // Render header action buttons based on app state
  const renderHeaderActions = () => {
    switch (appState) {
      case "improved":
        return (
          <button
            onClick={() => setIsStartNewModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Start new</span>
          </button>
        );
      case "analyzed":
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHasAnalysed(false)}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 text-[14px] font-medium text-[#2c492e] hover:bg-black/5 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              Edit text
            </button>
            <button
              onClick={generateImprovedVersion}
              disabled={isGenerating}
              className="px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#2c492e]"
            >
              {isGenerating ? "Generating..." : "Generate improved version"}
            </button>
          </div>
        );
      case "default":
        return (
          <button
            onClick={analyseText}
            disabled={!hasTextContent}
            className="px-4 py-2 text-[14px] font-medium text-white rounded-md transition-colors"
            style={{
              backgroundColor: "#2c492e",
              opacity: hasTextContent ? 1 : 0.5,
              cursor: hasTextContent ? "pointer" : "not-allowed",
            }}
          >
            Start analysis
          </button>
        );
    }
  };

  // Render the current view based on app state
  const renderCurrentView = () => {
    switch (appState) {
      case "improved":
        return (
          <ImprovedView
            onImprovedContentChange={handleImprovedContentChange}
            onCopyImproved={copyImprovedVersion}
          />
        );
      case "analyzed":
        return <AnalyzedView />;
      case "default":
        return <DefaultView demoText={DEMO_TEXT} />;
    }
  };

  // Get header title based on app state
  const getHeaderTitle = () => {
    switch (appState) {
      case "improved":
        return "Analysis";
      case "analyzed":
        return "Analysis";
      case "default":
        return "SpeakEasy";
    }
  };

  return (
    <div
      className="min-h-screen bg-[#f4f5f4] flex flex-col"
      style={{ fontFamily: "DM Sans, sans-serif" }}
    >
      {/* Sticky Banner */}
      <div className="sticky top-0 z-50 bg-[#2c492e] text-white py-3 px-6">
        <div className="max-w-[1400px] mx-auto flex items-center justify-center gap-2">
          <Info className="w-4 h-4 flex-shrink-0" />
          <p className="text-[14px]">
            This is an experimental prototype for OGP's 2026{" "}
            <a
              href="https://www.hack.gov.sg"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:no-underline font-medium"
            >
              Hack for Public Good
            </a>
            .
          </p>
        </div>
      </div>

      {/* Grid container */}
      <div
        className={`flex-1 w-full mx-auto flex flex-col ${appState === "improved" ? "max-w-[1440px]" : "max-w-[1280px]"}`}
        style={{ padding: "24px" }}
      >
        {/* Header row with title and action button */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-[28px] font-semibold text-[#333]">{getHeaderTitle()}</h1>
            {appState === "default" && (
              <p className="text-[13px] text-[#606060] mt-1">
                Please do not input any sensitive or confidential information.
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">{renderHeaderActions()}</div>
        </div>

        {/* Content grid */}
        <div className="grid grid-cols-12 gap-5 flex-1" style={{ height: "calc(100vh - 222px)" }}>
          {renderCurrentView()}
        </div>
      </div>

      {/* Methodology Modal */}
      <MethodologyModal
        isOpen={isMethodologyModalOpen}
        onClose={() => setIsMethodologyModalOpen(false)}
      />

      {/* Loading Overlay */}
      <LoadingOverlay isVisible={isGenerating} message="Generating improved version..." />

      {/* Start New Confirmation Modal */}
      {isStartNewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{
            backdropFilter: "blur(4px)",
            backgroundColor: "rgba(242, 244, 241, 0.4)",
          }}
          onClick={() => setIsStartNewModalOpen(false)}
        >
          <div
            className="bg-white rounded-lg p-6 max-w-[420px] w-full mx-4 border border-[#cbd5e1]"
            style={{ boxShadow: "0px 0px 4px 2px rgba(0, 0, 0, 0.1)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              className="text-[20px] font-semibold text-[#2c492e] mb-3"
              style={{ fontFamily: "DM Sans" }}
            >
              Your work will not be saved.
            </h2>
            <p className="text-[14px] text-[#606060] mb-6" style={{ fontFamily: "DM Sans" }}>
              Make sure you've saved a copy of the text somewhere.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setIsStartNewModalOpen(false)}
                className="px-4 py-2 text-[14px] font-medium text-[#2c492e] hover:bg-[#f4f5f4] rounded transition-colors"
                style={{ fontFamily: "Inter" }}
              >
                Cancel
              </button>
              <button
                onClick={resetAll}
                className="px-4 py-2 bg-[#2c492e] text-white rounded text-[14px] font-medium hover:bg-[#1f3321] transition-colors"
                style={{ fontFamily: "Inter" }}
              >
                Start new
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-2 mb-4 max-w-[1400px] mx-auto flex items-center justify-center gap-6">
        <a
          href="https://margin-quirky-30157027.figma.site/privacy-policy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[14px] text-[#606060] hover:text-[#2c492e] transition-colors"
        >
          Privacy Statement
        </a>
        <a
          href="https://margin-quirky-30157027.figma.site/terms-of-use"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[14px] text-[#606060] hover:text-[#2c492e] transition-colors"
        >
          Terms of Use
        </a>
        <a
          href="https://go.gov.sg/speakeasy-interest-form"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[14px] text-[#606060] hover:text-[#2c492e] transition-colors"
        >
          Contact us
        </a>
      </footer>
    </div>
  );
};

export default App;
