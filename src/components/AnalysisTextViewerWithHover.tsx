import { useEffect, useRef } from "react";

interface AnalysisTextViewerWithHoverProps {
  content: string;
  jargonWords: string[];
  longSentences: string[];
  acronyms: string[];
  onWordHover?: (word: string | null) => void;
  onSentenceHover?: (sentence: string | null) => void;
}

export function AnalysisTextViewerWithHover({
  content,
  jargonWords,
  longSentences,
  acronyms,
  onWordHover,
  onSentenceHover,
}: AnalysisTextViewerWithHoverProps) {
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!viewerRef.current) return;

    // Parse the HTML content
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = content;

    // Helper function to escape special regex characters
    const escapeRegex = (str: string) => {
      return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    };

    // Process text nodes to add word-level highlights
    const processTextNode = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || "";
        if (!text.trim()) return;

        const replacements: Array<{ start: number; end: number; type: string; word: string }> = [];

        // Find all acronym positions
        acronyms.forEach((acronym) => {
          const regex = new RegExp(`\\b${escapeRegex(acronym)}\\b`, "gi");
          let match;
          while ((match = regex.exec(text)) !== null) {
            replacements.push({
              start: match.index,
              end: match.index + match[0].length,
              type: "acronym",
              word: match[0],
            });
          }
        });

        // Find all jargon positions
        jargonWords.forEach((word) => {
          const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, "gi");
          let match;
          while ((match = regex.exec(text)) !== null) {
            replacements.push({
              start: match.index,
              end: match.index + match[0].length,
              type: "jargon",
              word: match[0],
            });
          }
        });

        // Sort by position
        replacements.sort((a, b) => a.start - b.start);

        // Remove overlaps (keep first occurrence)
        const filtered = [];
        let lastEnd = -1;
        for (const r of replacements) {
          if (r.start >= lastEnd) {
            filtered.push(r);
            lastEnd = r.end;
          }
        }

        // Build highlighted HTML with hover data attributes
        if (filtered.length > 0) {
          const span = document.createElement("span");
          const fragment = document.createDocumentFragment();
          let lastIndex = 0;

          filtered.forEach((r) => {
            const beforeText = text.substring(lastIndex, r.start);
            if (beforeText) {
              fragment.appendChild(document.createTextNode(beforeText));
            }

            const mark = document.createElement("mark");
            const className = r.type === "acronym" ? "acronym-highlight" : "jargon-highlight";
            mark.className = className + " hoverable-highlight";
            mark.setAttribute("data-word", r.word);
            mark.textContent = r.word;
            fragment.appendChild(mark);

            lastIndex = r.end;
          });

          const remainingText = text.substring(lastIndex);
          if (remainingText) {
            fragment.appendChild(document.createTextNode(remainingText));
          }

          span.appendChild(fragment);
          node.parentNode?.replaceChild(span, node);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Skip if already a mark element
        if ((node as Element).tagName !== "MARK") {
          Array.from(node.childNodes).forEach(processTextNode);
        }
      }
    };

    // First pass: highlight words
    processTextNode(tempDiv);

    // Second pass: underline long sentences with hover
    if (longSentences.length > 0) {
      const fullText = tempDiv.textContent || "";

      longSentences.forEach((sentence) => {
        const trimmedSentence = sentence.trim();
        if (!trimmedSentence || !fullText.includes(trimmedSentence)) return;

        // Create a tree walker to find text nodes containing the sentence
        const walker = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT, null);

        const nodesToProcess: Array<{ node: Node; text: string }> = [];
        let node;
        while ((node = walker.nextNode())) {
          const text = node.textContent || "";
          if (text.includes(trimmedSentence)) {
            nodesToProcess.push({ node, text });
          }
        }

        // Process nodes that contain the sentence
        nodesToProcess.forEach(({ node, text }) => {
          const index = text.indexOf(trimmedSentence);
          if (index !== -1) {
            const before = text.substring(0, index);
            const sentencePart = text.substring(index, index + trimmedSentence.length);
            const after = text.substring(index + trimmedSentence.length);

            const span = document.createElement("span");
            if (before) span.appendChild(document.createTextNode(before));

            const underlineSpan = document.createElement("span");
            underlineSpan.className = "long-sentence-underline hoverable-sentence";
            underlineSpan.setAttribute("data-sentence", trimmedSentence);
            underlineSpan.innerHTML = sentencePart; // Keep existing mark tags
            span.appendChild(underlineSpan);

            if (after) span.appendChild(document.createTextNode(after));

            node.parentNode?.replaceChild(span, node);
          }
        });
      });
    }

    // Set the final highlighted content
    viewerRef.current.innerHTML = tempDiv.innerHTML;

    // Add hover event listeners
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // Check for word hover
      if (target.classList.contains("hoverable-highlight")) {
        const word = target.getAttribute("data-word");
        if (word && onWordHover) {
          onWordHover(word);
        }
      }

      // Check for sentence hover
      if (target.classList.contains("hoverable-sentence")) {
        const sentence = target.getAttribute("data-sentence");
        if (sentence && onSentenceHover) {
          onSentenceHover(sentence);
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      if (target.classList.contains("hoverable-highlight") && onWordHover) {
        onWordHover(null);
      }

      if (target.classList.contains("hoverable-sentence") && onSentenceHover) {
        onSentenceHover(null);
      }
    };

    viewerRef.current.addEventListener("mouseover", handleMouseOver);
    viewerRef.current.addEventListener("mouseout", handleMouseOut);

    return () => {
      if (viewerRef.current) {
        viewerRef.current.removeEventListener("mouseover", handleMouseOver);
        viewerRef.current.removeEventListener("mouseout", handleMouseOut);
      }
    };
  }, [content, jargonWords, longSentences, acronyms, onWordHover, onSentenceHover]);

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Legend */}
      <div className="bg-[#f8f9fa] border-b border-[#ddd] p-3 flex items-center gap-4 text-xs">
        <span className="font-medium text-[#606060]">Highlights:</span>
        <div className="flex items-center gap-1">
          <mark className="jargon-highlight">Complex words</mark>
        </div>
        <div className="flex items-center gap-1">
          <mark className="acronym-highlight">Acronym</mark>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
        <span className="text-[#94a3b8] italic ml-2">Hover to see changes</span>
      </div>

      <div
        ref={viewerRef}
        className="p-6 overflow-y-auto prose prose-slate max-w-none bg-[#fcfcfc] flex-1"
        style={{ fontFamily: "Inter, sans-serif" }}
      />

      <style>{`
        .jargon-highlight {
          background-color: rgba(239, 68, 68, 0.2);
          border-radius: 2px;
          padding: 0 2px;
          cursor: pointer;
          transition: background-color 0.2s;
        }
        
        .jargon-highlight:hover {
          background-color: rgba(239, 68, 68, 0.35);
        }
        
        .long-sentence-underline {
          text-decoration: underline;
          text-decoration-color: #3b82f6;
          text-decoration-thickness: 2px;
          text-underline-offset: 2px;
          cursor: pointer;
          transition: text-decoration-color 0.2s;
        }
        
        .long-sentence-underline:hover {
          text-decoration-color: #1e40af;
        }
        
        .acronym-highlight {
          background-color: rgba(251, 191, 36, 0.3);
          border-radius: 2px;
          padding: 0 2px;
          cursor: pointer;
          transition: background-color 0.2s;
        }
        
        .acronym-highlight:hover {
          background-color: rgba(251, 191, 36, 0.45);
        }

        .prose h1 {
          font-size: 1.875rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          line-height: 1.2;
        }
        
        .prose h1:first-child {
          margin-top: 0;
        }
        
        .prose h2 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        
        .prose h2:first-child {
          margin-top: 0;
        }
        
        .prose h3 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          line-height: 1.4;
        }
        
        .prose h3:first-child {
          margin-top: 0;
        }
        
        .prose p {
          margin-bottom: 1rem;
          line-height: 1.7;
        }
        
        .prose ul,
        .prose ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        
        .prose ul {
          list-style-type: disc;
        }
        
        .prose ol {
          list-style-type: decimal;
        }
        
        .prose li {
          margin-bottom: 0.5rem;
          line-height: 1.6;
          display: list-item;
        }
        
        .prose strong {
          font-weight: 600;
        }
        
        .prose em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
