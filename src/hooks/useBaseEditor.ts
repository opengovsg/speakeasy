import { useEffect } from "react";
import { useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { Extensions } from "@tiptap/core";

export interface UseBaseEditorOptions {
  content: string;
  editable?: boolean;
  extensions?: Extensions;
  onUpdate?: (editor: Editor) => void;
}

/**
 * Shared base editor hook with common configuration.
 * Both RichTextEditor and AnalysisTextViewer use this for consistent setup.
 */
export const useBaseEditor = ({
  content,
  editable = true,
  extensions = [],
  onUpdate,
}: UseBaseEditorOptions) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      ...extensions,
    ],
    content,
    editable,
    onUpdate: onUpdate ? ({ editor }) => onUpdate(editor as Editor) : undefined,
    editorProps: {
      attributes: {
        class: "p-6 focus:outline-none prose prose-slate max-w-none min-h-full",
        style: "font-family: Inter, sans-serif",
      },
    },
  });

  // Sync external content changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor]);

  return editor;
};
