import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { escapeRegExp, flatMap, times, compact, map } from "lodash-es";
import { Bold, Italic, List, ListOrdered, Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useBoolean } from "usehooks-ts";

import type { Replacement } from "../lib/types";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";

interface ReplacementHighlightData {
  replacements: Replacement[];
  originalContent: string;
}

const replacementHighlightPluginKey = new PluginKey<DecorationSet>("replacementHighlights");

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
          : range.replacement.reason || `Expanded from "${range.replacement.original}"`;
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
            return DecorationSet.empty;
          },
          apply(tr, oldState) {
            const meta = tr.getMeta(replacementHighlightPluginKey);
            if (meta) {
              return createReplacementDecorations(tr.doc, meta);
            }
            if (tr.docChanged) {
              return oldState.map(tr.mapping, tr.doc);
            }
            return oldState;
          },
        },
        props: {
          decorations(state) {
            return replacementHighlightPluginKey.getState(state) ?? DecorationSet.empty;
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
}

export const ImprovedVersionViewer = ({
  content,
  originalContent,
  replacements,
  onContentChange,
  onCopy,
  copied = false,
}: ImprovedVersionViewerProps) => {
  const [tooltipContent, setTooltipContent] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const editor = useBaseEditor({
    content,
    editable: true,
    extensions: [ReplacementHighlights],
    onUpdate: (ed) => {
      onContentChange(ed.getHTML());
    },
  });

  // Update decorations when highlight data or content changes
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const applyDecorations = () => {
      if (!editor || editor.isDestroyed) return;
      const state = editor.state;
      const tr = state.tr;
      tr.setMeta(replacementHighlightPluginKey, { replacements, originalContent });
      editor.view.dispatch(tr);
    };

    applyDecorations();
    // Re-apply after content may have synced from useBaseEditor (setContent)
    const t = setTimeout(applyDecorations, 50);
    return () => clearTimeout(t);
  }, [replacements, originalContent, editor, content]);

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
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white">
      {/* Legend — responsive padding (AnalysisTextViewer-style) */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#ddd] bg-[#f8f9fa] p-2 sm:p-3">
        <div className="flex items-center gap-2 text-[11px] sm:gap-4 sm:text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {/* Toolbar — collapsible on mobile (RichTextEditor-style), compact bar and options */}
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
        {/* Toolbar controls — same layout as RichTextEditor: gap-2 p-2, pt-0 when collapsed row visible on mobile */}
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 p-2 pt-0 lg:pt-2",
            toolbarCollapsed && "hidden lg:flex",
          )}
        >
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={cn(
              "cursor-pointer touch-manipulation rounded p-1 transition-colors hover:bg-[#f1f1f1]",
              editor?.isActive("bold") ? "bg-[#e5e5e5]" : "",
            )}
            title="Bold"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={cn(
              "cursor-pointer touch-manipulation rounded p-1 transition-colors hover:bg-[#f1f1f1]",
              editor?.isActive("italic") ? "bg-[#e5e5e5]" : "",
            )}
            title="Italic"
          >
            <Italic className="h-4 w-4" />
          </button>
          <div className="mx-0.5 h-6 w-px bg-[#ddd]" />
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={cn(
              "cursor-pointer touch-manipulation rounded p-1 transition-colors hover:bg-[#f1f1f1]",
              editor?.isActive("bulletList") ? "bg-[#e5e5e5]" : "",
            )}
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={cn(
              "cursor-pointer touch-manipulation rounded p-1 transition-colors hover:bg-[#f1f1f1]",
              editor?.isActive("orderedList") ? "bg-[#e5e5e5]" : "",
            )}
            title="Numbered List"
          >
            <ListOrdered className="h-4 w-4" />
          </button>

          {/* Copy button in toolbar — desktop only; on mobile Copy is shown in ImprovedView next to pills */}
          <div className="hidden flex-1 lg:block" />
          <button
            onClick={onCopy}
            className="hidden cursor-pointer items-center justify-center gap-1.5 rounded border border-[#2c492e] bg-white px-3 py-1.5 text-sm font-medium text-[#2c492e] transition-colors hover:bg-[#ebf1eb] lg:flex"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div ref={editorContainerRef} className="min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]">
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

        .replacement-highlight:hover {
          background-color: rgba(44, 73, 46, 0.25);
        }
      `}</style>
    </div>
  );
};
