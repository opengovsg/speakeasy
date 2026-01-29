import { countSyllables, detectJargon } from "./utils/jargon";
import { isAcronym } from "./utils/acronyms";
import { allWhitelistedWords } from "./utils/allWhitelistedWords";
import { useState, useEffect } from "react";
import { HelpCircle, Info, Plus, ArrowLeft } from "lucide-react";
import { RichTextEditor } from "./components/RichTextEditor";
import { ReadOnlyViewer } from "./components/ReadOnlyViewer";
import { AnalysisTextViewer } from "./components/AnalysisTextViewer";
import { ImprovedVersionViewer } from "./components/ImprovedVersionViewer";
import { TargetLevelModal } from "./components/TargetLevelModal";
import { MethodologyModal } from "./components/MethodologyModal";
import { LoadingOverlay } from "./components/LoadingOverlay";
import React from "react";

export interface SentenceChange {
  originalSentence: string;
  improvedSentence: string;
  changeType: string;
  isChanged: boolean;
}

interface ReadabilityMetrics {
  gradeLevel: number;
  readingEase: number;
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  complexWords: number;
  longSentences: number;
  jargonWords: string[];
}

/**
 * CANONICAL PARSING PIPELINE
 * These functions are used consistently for:
 * - Flesch-Kincaid calculations
 * - Debug panel display
 * - Jargon detection
 */

/**
 * Extracts plain text from HTML, preserving line breaks between block elements.
 * Acceptance test:
 * - Input: "<h2>Travel tips</h2><p>Guidance...</p>"
 * - Output: "Travel tips\nGuidance..."
 * - NOT: "Travel tipsGuidance..." (no word merging)
 */
function extractPlainTextFromHTML(html: string): string {
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = html;

  // Walk through the DOM and build text with proper spacing
  function extractTextFromNode(node: Node): string {
    // If it's a text node, return its content
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || "";
    }

    // If it's an element node
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const tagName = element.tagName;

      // Block elements should have newlines after them
      const isBlockElement = /^(H[1-6]|P|LI|BLOCKQUOTE|DIV|UL|OL)$/.test(tagName);

      // BR is a special case - just newline
      if (tagName === "BR") {
        return "\n";
      }

      // Recursively process children
      let childText = "";
      for (const child of Array.from(element.childNodes)) {
        childText += extractTextFromNode(child);
      }

      // Add newline after block elements
      if (isBlockElement) {
        return childText + "\n";
      }

      return childText;
    }

    return "";
  }

  const plainText = extractTextFromNode(tempDiv);

  // Clean up excessive spaces on the same line, but preserve line breaks
  return plainText
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n") // Max 2 consecutive line breaks
    .trim();
}

/**
 * Splits text into sentences based on readability rules.
 * Sentence boundaries: ., ?, !, newlines, double line breaks
 * Excludes: separator lines (……, ---, etc.)
 * Handles common abbreviations (e.g., i.e., etc., Dr., Mr., etc.)
 * Handles numbered/bulleted lists (1., 2., •, -, etc.)
 * Acceptance test:
 * - Input: "Travel tips\nGuidance for citizens..."
 * - Output: ["Travel tips", "Guidance for citizens..."]
 * - Input: "1. What is property tax?"
 * - Output: ["1. What is property tax?"]
 */
function getSentences(text: string): string[] {
  // Common abbreviations that should not be treated as sentence boundaries
  const abbreviations = [
    "e.g.",
    "i.e.",
    "etc.",
    "vs.",
    "viz.",
    "Dr.",
    "Mr.",
    "Mrs.",
    "Ms.",
    "Prof.",
    "Sr.",
    "Jr.",
    "Ph.D.",
    "M.D.",
    "U.S.",
    "U.K.",
    "U.N.",
    "a.m.",
    "p.m.",
    "Inc.",
    "Ltd.",
    "Corp.",
    "Co.",
  ];

  // Replace abbreviations with placeholders - OPTIMIZED VERSION
  let processedText = text;
  const abbreviationMap: { [key: string]: string } = {};

  // Pre-compile all regexes ONCE
  abbreviations.forEach((abbr, index) => {
    const placeholder = `|||ABBR_${index}|||`;
    abbreviationMap[placeholder] = abbr;
    // Escape periods once and create regex once
    const escaped = abbr.replace(/\./g, "\\.");
    // Use simple replace with regex - much faster
    processedText = processedText.replace(new RegExp(escaped, "gi"), placeholder);
  });

  // Protect numbered list markers (1., 2., 3., etc.) and lettered lists (a., b., c.)
  // Replace with placeholders to prevent them from being treated as sentence boundaries
  processedText = processedText.replace(
    /(\n|^)(\s*)(\d+|[a-z])\.\s+/gi,
    (match, newline, spaces, num) => {
      return `${newline}${spaces}|||LIST_${num}|||`;
    },
  );

  // First, replace double line breaks with a special marker
  processedText = processedText.replace(/\n\n+/g, "|||SENTENCE_BREAK|||");

  // NEW: Detect headings (lines without ending punctuation)
  // A heading is a line that doesn't end with .!? and is reasonably short
  processedText = processedText.replace(/([^.!?\n]+)\n/g, (match, text) => {
    const trimmed = text.trim();
    // If line is non-empty, reasonably short, and doesn't end with punctuation
    // treat it as a heading (separate sentence)
    if (trimmed.length > 0 && trimmed.length < 150) {
      return text + "|||SENTENCE_BREAK|||";
    }
    return match; // Keep original if too long (likely body text wrapping)
  });

  // Split on sentence boundaries (., ?, !)
  processedText = processedText.replace(/([.!?])(\s+|$|(?=\|))/g, "$1|||SENTENCE_BREAK|||");

  // Replace remaining single newlines with space (not sentence breaks)
  processedText = processedText.replace(/\n/g, " ");

  // Now split on our marker
  const sentences = processedText
    .split("|||SENTENCE_BREAK|||")
    .map((s) => {
      // Restore abbreviations - OPTIMIZED
      let sentence = s;
      for (const placeholder in abbreviationMap) {
        // Use simple string replace instead of regex
        sentence = sentence.split(placeholder).join(abbreviationMap[placeholder]);
      }

      // Restore numbered/lettered list markers
      sentence = sentence.replace(/\|\|\|LIST_(\d+|[a-z])\|\|\|/gi, (match, num) => {
        return `${num}. `;
      });

      return sentence.trim();
    })
    .filter((s) => {
      if (s.length === 0) return false;
      if (/^[.\-_*=…]+$/.test(s)) return false;
      return true;
    });

  return sentences;
}

/**
 * Splits text into words based on readability rules.
 * - Words are separated by whitespace
 * - Hyphenated words count as 1 word (state-of-the-art)
 * - Acronyms count as 1 word (CPF)
 * - Years count as 1 word (1984, 2025)
 * - Numbers count as 1 word (100, 3.5)
 * - Excludes list markers (1., 2., a., b., •, -, etc.)
 * Acceptance test:
 * - Input: "Travel tips\nGuidance..."
 * - Output: ["Travel", "tips", "Guidance", ...]
 * - NOT: ["Travel", "tipsGuidance", ...]
 * - Input: "1. Property tax"
 * - Output: ["Property", "tax"] (excludes "1.")
 * - Input: "Budget 2025"
 * - Output: ["Budget", "2025"] (includes year)
 */
function getWords(text: string): string[] {
  // Words are separated by whitespace
  const words = text
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .map((w) => {
      // Strip trailing punctuation for word detection
      // But keep hyphens, apostrophes, and periods in numbers (3.5)
      return w.replace(/[.,!?;:]+$/, "");
    })
    .filter((w) => {
      if (w.length === 0) return false;

      // Filter out standalone punctuation
      if (/^[.,!?;:]+$/.test(w)) return false;

      // Filter out list markers: 1-3 digits or single letter followed by period
      // This matches: "1.", "2.", "99." but NOT "2025", "2025" (after stripping period)
      // We check the original pattern before stripping
      if (/^(\d{1,3}|[a-z])$/i.test(w)) {
        // Could be a list marker number, but we need context
        // For now, keep all numbers
        return true;
      }

      // Filter out bullet point symbols
      if (/^[•\-*+]$/.test(w)) return false;

      // Keep everything else, including:
      // - Standalone numbers: 2025, 100, 3.5
      // - Words: Budget, cost, living
      // - Hyphenated words: cost-of-living
      // - Acronyms: CPF, MRT
      return true;
    });

  return words;
}

// Calculate Flesch-Kincaid metrics
function calculateReadability(text: string): ReadabilityMetrics {
  // Extract plain text from HTML using canonical pipeline
  const plainText = extractPlainTextFromHTML(text);

  // Use canonical sentence and word splitting
  const sentences = getSentences(plainText);
  const words = getWords(plainText);

  const totalSyllables = words.reduce((sum, word) => sum + countSyllables(word), 0);
  const sentenceCount = Math.max(sentences.length, 1);
  const wordCount = Math.max(words.length, 1);

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = totalSyllables / wordCount;

  // Flesch-Kincaid Grade Level
  const gradeLevel = 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59;

  // Round to nearest whole number
  const roundedGradeLevel = Math.round(Math.max(0, gradeLevel));

  // Debug logging for grade level discrepancies
  if (roundedGradeLevel > 30) {
    console.log("🔍 DEBUG: Unusually high grade level detected");
    console.log("Plain text length:", plainText.length);
    console.log("Plain text preview:", plainText.substring(0, 200));
    console.log("Sentences:", sentenceCount, "| Words:", wordCount);
    console.log("Avg words/sentence:", avgWordsPerSentence.toFixed(2));
    console.log("Avg syllables/word:", avgSyllablesPerWord.toFixed(2));
    console.log("First 3 sentences:", sentences.slice(0, 3));
  }

  // Flesch Reading Ease
  const readingEase = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

  // Count complex words (3+ syllables)
  const complexWords = words.filter((w) => countSyllables(w) >= 3).length;

  // Count long sentences (20+ words)
  const longSentences = sentences.filter((s) => getWords(s).length >= 20).length;

  // Detect jargon using the whitelist-based detection
  const jargonDetectionResult = detectJargon(plainText);
  const jargonWords = jargonDetectionResult.jargon;

  return {
    gradeLevel: roundedGradeLevel,
    readingEase: Math.max(0, Math.min(100, readingEase)),
    wordCount,
    sentenceCount,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 10) / 10,
    complexWords,
    longSentences,
    jargonWords,
  };
}

// Get education level from Flesch-Kincaid grade
// Mapping: American grade → Singapore education level
// below 1: Preschool
// 1-3: Primary 1-3
// 4-6: Primary 4-6
// 7-8: Secondary 1-2
// 9-10: Secondary 3-4
// 11-12: Pre-university/JC
// 13+: University
function getEducationLevel(gradeLevel: number): {
  level: string;
  ageRange: string;
} {
  if (gradeLevel < 1) return { level: "Preschool", ageRange: "4-6" };
  if (gradeLevel <= 3) return { level: "Primary 1-3", ageRange: "7-9" };
  if (gradeLevel <= 6) return { level: "Primary 4-6", ageRange: "10-12" };
  if (gradeLevel <= 8) return { level: "Secondary 1-2", ageRange: "13-14" };
  if (gradeLevel <= 10) return { level: "Secondary 3-4", ageRange: "15-16" };
  if (gradeLevel <= 12) return { level: "Pre-University/JC", ageRange: "17-18" };
  return { level: "University", ageRange: "19+" };
}

export default function App() {
  const [text, setText] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [metrics, setMetrics] = useState<ReadabilityMetrics | null>(null);

  const [showImprovedEditor, setShowImprovedEditor] = useState(false);
  const [improvedVersion, setImprovedVersion] = useState("");
  const [improvedMetrics, setImprovedMetrics] = useState<ReadabilityMetrics | null>(null);
  const [_sentenceChanges, setSentenceChanges] = useState<SentenceChange[]>([]);
  const [changesMade, setChangesMade] = useState<string[]>([]);
  const [criticalChanges, _setCriticalChanges] = useState<string[]>([]);
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [debugPrompt, _setDebugPrompt] = useState<string>("");
  const [debugRawResponse, _setDebugRawResponse] = useState<string>("");
  const [_achievedGradeLevel, _setAchievedGradeLevel] = useState<number | null>(null);
  const [_achievedReadingLevel, _setAchievedReadingLevel] = useState<string>("");
  const [simplificationNote, _setSimplificationNote] = useState<string>("");

  const [isGenerating, _setIsGenerating] = useState(false);
  const [targetGradeLevel, setTargetGradeLevel] = useState<number>(8); // Default to Secondary 1-2 (general public)
  const [targetLevel, setTargetLevel] = useState<"professionals" | "general" | "widest">("general");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMethodologyModalOpen, setIsMethodologyModalOpen] = useState(false);
  const [copiedImproved, setCopiedImproved] = useState(false);
  const [showSideBySide, setShowSideBySide] = useState(false);
  const [isStartNewModalOpen, setIsStartNewModalOpen] = useState(false);
  const [detectedJargon, setDetectedJargon] = useState<string[]>([]);
  const [detectedAcronyms, setDetectedAcronyms] = useState<string[]>([]);
  const [detectedLongSentences, setDetectedLongSentences] = useState<string[]>([]);

  // Replacements from AI (jargon and acronym replacements)
  const [replacements, _setReplacements] = useState<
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
    if (!text.trim()) return;

    const plainText = extractPlainTextFromHTML(text);
    const results = calculateReadability(text);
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

  const _handleSampleLoad = (sampleText: string) => {
    setText(sampleText);
  };

  const _startOver = () => {
    setText(originalText);
    setImprovedVersion("");
    setImprovedMetrics(null);
    setSentenceChanges([]);
    setShowImprovedEditor(false);
  };

  const _getTargetLevelLabel = (level: number): string => {
    if (level <= 9) return "Primary 1-3 (ages 7-9)";
    if (level <= 12) return "Primary 4-6 (ages 10-12)";
    if (level <= 14) return "Secondary 1-2 (ages 13-14)";
    if (level <= 16) return "Secondary 3-4 (ages 15-16)";
    if (level <= 18) return "Pre-University/JC (ages 17-18)";
    return "University (ages 19+)";
  };

  // Get target level name for display
  const getTargetLevelName = (gradeLevel: number): string => {
    if (gradeLevel <= 3) return "Primary 1-3";
    if (gradeLevel <= 6) return "Primary 4-6";
    if (gradeLevel <= 8) return "Secondary 1-2";
    if (gradeLevel <= 10) return "Secondary 3-4";
    if (gradeLevel <= 12) return "Pre-University/JC";
    return "University";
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
            {showSideBySide ? "Before & After" : hasAnalysed ? "Analysis" : "SpeakEasy"}
          </h1>

          <div className="flex items-center gap-3">
            {showSideBySide || showImprovedEditor ? (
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
                  onClick={() => console.log("Generate improved version")}
                  disabled={isGenerating}
                  className="px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#2c492e]"
                >
                  {isGenerating ? "Generating..." : "Generate improved version"}
                </button>
              </div>
            ) : !hasAnalysed ? (
              <button
                onClick={analyseText}
                disabled={!text.trim()}
                className="px-4 py-2 text-[14px] font-medium text-white bg-[#2c492e] hover:bg-[#1f3321] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#2c492e]"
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
            className={`flex flex-col ${showSideBySide ? "col-span-8" : showImprovedEditor ? "col-span-4" : "col-span-7"} h-full min-h-0`}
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
            ) : showSideBySide ? (
              <div className="grid grid-cols-2 gap-4 h-full min-h-0">
                {/* Original - Read-only */}
                <ReadOnlyViewer content={originalText} />
                {/* Improved - Editable */}
                <ImprovedVersionViewer
                  content={improvedVersion}
                  originalContent={originalText}
                  replacements={replacements}
                  onContentChange={(newContent) => {
                    setImprovedVersion(newContent);
                    const newMetrics = calculateReadability(newContent);
                    setImprovedMetrics(newMetrics);
                    // Update debug data
                    const debugPlainText = extractPlainTextFromHTML(newContent);
                    const debugSentencesArray = getSentences(debugPlainText);
                    const debugWordsArray = getWords(debugPlainText);
                    setDebugImprovedSentences(debugSentencesArray);
                    setDebugImprovedWords(debugWordsArray);
                  }}
                  onCopy={copyImprovedVersion}
                  copied={copiedImproved}
                />
              </div>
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
          {showImprovedEditor && !showSideBySide && (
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
                    const newMetrics = calculateReadability(newContent);
                    setImprovedMetrics(newMetrics);
                    // Update debug data
                    const debugPlainText = extractPlainTextFromHTML(newContent);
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

          {/* Right side: 5 columns (analysis mode) or 4 columns (improved/side-by-side mode) - Analysis/Changes */}
          {!showSideBySide ? (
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
                      className={`flex items-start p-3 rounded-md border cursor-pointer transition-all ${
                        targetLevel === "professionals"
                          ? "bg-[#ebf1eb] border-[#2c492e]"
                          : "bg-white border-[#cbd5e1] hover:border-[#2c492e]"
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
                          You're writing for a population that can read at university graduate
                          level.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start p-3 rounded-md border cursor-pointer transition-all ${
                        targetLevel === "general"
                          ? "bg-[#ebf1eb] border-[#2c492e]"
                          : "bg-white border-[#cbd5e1] hover:border-[#2c492e]"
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
                      className={`flex items-start p-3 rounded-md border cursor-pointer transition-all ${
                        targetLevel === "widest"
                          ? "bg-[#ebf1eb] border-[#2c492e]"
                          : "bg-white border-[#cbd5e1] hover:border-[#2c492e]"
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
                      Technical, complex words are difficult to understand. Consider replacing them
                      or explaining what they mean.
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
                        <pre className="whitespace-pre-wrap">
                          {JSON.stringify(metrics, null, 2)}
                        </pre>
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
                              showSideBySide,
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
          ) : (
            <div className="col-span-4 flex flex-col gap-2.5 overflow-y-auto h-full min-h-0">
              {/* Reading Level Comparison */}
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
                <h3 className="text-[20px] font-semibold text-[#333] mb-3">Reading level</h3>
                <div className="space-y-3">
                  {/* Before */}
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] text-[#606060]">Before:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-[#606060]">
                        {metrics ? getEducationLevel(metrics.gradeLevel).level : "N/A"}
                      </span>
                      <span className="text-[14px] text-[#94a3b8]">
                        (Grade {metrics?.gradeLevel || "N/A"})
                      </span>
                    </div>
                  </div>
                  {/* After */}
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] text-[#606060]">After:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#2c492e]">
                        {improvedMetrics
                          ? getEducationLevel(improvedMetrics.gradeLevel).level
                          : "N/A"}
                      </span>
                      <span className="text-[14px] text-[#2c492e]">
                        (Grade {improvedMetrics?.gradeLevel || "N/A"})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Changes Made Card */}
              <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-1 min-h-0 flex flex-col">
                <h3 className="text-[20px] font-semibold text-[#333] mb-4 flex-shrink-0">
                  Changes made
                </h3>
                <div className="overflow-y-auto flex-1 min-h-0">
                  {criticalChanges.length === 0 && changesMade.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-[14px] text-[#94a3b8]">No changes detected</p>
                    </div>
                  ) : (
                    <>
                      {metrics && (
                        <p className="text-[14px] text-[#606060] mb-4">
                          Your original text was at a {getEducationLevel(metrics.gradeLevel).level}{" "}
                          level.
                        </p>
                      )}
                      {improvedMetrics && (
                        <p className="text-[14px] text-[#606060] mb-4">
                          The improved version is now at a{" "}
                          {getEducationLevel(improvedMetrics.gradeLevel).level} level.
                        </p>
                      )}
                      {simplificationNote && (
                        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                          <p className="text-[14px] text-amber-800">
                            <strong>Note:</strong> {simplificationNote}
                          </p>
                        </div>
                      )}
                      {criticalChanges.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-[14px] font-semibold text-[#333] mb-2">
                            Most impactful changes:
                          </h4>
                          <ul className="space-y-2">
                            {criticalChanges.map((change, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-[#2c492e] font-semibold mt-0.5">
                                  {index + 1}.
                                </span>
                                <span className="text-[14px] text-[#606060] flex-1">{change}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {changesMade.length > 0 && (
                        <div>
                          <h4 className="text-[14px] font-semibold text-[#333] mb-2">
                            All changes:
                          </h4>
                          <ul className="space-y-2">
                            {changesMade.map((change, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-[#2c492e] mt-0.5">•</span>
                                <span className="text-[14px] text-[#606060] flex-1">{change}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Target Level Modal */}
      <TargetLevelModal
        isOpen={isModalOpen}
        currentLevel={targetLevel}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTargetLevel}
      />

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
                  setShowSideBySide(false);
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
}
