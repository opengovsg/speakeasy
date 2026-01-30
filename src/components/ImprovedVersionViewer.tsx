import { useState, useRef, useEffect } from "react";
import { Bold, Italic, List, ListOrdered, Copy, Check } from "lucide-react";
import { diffWords } from "diff";
import DOMPurify from "dompurify";
import { ALLOWED_HTML_TAGS } from "../lib/allowedHtmlTags";

function sanitizeImprovedHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...ALLOWED_HTML_TAGS],
    ALLOWED_ATTR: [],
  });
}

interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
  reason?: string;
}

interface ImprovedVersionViewerProps {
  content: string;
  originalContent: string;
  replacements: Replacement[];
  onContentChange: (newContent: string) => void;
  onCopy?: () => void;
  copied?: boolean;
}

export const ImprovedVersionViewer = ({
  content,
  originalContent,
  replacements,
  onContentChange,
  onCopy,
  copied = false,
}: ImprovedVersionViewerProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [tooltipContent, setTooltipContent] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize content with highlights only once
  useEffect(() => {
    if (!editorRef.current || isInitialized) return;

    // Helper function to escape special regex characters
    const escapeRegex = (str: string) => {
      return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    };

    // Helper function to extract plain text from HTML (sanitize first to prevent XSS)
    const getPlainText = (html: string): string => {
      const temp = document.createElement("div");
      temp.innerHTML = sanitizeImprovedHtml(html);
      return temp.textContent || temp.innerText || "";
    };

    const improvedPlain = getPlainText(content);
    const originalPlain = getPlainText(originalContent);

    // Calculate diffs to find where changes actually happened
    const changes = diffWords(originalPlain, improvedPlain);

    // Identify ranges in the improved text that should be highlighted
    const rangesToHighlight: Array<{ start: number; end: number; replacement: Replacement }> = [];
    let currentPlainIndex = 0;

    // Iterate through changes to find added words that match our replacements
    // AND correspond to removed words that match the original jargon
    for (let i = 0; i < changes.length; i++) {
      const part = changes[i];

      if (part.added) {
        // This content was added/changed in the improved version
        const partText = part.value;

        // Check if any replacement words are in this added text
        replacements.forEach((replacement) => {
          const replacementWord = replacement.replacement;

          // Find all occurrences of the replacement word in this added part
          const regex = new RegExp(`\\b${escapeRegex(replacementWord)}\\b`, "gi");
          let match;
          while ((match = regex.exec(partText)) !== null) {
            // Found a candidate word.
            // Now verify context: was the ORIGINAL word removed immediately before this?

            let contextConfirmed = false;

            // Look at preceding change (ignoring empty changes if any)
            // Usually diffWords puts removed then added for a replacement
            if (i > 0 && changes[i - 1].removed) {
              const removedText = changes[i - 1].value.toLowerCase();
              if (removedText.includes(replacement.original.toLowerCase())) {
                contextConfirmed = true;
              }
            }

            // Also check if the replacement is just an expansion (acronym)
            // Acronym expansion might not strictly "replace" the acronym in diff if structure changed,
            // but usually it does.
            // If we can't confirm context via diff, we might skip highlighting to be safe (avoid false positives),
            // OR we could be lenient for acronyms?
            // The user specifically complained about false positives for repeated words.
            // So strict context confirmation is safer.

            if (contextConfirmed) {
              rangesToHighlight.push({
                start: currentPlainIndex + match.index,
                end: currentPlainIndex + match.index + match[0].length,
                replacement,
              });
            }
          }
        });

        currentPlainIndex += part.value.length;
      } else if (!part.removed) {
        // Equal part - just advance index
        currentPlainIndex += part.value.length;
      }
      // If removed, do nothing (don't advance index), but we used it for context check
    }

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = sanitizeImprovedHtml(content);

    // Process text nodes to add highlights for identified ranges
    let currentDomIndex = 0;

    const processTextNode = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || "";
        const nodeLength = text.length;
        const nodeStart = currentDomIndex;
        const nodeEnd = currentDomIndex + nodeLength;

        // Find highlights that overlap with this text node
        // Filter ranges that intersect with [nodeStart, nodeEnd]
        const relevantHighlights = rangesToHighlight.filter(
          (h) => h.end > nodeStart && h.start < nodeEnd,
        );

        if (relevantHighlights.length > 0) {
          // Sort by start position
          relevantHighlights.sort((a, b) => a.start - b.start);

          let lastIndexInNode = 0; // Relative to node start

          // Filter out overlaps within this node just in case
          const filteredHighlights = [];
          let lastEnd = -1;
          for (const h of relevantHighlights) {
            // Clip highlight to node boundaries
            const start = Math.max(h.start, nodeStart);
            const end = Math.min(h.end, nodeEnd);

            if (start >= lastEnd) {
              filteredHighlights.push({
                start: start - nodeStart, // Relative
                end: end - nodeStart, // Relative
                replacement: h.replacement,
              });
              lastEnd = end;
            }
          }

          const fragment = document.createDocumentFragment();

          filteredHighlights.forEach((h) => {
            // Add text before highlight as a text node
            if (h.start > lastIndexInNode) {
              const beforeText = text.substring(lastIndexInNode, h.start);
              if (beforeText) {
                fragment.appendChild(document.createTextNode(beforeText));
              }
            }

            // Add highlight as a <mark> element
            const highlightText = text.substring(h.start, h.end);
            const tooltipText =
              h.replacement.type === "jargon"
                ? `Replaced "${h.replacement.original}"`
                : h.replacement.reason || `Expanded from "${h.replacement.original}"`;

            const mark = document.createElement("mark");
            mark.className = "replacement-highlight";
            mark.setAttribute("data-tooltip", tooltipText);
            mark.textContent = highlightText;
            fragment.appendChild(mark);

            lastIndexInNode = h.end;
          });

          // Add remaining text after the last highlight as a text node
          if (lastIndexInNode < text.length) {
            const remainingText = text.substring(lastIndexInNode);
            if (remainingText) {
              fragment.appendChild(document.createTextNode(remainingText));
            }
          }

          const span = document.createElement("span");
          span.appendChild(fragment);
          node.parentNode?.replaceChild(span, node);
        }

        currentDomIndex += nodeLength;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Skip if already a mark element (shouldn't happen on first pass)
        if ((node as Element).tagName !== "MARK") {
          Array.from(node.childNodes).forEach(processTextNode);
        }
      }
    };

    processTextNode(tempDiv);
    editorRef.current.innerHTML = tempDiv.innerHTML;

    // Add event listeners for tooltips
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("replacement-highlight")) {
        const tooltip = target.getAttribute("data-tooltip");
        if (tooltip) {
          setTooltipContent(tooltip);
          const rect = target.getBoundingClientRect();
          setTooltipPosition({
            x: rect.left + rect.width / 2,
            y: rect.top - 10,
          });
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("replacement-highlight")) {
        setTooltipContent(null);
      }
    };

    editorRef.current.addEventListener("mouseover", handleMouseOver);
    editorRef.current.addEventListener("mouseout", handleMouseOut);

    setIsInitialized(true);

    return () => {
      if (editorRef.current) {
        editorRef.current.removeEventListener("mouseover", handleMouseOver);
        editorRef.current.removeEventListener("mouseout", handleMouseOut);
      }
    };
  }, [content, replacements, originalContent]);

  const handleInput = () => {
    if (editorRef.current) {
      onContentChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      onContentChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Legend */}
      <div className="bg-[#f8f9fa] border-b border-[#ddd] p-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border-b border-[#ddd] p-2 flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => execCommand("bold")}
          className="p-2 hover:bg-[#f1f1f1] rounded transition-colors"
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          onClick={() => execCommand("italic")}
          className="p-2 hover:bg-[#f1f1f1] rounded transition-colors"
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-[#ddd] mx-1" />
        <button
          onClick={() => execCommand("insertUnorderedList")}
          className="p-2 hover:bg-[#f1f1f1] rounded transition-colors"
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          onClick={() => execCommand("insertOrderedList")}
          className="p-2 hover:bg-[#f1f1f1] rounded transition-colors"
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        {/* Copy button in toolbar */}
        <div className="flex-1" />
        <button
          onClick={onCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#2c492e] bg-white border border-[#2c492e] rounded hover:bg-[#ebf1eb] transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="p-6 overflow-y-auto prose prose-slate max-w-none bg-[#fcfcfc] flex-1 min-h-0 focus:outline-none"
        style={{ fontFamily: "Inter, sans-serif" }}
      />

      {/* Tooltip */}
      {tooltipContent && (
        <div
          className="fixed z-50 bg-[#2c492e] text-white text-xs px-3 py-1.5 rounded shadow-lg pointer-events-none"
          style={{
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: "translate(-50%, -100%)",
            whiteSpace: "nowrap",
          }}
        >
          {tooltipContent}
          <div
            className="absolute left-1/2 bottom-0 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-[#2c492e]"
            style={{ transform: "translate(-50%, 100%)" }}
          />
        </div>
      )}

      <style>{`
        .replacement-highlight {
          background-color: rgba(44, 73, 46, 0.15);
          border-bottom: 2px solid #2c492e;
          padding: 0 2px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .replacement-highlight:hover {
          background-color: rgba(44, 73, 46, 0.25);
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
};
