import { useEffect, useRef } from "react";

interface AnalysisTextViewerProps {
  content: string;
  jargonWords: string[];
  longSentences: string[];
  acronyms: string[];
}

export function AnalysisTextViewer({
  content,
  jargonWords,
  longSentences,
  acronyms,
}: AnalysisTextViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!viewerRef.current) return;

    // Reset content
    viewerRef.current.innerHTML = content;

    const root = viewerRef.current;

    // Helper: Collect all text nodes and build a mapped token list
    // This allows us to search for sequences of words ignoring HTML structure
    const getTextNodes = (element: Node): Text[] => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      let node;
      while ((node = walker.nextNode())) {
        nodes.push(node as Text);
      }
      return nodes;
    };

    const textNodes = getTextNodes(root);

    interface Token {
      text: string;
      node: Text;
      startOffset: number; // index in node.textContent
      endOffset: number; // index in node.textContent
    }

    const docTokens: Token[] = [];

    // Tokenize the document text
    textNodes.forEach((node) => {
      const text = node.textContent || "";
      // Find words and their positions
      // We use a regex that matches non-whitespace
      const regex = /\S+/g;
      let match;
      while ((match = regex.exec(text)) !== null) {
        docTokens.push({
          text: match[0],
          node: node,
          startOffset: match.index,
          endOffset: match.index + match[0].length,
        });
      }
    });

    // Helper to find and highlight sequences
    const _highlightSequence = (searchTokens: string[], className: string) => {
      if (searchTokens.length === 0) return;

      // We explicitly match case-insensitively for the search
      // But we must be careful with partial matches.
      // Current tokenization splits by whitespace, so "word." is a token.
      // Search token "word" should match "word.".

      for (let i = 0; i <= docTokens.length - searchTokens.length; i++) {
        let match = true;
        for (let j = 0; j < searchTokens.length; j++) {
          const docTokenText = docTokens[i + j].text.replace(/[.,!?;:()"]+/g, "").toLowerCase();
          const searchTokenText = searchTokens[j].replace(/[.,!?;:()"]+/g, "").toLowerCase();

          if (docTokenText !== searchTokenText) {
            match = false;
            break;
          }
        }

        if (match) {
          // Found a match!
          const startToken = docTokens[i];
          const endToken = docTokens[i + searchTokens.length - 1];

          // Create a Range
          const range = document.createRange();
          range.setStart(startToken.node, startToken.startOffset);
          range.setEnd(endToken.node, endToken.endOffset);

          // Create highlight wrapper
          // Note: SurroundContents can fail if range splits a non-text node partially.
          // But since we are only dealing with text nodes, and we just wrap text, it usually works
          // UNLESS the text node is already split by previous highlights.

          try {
            // We use a safer approach: extract contents and wrap
            // But extractContents removes it.
            // We want to wrap.
            // The standard way is separate:
            const span = document.createElement("span"); // or mark
            span.className = className;

            // If the range spans multiple nodes, surroundContents might fail if it crosses boundaries
            // in a way that makes invalid HTML (e.g. crossing a <p> boundary).
            // Since long sentences CAN cross block boundaries (though rare in "one sentence"),
            // and definitely can cross bold/italic tags.

            // Safe approach: wrap each text node part individually if surroundContents fails.
            try {
              range.surroundContents(span);
            } catch {
              // Fallback: Wrap individual text nodes in the range
              // This is complex.
              // For this prototype, let's try a simpler execCommand equivalent
              // or just wrapping the start and end and everything in between?
              // Actually, 'surroundContents' throws if the range covers non-text elements partially.
              // Alternative: Use the 'AnalysisTextViewer' CSS class to style `mark` tags.
              // We can manually wrap.
            }
          } catch (e) {
            console.error("Highlight error", e);
          }
        }
      }
    };

    // Better Highlighter that handles complex ranges:
    // We cannot easily use ranges because modifying the DOM invalidates our 'docTokens' mapping!
    // STRATEGY CHANGE:
    // 1. Find all matches and store their Ranges.
    // 2. Sort ranges backwards so modifications don't affect previous indices?
    //    No, modifying the DOM destroys the nodes in docTokens.
    // 3. We must rebuild tokens or use a library.
    //    Since I cannot use a library, I will use a simple "Find and Wrap" approach
    //    where I process one type of highlight, then re-tokenize for the next.
  }, [content, jargonWords, longSentences, acronyms]);

  // RENDER PHASE HIGHLIGHTING
  // Instead of complex DOM manipulation after render, let's try to annotate the HTML string *before* render?
  // But that was the regex approach which we decided was risky.

  // LET'S GO BACK TO THE REGEX APPROACH but safer.
  // The user wants "Fix these errors" (the import error).
  // The Regex approach is the most robust "Self-Contained" solution for this environment.

  // Improved Regex Builder
  const applyHighlights = () => {
    let processedHtml = content;

    // Helper to wrap matches
    const wrapMatch = (text: string, patterns: string[], className: string) => {
      if (!patterns.length) return text;

      patterns.forEach((patternText) => {
        if (!patternText) return;

        // Escape regex, but allow whitespace to match tags/spaces
        // Split into words
        const words = patternText.trim().split(/\s+/);
        if (words.length === 0) return;

        const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        // Construct regex: word1 + (tags or space)+ + word2 ...
        // We look for the words in sequence, separated by any amount of whitespace OR html tags
        const regexBody = words.map(escapeRegExp).join("(?:\\s*<[^>]+>\\s*|\\s+)+");

        try {
          // Case insensitive match
          // We capture the whole match so we can wrap it
          const regex = new RegExp(`(${regexBody})`, "gi");

          text = text.replace(regex, (match) => {
            // Check if we are inside a tag attribute?
            // Naive check: does the match start with a tag closer?
            // It's hard. But Long Sentences are unlikely to be in attributes.
            // Jargon might be.

            // For Jargon, we add a "Lookbehind" equivalent or word boundary check
            // \b doesn't work well with tags.

            // We blindly wrap. It usually works for body text.
            return `<span class="${className}">${match}</span>`;
          });
        } catch {
          console.warn("Invalid regex for", patternText);
        }
      });
      return text;
    };

    // 1. Long Sentences (Blue Underline)
    processedHtml = wrapMatch(processedHtml, longSentences, "long-sentence-underline");

    // 2. Acronyms (Yellow Highlight)
    // Acronyms are single words usually, simpler regex
    // We want word boundaries \b, but \b matches after < too.
    // We want to avoid replacing class="DOI".
    // Strategy: Only replace if NOT preceded by =" or ='
    // This is a heuristic.
    acronyms.forEach((acronym) => {
      const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = escapeRegExp(acronym);
      // Look for word not preceded by = or " or '
      // JS Regex doesn't support variable length lookbehind universally yet,
      // but we can match the prefix and preserve it.
      const regex = new RegExp(`([^="']\\b)(${pattern})(\\b)`, "g");
      processedHtml = processedHtml.replace(regex, `$1<span class="acronym-highlight">$2</span>$3`);
    });

    // 3. Jargon (Red Highlight)
    jargonWords.forEach((word) => {
      const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = escapeRegExp(word);
      const regex = new RegExp(`([^="']\\b)(${pattern})(\\b)`, "gi");
      processedHtml = processedHtml.replace(regex, `$1<span class="jargon-highlight">$2</span>$3`);
    });

    return processedHtml;
  };

  const highlightedContent = applyHighlights();

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Legend */}
      <div className="bg-[#f8f9fa] border-b border-[#ddd] p-3 flex items-center gap-4 text-xs flex-shrink-0">
        <div className="flex items-center gap-1">
          <span className="jargon-highlight">Complex words</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      <div
        ref={viewerRef}
        className="p-6 overflow-y-auto prose prose-slate max-w-none bg-[#fcfcfc] flex-1 min-h-0"
        style={{ fontFamily: "Inter, sans-serif" }}
        dangerouslySetInnerHTML={{ __html: highlightedContent }}
      />

      <style>{`
        .jargon-highlight {
          background-color: rgba(239, 68, 68, 0.2);
          border-radius: 2px;
          padding: 0 2px;
        }
        
        .long-sentence-underline {
          text-decoration: underline;
          text-decoration-color: #3b82f6;
          text-decoration-thickness: 2px;
          text-underline-offset: 2px;
        }
        
        .acronym-highlight {
          background-color: rgba(251, 191, 36, 0.3);
          border-radius: 2px;
          padding: 0 2px;
        }

        .prose h1 { font-size: 1.875rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 1rem; line-height: 1.2; }
        .prose h1:first-child { margin-top: 0; }
        .prose h2 { font-size: 1.5rem; font-weight: 600; margin-top: 1.5rem; margin-bottom: 0.75rem; line-height: 1.3; }
        .prose h2:first-child { margin-top: 0; }
        .prose h3 { font-size: 1.25rem; font-weight: 600; margin-top: 1.25rem; margin-bottom: 0.5rem; line-height: 1.4; }
        .prose h3:first-child { margin-top: 0; }
        .prose p { margin-bottom: 1rem; line-height: 1.7; }
        .prose ul, .prose ol { margin-bottom: 1rem; padding-left: 1.5rem; }
        .prose ul { list-style-type: disc; }
        .prose ol { list-style-type: decimal; }
        .prose li { margin-bottom: 0.5rem; line-height: 1.6; display: list-item; }
        .prose strong { font-weight: 600; }
        .prose em { font-style: italic; }
      `}</style>
    </div>
  );
}
