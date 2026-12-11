import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { Result, Schema } from "effect";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { replacementSchema } from "../lib/schema";
import type { Replacement } from "../lib/types";
import { EditorToolbar } from "./EditorToolbar";

interface ReplacementHighlightData {
  readonly replacements: readonly Replacement[];
  readonly originalContent: string;
}

interface ReplacementHighlightState {
  decorations: DecorationSet;
  replacements: Replacement[];
  originalContent: string;
}

const replacementHighlightPluginKey = new PluginKey<ReplacementHighlightState>(
  "replacementHighlights"
);

const replacementHighlightDataSchema = Schema.Struct({
  originalContent: Schema.String,
  replacements: Schema.Array(replacementSchema),
});

function eventTargetIsElement(target: EventTarget | null): target is HTMLElement {
  return target instanceof HTMLElement;
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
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
        ...Array.from({ length: node.text.length }, (_, i) => ({
          docPos: pos + i,
          textIndex: startTextIndex + i,
        }))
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
  const rangesToHighlight = replacements.flatMap((replacement) => {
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

  const decorationsList = rangesToHighlight.flatMap((range) => {
    const fromDocPos = textIndexToDocPos(range.start);
    const toDocPos = textIndexToDocPos(range.end - 1);

    if (fromDocPos < 0 || toDocPos < 0) {
      return [];
    }

    const tooltipText =
      range.replacement.type === "jargon"
        ? `Replaced "${range.replacement.original}"`
        : `Expanded from "${range.replacement.original}"`;

    return [
      Decoration.inline(fromDocPos, toDocPos + 1, {
        class: "replacement-highlight",
        "data-tooltip": tooltipText,
      }),
    ];
  });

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
            const parsedReplacement = Schema.decodeUnknownResult(replacementHighlightDataSchema)(
              tr.getMeta(replacementHighlightPluginKey)
            );

            // When we receive replacements/originalContent via React, fully recompute.
            if (Result.isSuccess(parsedReplacement)) {
              const meta = parsedReplacement.success;

              return {
                decorations: createReplacementDecorations(tr.doc, meta),
                originalContent: meta.originalContent,
                replacements: meta.replacements.map((item) => ({
                  original: item.original,
                  replacement: item.replacement,
                  type: item.type,
                })),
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
  const [toolbarCollapsed, setToolbarCollapsed] = useState(true);

  const toggleToolbar = () => {
    setToolbarCollapsed((collapsed) => !collapsed);
  };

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
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      {/* Legend — responsive padding (AnalysisTextViewer-style) */}
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight replacement-legend-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {/* Toolbar — collapsible on mobile (RichTextEditor-style), compact bar and options */}
      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-border-ui bg-white">
          {/* Mobile only: collapsible toggle — same proportions as RichTextEditor */}
          <button
            type="button"
            onClick={toggleToolbar}
            className="flex min-h-9 w-full cursor-pointer touch-manipulation items-center justify-between gap-2 p-2 text-left text-sm leading-5 text-ink-body-soft transition-colors hover:bg-surface-panel active:bg-surface-hover lg:hidden"
            aria-expanded={!toolbarCollapsed}
            aria-label={
              toolbarCollapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar"
            }
          >
            <span className="pl-1 leading-5">Format</span>
            {toolbarCollapsed ? (
              <ChevronDown className="size-5 shrink-0 text-ink-secondary" />
            ) : (
              <ChevronUp className="size-5 shrink-0 text-ink-secondary" />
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
                  button: "hover:bg-surface-hover",
                  buttonActive: "bg-border-subtle",
                  divider: "h-6 w-px bg-border-ui",
                  select: "text-ink-body-soft hover:bg-surface-hover focus:ring-1 focus:ring-brand",
                }}
              />
            </div>
            {onCopy === undefined ? null : (
              <button
                type="button"
                onClick={onCopy}
                className="flex min-h-[32px] shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border border-brand bg-white px-3 py-1 text-[12px] font-medium text-brand transition-colors hover:bg-brand-subtle"
              >
                {copied === true ? (
                  <>
                    <Check className="size-3.5 shrink-0" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5 shrink-0" />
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
          className="pointer-events-none fixed z-50 max-w-[min(90vw,280px)] -translate-x-1/2 -translate-y-full rounded bg-brand px-2.5 py-1.5 text-[12px] text-white shadow-lg sm:max-w-none sm:px-3 sm:whitespace-nowrap"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
          }}
        >
          {tooltipContent}
          <div className="absolute bottom-0 left-1/2 size-0 -translate-x-1/2 translate-y-full border-x-4 border-t-4 border-transparent border-t-brand" />
        </div>
      ) : null}
    </div>
  );
};
