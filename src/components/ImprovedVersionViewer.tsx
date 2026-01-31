import { useState, useEffect, useCallback, useRef } from "react";
import { Extension } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Bold, Italic, List, ListOrdered, Copy, Check } from "lucide-react";
import { diffWords } from "diff";
import { cn } from "../lib/cn";
import { useBaseEditor } from "../hooks/useBaseEditor";

interface Replacement {
  type: "jargon" | "acronym";
  original: string;
  replacement: string;
  reason: string;
}

interface ReplacementHighlightData {
  replacements: Replacement[];
  originalContent: string;
}

const replacementHighlightPluginKey = new PluginKey<DecorationSet>("replacementHighlights");

// Helper to escape regex special characters
const escapeRegExp = (s: string): string => {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Helper function to extract plain text from HTML
const getPlainText = (html: string): string => {
  const temp = document.createElement("div");
  temp.innerHTML = html;
  return temp.textContent || temp.innerText || "";
};

// Create decorations by walking through the document
const createReplacementDecorations = (
  doc: ProseMirrorNode,
  { replacements, originalContent }: ReplacementHighlightData,
): DecorationSet => {
  const decorations: Decoration[] = [];

  // Collect all text with positions
  let fullText = "";
  const positionMap: Array<{ textIndex: number; docPos: number }> = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      const startTextIndex = fullText.length;

      // Map each character position
      for (let i = 0; i < node.text.length; i++) {
        positionMap.push({ textIndex: startTextIndex + i, docPos: pos + i });
      }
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
  const originalPlain = getPlainText(originalContent);

  // Calculate diffs to find where changes actually happened
  const changes = diffWords(originalPlain, improvedPlain);

  // Identify ranges in the improved text that should be highlighted
  interface HighlightRange {
    start: number;
    end: number;
    replacement: Replacement;
  }
  const rangesToHighlight: HighlightRange[] = [];
  let currentPlainIndex = 0;

  // Iterate through changes to find added words that match our replacements
  for (let i = 0; i < changes.length; i++) {
    const part = changes[i];

    if (part.added) {
      const partText = part.value;

      replacements.forEach((replacement) => {
        const replacementWord = replacement.replacement;
        const regex = new RegExp(`\\b${escapeRegExp(replacementWord)}\\b`, "gi");
        let match;
        while ((match = regex.exec(partText)) !== null) {
          let contextConfirmed = false;

          if (i > 0 && changes[i - 1].removed) {
            const removedText = changes[i - 1].value.toLowerCase();
            if (removedText.includes(replacement.original.toLowerCase())) {
              contextConfirmed = true;
            }
          }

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
      currentPlainIndex += part.value.length;
    }
  }

  // Create decorations for each highlight range
  rangesToHighlight.forEach((range) => {
    const fromDocPos = textIndexToDocPos(range.start);
    const toDocPos = textIndexToDocPos(range.end - 1);

    if (fromDocPos >= 0 && toDocPos >= 0) {
      const tooltipText =
        range.replacement.type === "jargon"
          ? `Replaced "${range.replacement.original}"`
          : range.replacement.reason || `Expanded from "${range.replacement.original}"`;

      decorations.push(
        Decoration.inline(fromDocPos, toDocPos + 1, {
          class: "replacement-highlight",
          "data-tooltip": tooltipText,
        }),
      );
    }
  });

  return DecorationSet.create(doc, decorations);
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
            return replacementHighlightPluginKey.getState(state);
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
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const editor = useBaseEditor({
    content,
    editable: true,
    extensions: [ReplacementHighlights],
    onUpdate: (ed) => {
      onContentChange(ed.getHTML());
    },
  });

  // Update decorations when highlight data changes
  useEffect(() => {
    if (!editor) return;

    const { tr } = editor.state;
    tr.setMeta(replacementHighlightPluginKey, { replacements, originalContent });
    editor.view.dispatch(tr);
  }, [replacements, originalContent, editor, content]);

  // Handle tooltip events
  const handleMouseOver = useCallback((e: MouseEvent) => {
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
  }, []);

  const handleMouseOut = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains("replacement-highlight")) {
      setTooltipContent(null);
    }
  }, []);

  useEffect(() => {
    const container = editorContainerRef.current;
    if (!container) return;

    container.addEventListener("mouseover", handleMouseOver);
    container.addEventListener("mouseout", handleMouseOut);

    return () => {
      container.removeEventListener("mouseover", handleMouseOver);
      container.removeEventListener("mouseout", handleMouseOut);
    };
  }, [handleMouseOver, handleMouseOut]);

  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Legend */}
      <div className="bg-[#f8f9fa] border-b border-[#ddd] p-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <mark className="replacement-highlight">Improvements</mark>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border-b border-[#ddd] p-2 flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={`p-2 hover:bg-[#f1f1f1] rounded transition-colors cursor-pointer ${
            editor?.isActive("bold") ? "bg-[#e5e5e5]" : ""
          }`}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={`p-2 hover:bg-[#f1f1f1] rounded transition-colors cursor-pointer ${
            editor?.isActive("italic") ? "bg-[#e5e5e5]" : ""
          }`}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-[#ddd] mx-1" />
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={`p-2 hover:bg-[#f1f1f1] rounded transition-colors cursor-pointer ${
            editor?.isActive("bulletList") ? "bg-[#e5e5e5]" : ""
          }`}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className={`p-2 hover:bg-[#f1f1f1] rounded transition-colors cursor-pointer ${
            editor?.isActive("orderedList") ? "bg-[#e5e5e5]" : ""
          }`}
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        {/* Copy button in toolbar */}
        <div className="flex-1" />
        <button
          onClick={onCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#2c492e] bg-white border border-[#2c492e] rounded hover:bg-[#ebf1eb] transition-colors cursor-pointer"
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
      <div ref={editorContainerRef} className="flex-1 overflow-y-auto bg-[#fcfcfc] min-h-0">
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {/* Tooltip */}
      {tooltipContent && (
        <div
          className={cn(
            "fixed z-50 bg-[#2c492e] text-white text-xs px-3 py-1.5 rounded shadow-lg pointer-events-none -translate-x-1/2 -translate-y-full whitespace-nowrap",
          )}
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y,
          }}
        >
          {tooltipContent}
          <div
            className={cn(
              "absolute left-1/2 bottom-0 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-[#2c492e] -translate-x-1/2 translate-y-full",
            )}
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
      `}</style>
    </div>
  );
};
