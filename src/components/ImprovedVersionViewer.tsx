import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { compact, escapeRegExp, flatMap, map, times } from "lodash-es";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useBoolean } from "usehooks-ts";
import { z } from "zod";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import type { Replacement } from "../lib/types";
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
  "replacementHighlights"
);

const replacementHighlightDataSchema = z.object({
  originalContent: z.string(),
  replacements: z.array(
    z.object({
      original: z.string(),
      replacement: z.string(),
      type: z.enum(["jargon", "acronym"]),
    })
  ),
});

function eventTargetIsElement(target: EventTarget | null): target is HTMLElement {
  return target instanceof HTMLElement;
}

// Create decorations by walking through the document
const createReplacementDecorations = (
  doc: ProseMirrorNode,
  { replacements }: ReplacementHighlightData
): DecorationSet => {
  // Collect all text with positions
  let fullText = "";
  const positionMap: { textIndex: number; docPos: number }[] = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text !== undefined && node.text.length > 0) {
      const startTextIndex = fullText.length;
      positionMap.push(
        ...times(node.text.length, (i) => ({ docPos: pos + i, textIndex: startTextIndex + i }))
      );
      fullText += node.text;
    }

    return true;
  });

  // Helper to convert text index to document position
  const textIndexToDocPos = (textIndex: number): number => {
    const entry = positionMap[textIndex];

    if (entry === undefined) {
      return -1;
    }

    return entry.docPos;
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

    if (replacementWord.length === 0) {
      return [];
    }

    const escaped = escapeRegExp(replacementWord);
    const regex = new RegExp(`(?<=^|[^\\w])${escaped}(?=[^\\w]|$)`, "giu");
    const ranges: HighlightRange[] = [];
    let match;

    while ((match = regex.exec(improvedPlain)) !== null) {
      ranges.push({
        end: match.index + match[0].length,
        replacement,
        start: match.index,
      });
    }

    return ranges;
  });

  // Create decorations for each highlight range (compact filters out invalid positions)
  const decorationsList = compact(
    map(rangesToHighlight, (range) => {
      const fromDocPos = textIndexToDocPos(range.start);
      const toDocPos = textIndexToDocPos(range.end - 1);

      if (fromDocPos < 0 || toDocPos < 0) {
        return null;
      }

      const tooltipText =
        range.replacement.type === "jargon"
          ? `Replaced "${range.replacement.original}"`
          : `Expanded from "${range.replacement.original}"`;

      return Decoration.inline(fromDocPos, toDocPos + 1, {
        class: "replacement-highlight",
        "data-tooltip": tooltipText,
      });
    })
  );

  return DecorationSet.create(doc, decorationsList);
};

// Custom extension that adds the replacement highlight decoration plugin
const ReplacementHighlights = Extension.create({
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: replacementHighlightPluginKey,
        props: {
          decorations(state) {
            return (
              replacementHighlightPluginKey.getState(state)?.decorations ?? DecorationSet.empty
            );
          },
        },
        state: {
          apply(tr, oldState) {
            const parsedReplacement = replacementHighlightDataSchema.safeParse(
              tr.getMeta(replacementHighlightPluginKey)
            );

            // When we receive replacements/originalContent via React, fully recompute.
            if (parsedReplacement.success) {
              const meta = parsedReplacement.data;

              return {
                decorations: createReplacementDecorations(tr.doc, meta),
                originalContent: meta.originalContent,
                replacements: meta.replacements,
              };
            }

            // When the user edits, recompute so text-based highlight ranges stay accurate
            // without requiring React to dispatch on every keystroke.
            if (tr.docChanged) {
              return {
                ...oldState,
                decorations: createReplacementDecorations(tr.doc, {
                  originalContent: oldState.originalContent,
                  replacements: oldState.replacements,
                }),
              };
            }

            return oldState;
          },
          init() {
            const emptyReplacements: Replacement[] = [];

            return {
              decorations: DecorationSet.empty,
              originalContent: "",
              replacements: emptyReplacements,
            };
          },
        },
      }),
    ];
  },

  name: "replacementHighlights",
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
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const updateVisibility = useCallback(() => {
    const el = editorContainerRef.current;

    if (el === null) {
      return;
    }

    const rects = el.getClientRects();

    if (rects.length === 0) {
      setIsVisible(false);

      return;
    }

    const computed = window.getComputedStyle(el);
    setIsVisible(computed.display !== "none" && computed.visibility !== "hidden");
  }, []);

  useEffect(() => {
    updateVisibility();
    window.addEventListener("resize", updateVisibility, { passive: true });

    return () => {
      window.removeEventListener("resize", updateVisibility);
    };
  }, [updateVisibility]);

  const editor = useBaseEditor({
    content,
    editable: true,
    extensions: [ReplacementHighlights],
    onUpdate: (ed) => {
      onContentChange(ed.getHTML());
    },
    syncContent: isVisible,
  });

  // Update decorations when highlight data changes (NOT on every keystroke).
  useEffect(() => {
    if (!isVisible) {
      return;
    }

    if (editor === null || editor.isDestroyed) {
      return;
    }

    const { tr } = editor.state;
    tr.setMeta(replacementHighlightPluginKey, { originalContent, replacements });
    editor.view.dispatch(tr);
  }, [replacements, originalContent, editor, isVisible]);

  useEffect(() => {
    const element = editorContainerRef.current;

    if (element === null) {
      return () => {
        void 0;
      };
    }

    const handleMouseOver = (e: MouseEvent) => {
      if (!eventTargetIsElement(e.target)) {
        return;
      }

      const { target } = e;

      if (target.classList.contains("replacement-highlight")) {
        const { tooltip } = target.dataset;

        if (tooltip !== undefined && tooltip.length > 0) {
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
      if (!eventTargetIsElement(e.target)) {
        return;
      }

      const { target } = e;

      if (target.classList.contains("replacement-highlight")) {
        setTooltipContent(null);
      }
    };

    element.addEventListener("mouseover", handleMouseOver);
    element.addEventListener("mouseout", handleMouseOut);

    return () => {
      element.removeEventListener("mouseover", handleMouseOver);
      element.removeEventListener("mouseout", handleMouseOut);
    };
  }, []);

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
              toolbarCollapsed && "hidden lg:flex"
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <EditorToolbar
                editor={editor}
                showBlockFormat={false}
                classes={{
                  button: "hover:bg-[#f1f1f1]",
                  buttonActive: "bg-[#e5e5e5]",
                  divider: "h-6 w-px bg-[#ddd]",
                  select: "text-[#333] hover:bg-[#f1f1f1] focus:ring-1 focus:ring-[#2c492e]",
                }}
              />
            </div>
            {onCopy === undefined ? null : (
              <button
                type="button"
                onClick={onCopy}
                className="flex min-h-[32px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border border-[#2c492e] bg-white px-3 py-1 text-[12px] font-medium text-[#2c492e] transition-colors hover:bg-[#ebf1eb]"
              >
                {copied === true ? (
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
            )}
          </div>
        </div>
      ) : null}

      {/* Editor */}
      <div ref={editorContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-white">
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {/* Tooltip — responsive: wrap on small screens, larger tap target for touch */}
      {tooltipContent !== null && tooltipContent.length > 0 ? (
        <div
          className="pointer-events-none fixed z-50 max-w-[min(90vw,280px)] -translate-x-1/2 -translate-y-full rounded bg-[#2c492e] px-2.5 py-1.5 text-[12px] text-white shadow-lg sm:max-w-none sm:px-3 sm:py-1.5 sm:text-[12px] sm:whitespace-nowrap"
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
