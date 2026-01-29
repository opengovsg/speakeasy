import { isAcronym } from "./utils/acronyms";
import { allWhitelistedWords } from "./utils/allWhitelistedWords";
import {
  extractPlainTextFromHTML,
  getSentences,
  getWords,
  calculateReadability,
  getEducationLevel,
  getTargetLevelName,
  type ReadabilityMetrics,
} from "./utils/textAnalysis";
import { useState, useEffect, useMemo } from "react";
import { HelpCircle, Info, Plus, ArrowLeft } from "lucide-react";
import { RichTextEditor } from "./components/RichTextEditor";
import { AnalysisTextViewer } from "./components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "./components/ImprovedVersionViewer";
import { MethodologyModal } from "./components/MethodologyModal";
import { LoadingOverlay } from "./components/LoadingOverlay";

interface SentenceChange {
  originalSentence: string;
  improvedSentence: string;
  changeType: string;
  isChanged: boolean;
}

const App = () => {
  const [text, setText] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [metrics, setMetrics] = useState<ReadabilityMetrics | null>(null);

  const [showImprovedEditor, setShowImprovedEditor] = useState(false);
  const [improvedVersion, setImprovedVersion] = useState("");
  const [improvedMetrics, setImprovedMetrics] = useState<ReadabilityMetrics | null>(null);
  const [, setSentenceChanges] = useState<SentenceChange[]>([]);
  const [changesMade, setChangesMade] = useState<string[]>([]);
  const [criticalChanges, setCriticalChanges] = useState<string[]>([]);
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [debugPrompt, setDebugPrompt] = useState<string>("");
  const [debugRawResponse, setDebugRawResponse] = useState<string>("");
  const [, setAchievedGradeLevel] = useState<number | null>(null);
  const [, setAchievedReadingLevel] = useState<string>("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [targetGradeLevel, setTargetGradeLevel] = useState<number>(8); // Default to Secondary 1-2 (general public)
  const [targetLevel, setTargetLevel] = useState<"professionals" | "general" | "widest">("general");
  const [isMethodologyModalOpen, setIsMethodologyModalOpen] = useState(false);
  const [copiedImproved, setCopiedImproved] = useState(false);
  const [isStartNewModalOpen, setIsStartNewModalOpen] = useState(false);
  const [detectedJargon, setDetectedJargon] = useState<string[]>([]);
  const [detectedAcronyms, setDetectedAcronyms] = useState<string[]>([]);
  const [detectedLongSentences, setDetectedLongSentences] = useState<string[]>([]);

  // Replacements from AI (jargon and acronym replacements)
  const [replacements, setReplacements] = useState<
    Array<{
      type: "jargon" | "acronym";
      original: string;
      replacement: string;
      reason?: string;
    }>
  >([]);

  // Track whether user has clicked "Analyse text"
  const [hasAnalysed, setHasAnalysed] = useState(false);

  // Debug state - computed once, not on every render
  const [debugSentences, setDebugSentences] = useState<string[]>([]);
  const [debugWords, setDebugWords] = useState<string[]>([]);
  const [showDebugPanel, setShowDebugPanel] = useState(false);

  // Debug state for improved version
  const [debugImprovedSentences, setDebugImprovedSentences] = useState<string[]>([]);
  const [debugImprovedWords, setDebugImprovedWords] = useState<string[]>([]);

  // Check if editor has actual text content (not just empty HTML tags)
  const hasTextContent = useMemo(() => {
    // Strip HTML tags
    let strippedText = text.replace(/<[^>]*>/g, "");
    // Decode common HTML entities
    strippedText = strippedText
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    return strippedText.trim().length > 0;
  }, [text]);

  // Reset analysis when text changes
  useEffect(() => {
    if (text.trim() === "") {
      setMetrics(null);
      setDetectedJargon([]);
      setDetectedAcronyms([]);
      setDetectedLongSentences([]);
      setDebugSentences([]);
      setDebugWords([]);
      setHasAnalysed(false);
    } else if (hasAnalysed) {
      // If user has already analysed, reset the flag so they need to re-analyse
      setHasAnalysed(false);
    }
  }, [text]);

  // Function to perform analysis
  const analyseText = () => {
    if (!hasTextContent) return;

    const plainText = extractPlainTextFromHTML(text, document);
    const results = calculateReadability(text, document);
    setMetrics(results);

    // Detect jargon using whitelist-based system (already in results.jargonWords)
    setDetectedJargon(results.jargonWords);

    // Compute debug info ONCE, not on every render
    const sentences = getSentences(plainText);
    const words = getWords(plainText);
    setDebugSentences(sentences);
    setDebugWords(words);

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

  // Function to generate improved version using backend API
  const generateImprovedVersion = async () => {
    if (!text || !metrics) return;

    setIsGenerating(true);
    setOriginalText(text);

    try {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = text;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";

      // Prepare metrics in the format the server expects
      const metricsPayload = {
        readingEaseScore: metrics.readingEase,
        avgWordsPerSentence: metrics.avgWordsPerSentence,
        avgSyllablesPerWord: metrics.avgSyllablesPerWord,
        jargonCount: detectedJargon.length,
        jargonPercentage: (detectedJargon.length / (metrics.wordCount || 1)) * 100,
        jargonWords: detectedJargon,
        acronyms: detectedAcronyms.map((acronym) => ({ acronym })),
      };

      const response = await fetch("/api/generate-improved", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: plainText,
          htmlText: text,
          metrics: metricsPayload,
          readingLevel: getEducationLevel(metrics.gradeLevel).level,
          educationLevel: `${getEducationLevel(metrics.gradeLevel).level} (ages ${getEducationLevel(metrics.gradeLevel).ageRange})`,
          targetGradeLevel,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Store the debug prompt if available
      if (data.debugPrompt) {
        setDebugPrompt(data.debugPrompt);
      }

      // Store the raw AI response if available
      if (data.debugRawResponse) {
        setDebugRawResponse(data.debugRawResponse);
      }

      if (data.improvedText) {
        // Use the HTML directly from the response if available, otherwise convert
        let improvedHTML = data.improvedText;

        // If the response doesn't look like HTML, convert it
        if (!improvedHTML.includes("<p>") && !improvedHTML.includes("<h")) {
          // Convert plain text to HTML
          const convertTextToHTML = (textContent: string): string => {
            const paragraphs = textContent.split(/\n\n+/);

            return paragraphs
              .map((para) => {
                const trimmed = para.trim();
                if (!trimmed) return "";

                // Check if it's a list item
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

          improvedHTML = convertTextToHTML(data.improvedText);
        }

        // Set all content at once
        setImprovedVersion(improvedHTML);
        setShowImprovedEditor(true);

        // Calculate metrics
        const newMetrics = calculateReadability(improvedHTML, document);
        setImprovedMetrics(newMetrics);

        // Extract debug data for improved version
        const debugImprovedPlainText = extractPlainTextFromHTML(improvedHTML, document);
        const debugImprovedSentencesArray = getSentences(debugImprovedPlainText);
        const debugImprovedWordsArray = getWords(debugImprovedPlainText);
        setDebugImprovedSentences(debugImprovedSentencesArray);
        setDebugImprovedWords(debugImprovedWordsArray);

        // Set achieved grade level and reading level
        setAchievedGradeLevel(newMetrics.gradeLevel);
        setAchievedReadingLevel(getEducationLevel(newMetrics.gradeLevel).level);

        // Store changes made
        if (data.changesMade && Array.isArray(data.changesMade)) {
          setChangesMade(data.changesMade);
        } else {
          setChangesMade([]);
        }

        // Store critical changes
        if (data.criticalChanges && Array.isArray(data.criticalChanges)) {
          setCriticalChanges(data.criticalChanges);
        } else {
          setCriticalChanges([]);
        }

        // Store replacements
        if (data.replacements && Array.isArray(data.replacements)) {
          setReplacements(data.replacements);
        } else {
          setReplacements([]);
        }

        // Extract plain text for sentence comparison
        const improvedTempDiv = document.createElement("div");
        improvedTempDiv.innerHTML = improvedHTML;
        const plainImprovedText = improvedTempDiv.textContent || improvedTempDiv.innerText || "";

        // Map sentence changes
        const originalSentences = plainText.split(/[.!?]+\s*/).filter((s) => s.trim());
        const improvedSentences = plainImprovedText.split(/[.!?]+\s*/).filter((s) => s.trim());

        const changes: SentenceChange[] = improvedSentences.map((sent, idx) => ({
          originalSentence: originalSentences[idx] || "",
          improvedSentence: sent,
          changeType: originalSentences[idx] !== sent ? "Simplified" : "Unchanged",
          isChanged: originalSentences[idx] !== sent,
        }));

        setSentenceChanges(changes);
      }
    } catch (error) {
      console.error("Error generating improved version:", error);
      setShowImprovedEditor(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveTargetLevel = (level: "professionals" | "general" | "widest") => {
    setTargetLevel(level);
    // Map to grade levels
    if (level === "professionals")
      setTargetGradeLevel(13); // University (minimum)
    else if (level === "general")
      setTargetGradeLevel(8); // Secondary 1-2 (grades 7-8)
    else setTargetGradeLevel(6); // Primary 4-6 (grades 4-6)
  };

  const copyImprovedVersion = async () => {
    try {
      // Extract plain text from HTML for fallback
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = improvedVersion;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";

      // Try modern clipboard API with rich text (HTML) first
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          const htmlBlob = new Blob([improvedVersion], {
            type: "text/html",
          });
          const textBlob = new Blob([plainText], {
            type: "text/plain",
          });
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

      // Fallback method using textarea and execCommand with HTML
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
      }
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const educationLevel = metrics ? getEducationLevel(metrics.gradeLevel) : null;
  const improvedEducationLevel = improvedMetrics
    ? getEducationLevel(improvedMetrics.gradeLevel)
    : null;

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

      {/* Grid container: 12 columns, 24px gutter on left and right */}
      <div
        className={`flex-1 w-full mx-auto flex flex-col ${showImprovedEditor ? "max-w-[1440px]" : "max-w-[1280px]"}`}
        style={{
          padding: "24px 24px 40px 24px",
        }}
      >
        {/* Header row with title and action button */}
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-[28px] font-semibold text-[#333]">
            {hasAnalysed ? "Analysis" : "SpeakEasy"}
          </h1>

          <div className="flex items-center gap-3">
            {showImprovedEditor ? (
              <button
                onClick={() => setIsStartNewModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Start new</span>
              </button>
            ) : hasAnalysed && !showImprovedEditor ? (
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
            ) : !hasAnalysed ? (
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
            ) : null}
          </div>
        </div>

        {/* Content grid: 12 columns full width */}
        <div className="grid grid-cols-12 gap-5 flex-1" style={{ height: "calc(100vh - 222px)" }}>
          {/* Left side: 7 columns (analysis mode) or 4 columns (improved mode) or 8 columns (side-by-side mode) - Your Content */}
          <div
            className={`flex flex-col ${showImprovedEditor ? "col-span-4" : "col-span-7"} h-full min-h-0`}
          >
            {!showImprovedEditor && !hasAnalysed ? (
              <RichTextEditor
                value={text}
                onChange={setText}
                placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
                minHeight="100%"
                showToolbar={true}
              />
            ) : !showImprovedEditor && hasAnalysed ? (
              <AnalysisTextViewer
                content={text}
                jargonWords={detectedJargon}
                longSentences={detectedLongSentences}
                acronyms={detectedAcronyms}
              />
            ) : (
              <div className="flex flex-col h-full min-h-0">
                <h2 className="text-[20px] font-semibold text-[#333] mb-4 flex-shrink-0">
                  Original
                </h2>
                <div className="flex-1 min-h-0">
                  <AnalysisTextViewer
                    content={originalText}
                    jargonWords={detectedJargon}
                    longSentences={detectedLongSentences}
                    acronyms={detectedAcronyms}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Middle: 4 columns - Improved Version */}
          {showImprovedEditor && (
            <div className="col-span-4 flex flex-col h-full min-h-0">
              <div className="mb-4">
                <h2 className="text-[20px] font-semibold text-[#333]">Improved version</h2>
              </div>
              <div className="flex-1 min-h-0">
                <ImprovedVersionViewer
                  content={improvedVersion}
                  originalContent={originalText}
                  replacements={replacements}
                  onContentChange={(newContent) => {
                    setImprovedVersion(newContent);
                    // Recalculate metrics - pass HTML directly to calculateReadability
                    const newMetrics = calculateReadability(newContent, document);
                    setImprovedMetrics(newMetrics);
                    // Update debug data
                    const debugPlainText = extractPlainTextFromHTML(newContent, document);
                    const debugSentencesArray = getSentences(debugPlainText);
                    const debugWordsArray = getWords(debugPlainText);
                    setDebugImprovedSentences(debugSentencesArray);
                    setDebugImprovedWords(debugWordsArray);
                  }}
                  onCopy={copyImprovedVersion}
                  copied={copiedImproved}
                />
              </div>
            </div>
          )}

          {/* Right side: 5 columns (analysis mode) or 4 columns (improved mode) - Analysis/Changes */}
          <div
            className={`${showImprovedEditor ? "col-span-4" : "col-span-5"} flex flex-col gap-5 overflow-y-auto h-full min-h-0`}
          >
            {/* Target Audience Selector - shown before analysis */}
            {!showImprovedEditor && !hasAnalysed && (
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
                <div className="mb-4">
                  <h3 className="text-[20px] font-semibold text-[#333] mb-1">
                    Who are you writing for?
                  </h3>
                  <p className="text-[14px] text-[#606060]">
                    Tell us more about your target audience to get an accurate analysis.
                  </p>
                </div>

                {/* Radio Options */}
                <div className="space-y-3">
                  <label
                    className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                      targetLevel === "professionals"
                        ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                        : "bg-white border-[#cbd5e1]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetLevel"
                      value="professionals"
                      checked={targetLevel === "professionals"}
                      onChange={() => handleSaveTargetLevel("professionals")}
                      className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
                    />
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                        Professionals or Academia
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                        Reserved for technical writing that has a clear audience.
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                        You're writing for a population that can read at university graduate level.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                      targetLevel === "general"
                        ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                        : "bg-white border-[#cbd5e1]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetLevel"
                      value="general"
                      checked={targetLevel === "general"}
                      onChange={() => handleSaveTargetLevel("general")}
                      className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
                    />
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                        General public
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                        Recommended for most public communications.
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                        This assumes a minimum reading level of a Secondary 1-2 student.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                      targetLevel === "widest"
                        ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                        : "bg-white border-[#cbd5e1]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetLevel"
                      value="widest"
                      checked={targetLevel === "widest"}
                      onChange={() => handleSaveTargetLevel("widest")}
                      className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
                    />
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                        Widest reach
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                        Recommended for critical and essential service communications.
                      </p>
                      <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                        You're aiming for near-universally accessible content. The content will be
                        assessed against Primary 6 reading levels.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}
            {/* Reading Level Card - shown after analysis (not in improved mode) */}
            {!showImprovedEditor && (hasAnalysed || showImprovedEditor) && (
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-[20px] font-semibold text-[#333]">Reading level</h3>
                    <button
                      onClick={() => setIsMethodologyModalOpen(true)}
                      className="text-[#2c492e] hover:text-[#1f3321]"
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
                        {
                          (showImprovedEditor && improvedEducationLevel
                            ? improvedEducationLevel
                            : educationLevel)!.level
                        }
                      </p>
                      <div className="flex items-center gap-1 text-[14px] font-medium text-[#606060]">
                        <span>Education level</span>
                      </div>
                    </div>

                    <div>
                      <p className="text-[24px] font-bold text-[#4f4d4d] leading-none mb-1">
                        {Math.round(
                          (showImprovedEditor && improvedMetrics ? improvedMetrics : metrics)
                            .readingEase,
                        )}
                        /100
                      </p>
                      <div className="flex items-center gap-1 text-[14px] font-medium text-[#606060]">
                        <span>Reading ease score</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Long Sentences Card - only shown after analysis */}
            {!showImprovedEditor && hasAnalysed && metrics && (
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
                <div className="flex flex-col gap-1 mb-3">
                  <h3 className="text-[20px] font-semibold text-[#333] mb-0">Long sentences</h3>
                  <p className="text-[14px] text-[#606060]">
                    Sentences with 20+ words are harder to read. Try breaking them into shorter
                    ones.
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
            {/* Jargons Card - only shown after analysis */}
            {!showImprovedEditor && hasAnalysed && metrics && (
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
            {/* Acronyms Card - only shown after analysis */}
            {!showImprovedEditor && hasAnalysed && metrics && (
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
                <div className="flex flex-col gap-1 mb-5">
                  <h3 className="text-[20px] font-semibold text-[#333] mb-0">Acronyms</h3>
                  <p className="text-[14px] text-[#606060]">
                    Acronyms should be explained the first time they appear to ensure clarity for
                    all readers.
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
            {/* Changes Made Card - shown in improved version */}
            {showImprovedEditor && (
              <>
                {/* Reading Level Comparison - shown above Changes Made */}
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
                            Your original text was at a{" "}
                            {getEducationLevel(metrics.gradeLevel).level} level.
                          </p>
                        )}
                        <ul className="space-y-3">
                          {/* Critical changes - highlighted */}
                          {criticalChanges.map((change, index) => (
                            <li key={`critical-${index}`} className="flex items-start">
                              <span className="mr-2 text-[#2c492e] font-bold">•</span>
                              <span className="text-[14px] text-[#2c492e] font-medium">
                                {change}
                              </span>
                            </li>
                          ))}

                          {/* Regular changes - filter out critical changes to avoid duplicates */}
                          {(() => {
                            // Filter out changes that are in criticalChanges
                            const regularChanges = changesMade.filter(
                              (change) => !criticalChanges.includes(change),
                            );
                            const totalRegularChanges = regularChanges.length;

                            // If 5 or fewer regular changes, show all
                            if (totalRegularChanges <= 5) {
                              return regularChanges.map((change, index) => (
                                <li key={`change-${index}`} className="flex items-start">
                                  <span className="mr-2 text-[#606060]">•</span>
                                  <span className="text-[14px] text-[#606060]">{change}</span>
                                </li>
                              ));
                            }

                            // If more than 5 regular changes and not expanded, show first 3 + "See more" button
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

                            // If expanded, show all regular changes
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
              </>
            )}
            {/* Debug Panel - Collapsible & Optimized */}{" "}
            <div className="bg-gray-900 text-white text-xs font-mono rounded-md overflow-hidden">
              <button
                onClick={() => setShowDebugPanel(!showDebugPanel)}
                className="w-full py-2 px-4 text-left font-bold text-sm hover:bg-gray-800 transition-colors"
              >
                {showDebugPanel ? "▼" : "▶"} Debug Panel
              </button>
              {showDebugPanel && (
                <div className="pb-4 px-4 overflow-auto max-h-96">
                  <div className="grid grid-cols-2 gap-4">
                    {debugPrompt && (
                      <div className="col-span-2">
                        <h4 className="font-semibold mb-1 text-red-400">
                          AI Prompt Sent to Model:
                        </h4>
                        <pre className="whitespace-pre-wrap text-xs">{debugPrompt}</pre>
                      </div>
                    )}
                    {debugRawResponse && (
                      <div className="col-span-2">
                        <h4 className="font-semibold mb-1 text-red-400">Raw AI Response:</h4>
                        <pre className="whitespace-pre-wrap text-xs">{debugRawResponse}</pre>
                      </div>
                    )}
                    <div>
                      <h4 className="font-semibold mb-1 text-yellow-400">Original Metrics:</h4>
                      <pre className="whitespace-pre-wrap">{JSON.stringify(metrics, null, 2)}</pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-yellow-400">Improved Metrics:</h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(improvedMetrics, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-400">Detected Jargon:</h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(detectedJargon, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-blue-400">State:</h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(
                          {
                            showImprovedEditor,
                            isGenerating,
                            targetGradeLevel,
                            targetLevel,
                            criticalChangesCount: criticalChanges.length,
                            changesMadeCount: changesMade.length,
                            showAllChanges,
                          },
                          null,
                          2,
                        )}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-purple-400">Critical Changes:</h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(criticalChanges, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-pink-400">Changes Made:</h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(changesMade, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-cyan-400">
                        Original Sentences ({debugSentences.length}):
                      </h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(debugSentences, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-cyan-400">
                        Improved Sentences ({debugImprovedSentences.length}):
                      </h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(debugImprovedSentences, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-orange-400">
                        Original Words ({debugWords.length}):
                      </h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(debugWords, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-orange-400">
                        Improved Words ({debugImprovedWords.length}):
                      </h4>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(debugImprovedWords, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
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
            style={{
              boxShadow: "0px 0px 4px 2px rgba(0, 0, 0, 0.1)",
            }}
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
                onClick={() => {
                  setText("");
                  setOriginalText("");
                  setImprovedVersion("");
                  setImprovedMetrics(null);
                  setSentenceChanges([]);
                  setChangesMade([]);
                  setShowImprovedEditor(false);
                  setIsStartNewModalOpen(false);
                }}
                className="px-4 py-2 bg-[#2c492e] text-white rounded text-[14px] font-medium hover:bg-[#1f3321] transition-colors"
                style={{ fontFamily: "Inter" }}
              >
                Start new
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
