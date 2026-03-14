import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent } from "@tiptap/react";
import { Bold, Italic, List, ListOrdered, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef } from "react";
import { useBoolean } from "usehooks-ts";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { escapeRegExp } from "../utils/textAnalysis";

const BLOCK_TAGS = ["p", "h1", "h2", "h3"] as const;

// TipTap schema (StarterKit + heading levels 1–3) aligns with ALLOWED_HTML_TAGS in lib/allowedHtmlTags.ts

interface HighlightData {
  longSentences: string[];
  acronyms: string[];
}

const highlightPluginKey = new PluginKey<DecorationSet>("analysisHighlights");

// Create decorations by walking through the document
const createDecorations = (
  doc: ProseMirrorNode,
  { longSentences, acronyms }: HighlightData,
): DecorationSet => {
  const decorations: Decoration[] = [];

  // Collect all text with positions for cross-node matching (long sentences)
  const textSegments: Array<{ text: string; from: number; to: number }> = [];
  let fullText = "";
  const positionMap: Array<{ textIndex: number; docPos: number }> = [];

  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      const startTextIndex = fullText.length;
      textSegments.push({ text: node.text, from: pos, to: pos + node.text.length });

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

  // 1. Long Sentences (Blue Underline) - may span multiple nodes
  longSentences.forEach((sentence) => {
    if (!sentence) return;

    // Normalize whitespace for matching
    const normalizedSentence = sentence.trim().replace(/\s+/g, " ");
    const pattern = escapeRegExp(normalizedSentence).replace(/\\ /g, "\\s+");

    try {
      const regex = new RegExp(pattern, "gi");
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const fromTextIndex = match.index;
        const toTextIndex = match.index + match[0].length;

        const fromDocPos = textIndexToDocPos(fromTextIndex);
        const toDocPos = textIndexToDocPos(toTextIndex - 1);

        if (fromDocPos >= 0 && toDocPos >= 0) {
          decorations.push(
            Decoration.inline(fromDocPos, toDocPos + 1, {
              class: "long-sentence-underline",
            }),
          );
        }
      }
    } catch {
      console.warn("Invalid regex for long sentence:", sentence);
    }
  });

  // 2. Acronyms (Yellow Highlight) - single words with word boundaries
  acronyms.forEach((acronym) => {
    if (!acronym) return;

    const pattern = `\\b${escapeRegExp(acronym)}\\b`;

    try {
      const regex = new RegExp(pattern, "g"); // Case sensitive for acronyms
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        const fromTextIndex = match.index;
        const toTextIndex = match.index + match[0].length;

        const fromDocPos = textIndexToDocPos(fromTextIndex);
        const toDocPos = textIndexToDocPos(toTextIndex - 1);

        if (fromDocPos >= 0 && toDocPos >= 0) {
          decorations.push(
            Decoration.inline(fromDocPos, toDocPos + 1, {
              class: "acronym-highlight",
            }),
          );
        }
      }
    } catch {
      console.warn("Invalid regex for acronym:", acronym);
    }
  });

  return DecorationSet.create(doc, decorations);
};

// Custom extension that adds the highlight decoration plugin
const AnalysisHighlights = Extension.create({
  name: "analysisHighlights",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: highlightPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, oldState) {
            const meta = tr.getMeta(highlightPluginKey);
            if (meta) {
              // Rebuild decorations from new highlight data
              return createDecorations(tr.doc, meta);
            }
            // Map existing decorations to new positions if document changed
            if (tr.docChanged) {
              return oldState.map(tr.mapping, tr.doc);
            }
            return oldState;
          },
        },
        props: {
          decorations(state) {
            return highlightPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});

interface AnalysisTextViewerProps {
  content: string;
  longSentences: string[];
  acronyms: string[];
}

export const AnalysisTextViewer = ({
  content,
  longSentences,
  acronyms,
}: AnalysisTextViewerProps) => {
  const initialContentSet = useRef(false);

  const editor = useBaseEditor({
    content,
    editable: false,
    extensions: [AnalysisHighlights],
  });

  // Reset highlight flag when content changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      initialContentSet.current = false;
    }
  }, [content, editor]);

  // Update decorations when highlight data changes
  useEffect(() => {
    if (!editor) return;

    // Dispatch transaction with highlight metadata to trigger decoration rebuild
    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { longSentences, acronyms });
    editor.view.dispatch(tr);
    initialContentSet.current = true;
  }, [longSentences, acronyms, editor, content]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-[#ddd] bg-[#f8f9fa] p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
    </div>
  );
};

interface AnalysisEditorProps {
  value: string;
  onChange: (value: string) => void;
  longSentences: string[];
  acronyms: string[];
}

export const AnalysisEditor = ({
  value,
  onChange,
  longSentences,
  acronyms,
}: AnalysisEditorProps) => {
  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);

  const editor = useBaseEditor({
    content: value,
    editable: true,
    extensions: [AnalysisHighlights],
    onUpdate: (ed) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;

    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { longSentences, acronyms });
    editor.view.dispatch(tr);
  }, [longSentences, acronyms, editor, value]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-[#ddd] bg-[#f8f9fa] p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      {/* Toolbar — collapsible on mobile (matches ImprovedVersionViewer style) */}
      <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-[#ddd] bg-white">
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
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 p-2 pt-0 lg:pt-2",
            toolbarCollapsed && "hidden lg:flex",
          )}
        >
          <select
            onChange={(e) => {
              const val = e.target.value as (typeof BLOCK_TAGS)[number];
              if (val === "p") {
                editor?.chain().focus().setParagraph().run();
              } else if (val === "h1") {
                editor?.chain().focus().toggleHeading({ level: 1 }).run();
              } else if (val === "h2") {
                editor?.chain().focus().toggleHeading({ level: 2 }).run();
              } else if (val === "h3") {
                editor?.chain().focus().toggleHeading({ level: 3 }).run();
              }
            }}
            className="cursor-pointer rounded border-0 bg-transparent px-2 py-1 text-sm text-[#333] hover:bg-[#f1f1f1] focus:ring-1 focus:ring-[#2c492e] focus:outline-none"
            value={
              editor?.isActive("heading", { level: 1 })
                ? "h1"
                : editor?.isActive("heading", { level: 2 })
                  ? "h2"
                  : editor?.isActive("heading", { level: 3 })
                    ? "h3"
                    : "p"
            }
          >
            {BLOCK_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag === "p" ? "Normal text" : `Heading ${tag.slice(1)}`}
              </option>
            ))}
          </select>
          <div className="h-6 w-px bg-[#ddd]" />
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
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
    </div>
  );
};
