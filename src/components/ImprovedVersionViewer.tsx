import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { escapeRegExp, flatMap, times, compact, map } from "lodash-es";
import { Check, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useBoolean, useResizeObserver } from "usehooks-ts";

import type { Replacement } from "../lib/types";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { EditorToolbar } from "./EditorToolbar";

interface ReplacementHighlightData {
  replacements: Replacement[];
  originalContent: string;
}

interface ReplacementHighlightState {
  decorations: DecorationSet;
  replacements: Replacement[];
  originalContent: string;
}

const replacementHighlightPluginKey = new PluginKey<ReplacementHighlightState>(
  "replacementHighlights",
);

// Create decorations by walking through the document
const createReplacementDecorations = (
  doc: ProseMirrorNode,
  { replacements }: ReplacementHighlightData,
): DecorationSet => {
  // Collect all text with positions
  let fullText = "";
  const positionMap: Array<{ textIndex: number; docPos: number }> = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      const startTextIndex = fullText.length;
      positionMap.push(
        ...times(node.text.length, (i) => ({ textIndex: startTextIndex + i, docPos: pos + i })),
      );
      fullText += node.text;
    }
    return true;
  });

  // Helper to convert text index to document position
  const textIndexToDocPos = (textIndex: number): number => {
    const entry = positionMap[textIndex];
    return entry ? entry.docPos : -1;
  };

  const improvedPlain = fullText;

  // Find every occurrence of each replacement's new text in the improved document and highlight it
  interface HighlightRange {
    start: number;
    end: number;
    replacement: Replacement;
  }
  // \b after ")" etc. doesn't match (both ")" and following space are non-word). Use lookahead/lookbehind instead.
  const rangesToHighlight = flatMap(replacements, (replacement) => {
    const replacementWord = replacement.replacement;
    if (!replacementWord) return [];
    const escaped = escapeRegExp(replacementWord);
    const regex = new RegExp(`(?<=^|[^\\w])${escaped}(?=[^\\w]|$)`, "gi");
    const ranges: HighlightRange[] = [];
    let match;
    while ((match = regex.exec(improvedPlain)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement,
      });
    }
    return ranges;
  });

  // Create decorations for each highlight range (compact filters out invalid positions)
  const decorationsList = compact(
    map(rangesToHighlight, (range) => {
      const fromDocPos = textIndexToDocPos(range.start);
      const toDocPos = textIndexToDocPos(range.end - 1);
      if (fromDocPos < 0 || toDocPos < 0) return undefined;
      const tooltipText =
        range.replacement.type === "jargon"
          ? `Replaced "${range.replacement.original}"`
          : `Expanded from "${range.replacement.original}"`;
      return Decoration.inline(fromDocPos, toDocPos + 1, {
        class: "replacement-highlight",
        "data-tooltip": tooltipText,
      });
    }),
  );

  return DecorationSet.create(doc, decorationsList);
};

// Custom extension that adds the replacement highlight decoration plugin
const ReplacementHighlights = Extension.create({
  name: "replacementHighlights",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: replacementHighlightPluginKey,
        state: {
          init() {
            return {
              decorations: DecorationSet.empty,
              replacements: [] as Replacement[],
              originalContent: "",
            };
          },
          apply(tr, oldState) {
            const meta = tr.getMeta(replacementHighlightPluginKey) as
              | ReplacementHighlightData
              | undefined;

            // When we receive replacements/originalContent via React, fully recompute.
            if (meta) {
              return {
                decorations: createReplacementDecorations(tr.doc, meta),
                replacements: meta.replacements,
                originalContent: meta.originalContent,
              };
            }

            // When the user edits, recompute so text-based highlight ranges stay accurate
            // without requiring React to dispatch on every keystroke.
            if (tr.docChanged) {
              return {
                ...oldState,
                decorations: createReplacementDecorations(tr.doc, {
                  replacements: oldState.replacements,
                  originalContent: oldState.originalContent,
                }),
              };
            }

            return oldState;
          },
        },
        props: {
          decorations(state) {
            return (
              replacementHighlightPluginKey.getState(state)?.decorations ?? DecorationSet.empty
            );
          },
        },
      }),
    ];
  },
});

interface ImprovedVersionViewerProps {
  content: string;
  originalContent: string;
  replacements: Replacement[];
  onContentChange: (newContent: string) => void;
  onCopy?: () => void;
  copied?: boolean;
  showToolbar?: boolean;
}

export const ImprovedVersionViewer = ({
  content,
  originalContent,
  replacements,
  onContentChange,
  onCopy,
  copied,
  showToolbar = true,
}: ImprovedVersionViewerProps) => {
  const [tooltipContent, setTooltipContent] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);
  const editorContainerRef = useRef<HTMLDivElement>(null!);
  const [isVisible, setIsVisible] = useState(false);

  const updateVisibility = () => {
    const el = editorContainerRef.current;
    if (!el) return;

    const rects = el.getClientRects();
    if (rects.length === 0) {
      setIsVisible(false);
      return;
    }

    const computed = window.getComputedStyle(el);
    setIsVisible(computed.display !== "none" && computed.visibility !== "hidden");
  };

  // Observes size changes while visible; breakpoint changes are mainly handled
  // by the window `resize` listener below (since `display:none` won't emit resize).
  useResizeObserver<HTMLDivElement>({
    ref: editorContainerRef,
    onResize: () => updateVisibility(),
  });

  useEffect(() => {
    updateVisibility();
    window.addEventListener("resize", updateVisibility, { passive: true });
    return () => window.removeEventListener("resize", updateVisibility);
  }, []);

  const editor = useBaseEditor({
    content,
    editable: true,
    extensions: [ReplacementHighlights],
    syncContent: isVisible,
    onUpdate: (ed) => {
      onContentChange(ed.getHTML());
    },
  });

  // Update decorations when highlight data changes (NOT on every keystroke).
  useEffect(() => {
    if (!isVisible) return;
    if (!editor || editor.isDestroyed) return;

    const tr = editor.state.tr;
    tr.setMeta(replacementHighlightPluginKey, { replacements, originalContent });
    editor.view.dispatch(tr);
  }, [replacements, originalContent, editor, isVisible]);

  // Handle tooltip events (React Compiler auto-memoizes these callbacks)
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

  useEffect(() => {
    const element = editorContainerRef.current;
    if (!element) return;

    element.addEventListener("mouseover", handleMouseOver);
    element.addEventListener("mouseout", handleMouseOut);

    return () => {
      element.removeEventListener("mouseover", handleMouseOver);
      element.removeEventListener("mouseout", handleMouseOut);
    };
  }, [handleMouseOver, handleMouseOut]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white">
      {/* Legend — responsive padding (AnalysisTextViewer-style) */}
      <div className="flex shrink-0 items-center gap-4 border-b border-[#ddd] bg-[#f8f9fa] p-3 text-xs">
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight replacement-legend-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {/* Toolbar — collapsible on mobile (RichTextEditor-style), compact bar and options */}
      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-[#ddd] bg-white">
          {/* Mobile only: collapsible toggle — same proportions as RichTextEditor */}
          <button
            type="button"
            onClick={toggleToolbar}
            className="flex min-h-9 w-full cursor-pointer touch-manipulation items-center justify-between gap-2 px-2 py-2 text-left text-sm leading-5 text-[#333] transition-colors hover:bg-[#f8f9fa] active:bg-[#f1f1f1] lg:hidden"
            aria-expanded={!toolbarCollapsed}
            aria-label={
              toolbarCollapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar"
            }
          >
            <span className="pl-1 leading-5">Format</span>
            {toolbarCollapsed ? (
              <ChevronDown className="h-5 w-5 shrink-0 text-[#606060]" />
            ) : (
              <ChevronUp className="h-5 w-5 shrink-0 text-[#606060]" />
            )}
          </button>
          {/* Toolbar controls — same as DefaultView/AnalyzedView (EditorToolbar), no Copy in toolbar */}
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 p-2 pt-0 lg:pt-2",
              toolbarCollapsed && "hidden lg:flex",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <EditorToolbar
                editor={editor}
                showBlockFormat={false}
                classes={{
                  select: "text-[#333] hover:bg-[#f1f1f1] focus:ring-1 focus:ring-[#2c492e]",
                  divider: "h-6 w-px bg-[#ddd]",
                  button: "hover:bg-[#f1f1f1]",
                  buttonActive: "bg-[#e5e5e5]",
                }}
              />
            </div>
            {onCopy ? (
              <button
                type="button"
                onClick={onCopy}
                className="flex min-h-[32px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border border-[#2c492e] bg-white px-3 py-1 text-[12px] font-medium text-[#2c492e] transition-colors hover:bg-[#ebf1eb]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    Copy
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Editor */}
      <div ref={editorContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-white">
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {/* Tooltip — responsive: wrap on small screens, larger tap target for touch */}
      {tooltipContent ? (
        <div
          className="pointer-events-none fixed z-50 max-w-[min(90vw,280px)] -translate-x-1/2 -translate-y-full rounded bg-[#2c492e] px-2.5 py-1.5 text-[11px] text-white shadow-lg sm:max-w-none sm:px-3 sm:py-1.5 sm:text-xs sm:whitespace-nowrap"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
          }}
        >
          {tooltipContent}
          <div className="absolute bottom-0 left-1/2 h-0 w-0 -translate-x-1/2 translate-y-full border-t-4 border-r-4 border-l-4 border-transparent border-t-[#2c492e]" />
        </div>
      ) : null}

      <style>{`
        .replacement-highlight {
          background-color: rgba(44, 73, 46, 0.15);
          border-bottom: 2px solid #2c492e;
          padding: 0 2px;
          cursor: pointer;
          transition: all 0.2s;
        }

        /* Legend styling: avoid extra border-bottom that changes bar height. */
        .replacement-highlight.replacement-legend-highlight {
          border-bottom-width: 0;
          cursor: default;
        }

        .replacement-highlight:hover {
          background-color: rgba(44, 73, 46, 0.25);
        }
      `}</style>
    </div>
  );
};
