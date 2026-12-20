import { EditorContent } from "@tiptap/react";
import { useEffect, useRef } from "react";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { AnalysisHighlights, highlightPluginKey } from "./analysisHighlights";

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
    if (content !== editor.getHTML()) {
      initialContentSet.current = false;
    }
  }, [content, editor]);

  // Update decorations when highlight data changes
  useEffect(() => {
    // Dispatch transaction with highlight metadata to trigger decoration rebuild
    const { tr } = editor.state;
    tr.setMeta(highlightPluginKey, { acronyms, longSentences });
    editor.view.dispatch(tr);
    initialContentSet.current = true;
  }, [longSentences, acronyms, editor]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-border-ui bg-white">
      {/* Legend */}
      <div className="flex shrink-0 items-center gap-4 border-b border-border-ui bg-surface-panel p-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="acronym-highlight">Acronym</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="long-sentence-underline">Long sentence</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-surface-input">
        <EditorContent editor={editor} className="min-h-full" />
      </div>
    </div>
  );
};
