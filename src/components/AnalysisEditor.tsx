import { EditorContent } from "@tiptap/react";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { AnalysisHighlights, highlightPluginKey } from "./analysisHighlights";
import { EditorToolbar } from "./EditorToolbar";

interface AnalysisEditorProps {
  value: string;
  editable?: boolean;
  onChange: (value: string) => void;
  longSentences: string[];
  acronyms: string[];
  floatingBottom?: ReactNode;
  showToolbar?: boolean;
}

export const AnalysisEditor = ({
  value,
  editable = true,
  onChange,
  longSentences,
  acronyms,
  floatingBottom,
  showToolbar = true,
}: AnalysisEditorProps) => {
  const editor = useBaseEditor({
    content: value,
    editable,
    extensions: [AnalysisHighlights],
    onUpdate: (ed) => {
      onChange(ed.getHTML());
    },
  });

  const hasFloatingBottom = Boolean(floatingBottom);

  useEffect(() => {
    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { acronyms, longSentences });
    editor.view.dispatch(tr);
  }, [longSentences, acronyms, editor]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-border-ui bg-white">
          <div className="flex flex-wrap items-center gap-2 p-2 pt-2">
            <EditorToolbar
              editor={editor}
              classes={{
                button: "hover:bg-surface-hover",
                buttonActive: "bg-border-subtle",
                divider: "h-6 w-px bg-border-ui",
                select: "text-ink-body-soft hover:bg-surface-hover focus:ring-1 focus:ring-brand",
              }}
            />
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto bg-surface-input",
          hasFloatingBottom ? "pb-24" : undefined
        )}
      >
        <EditorContent editor={editor} className="min-h-full" />
      </div>

      {hasFloatingBottom ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4">
          <div className="pointer-events-auto">{floatingBottom}</div>
        </div>
      ) : null}
    </div>
  );
};
