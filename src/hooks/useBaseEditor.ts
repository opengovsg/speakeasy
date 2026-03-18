import type { Extensions } from "@tiptap/core";

import { useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";

interface UseBaseEditorOptions {
  content: string;
  editable?: boolean;
  extensions?: Extensions;
  onUpdate?: (editor: Editor) => void;
  /**
   * When false, external `content` changes won't be synced into the editor.
   * Useful when multiple editors are mounted and only one is visible.
   */
  syncContent?: boolean;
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
  syncContent = true,
}: UseBaseEditorOptions) => {
  // Do not pass `content` directly into `useEditor` options.
  // Some Tiptap integrations treat changes to these options as re-init,
  // which can reset ProseMirror selection/focus on every keystroke.
  const initialContentRef = useRef(content);

  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      ...extensions,
    ],
    content: initialContentRef.current,
    editable,
    onUpdate: ({ editor }) => onUpdateRef.current?.(editor as Editor),
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: "p-4 sm:p-6 focus:outline-none prose prose-slate max-w-none min-h-full font-inter",
      },
    },
  });

  // Sync external content changes
  useEffect(() => {
    if (!syncContent) return;
    // Avoid re-syncing while the user is actively editing; `setContent` can
    // reset ProseMirror selection and cause an "unfocus on every keystroke".
    if (editor?.isFocused) return;

    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor, syncContent]);

  return editor;
};
