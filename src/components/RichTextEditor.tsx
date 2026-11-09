import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorContent } from "@tiptap/react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import sanitizeHtml from "sanitize-html";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";
import { EditorToolbar } from "./EditorToolbar";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  placeholder?: string;
  showToolbar?: boolean;
  floatingBottom?: ReactNode;
}

export const RichTextEditor = ({
  value,
  onChange,
  className = "",
  minHeight: _minHeight = "384px",
  placeholder: _placeholder = "Start typing...",
  showToolbar = true,
  floatingBottom,
}: RichTextEditorProps) => {
  const editor = useBaseEditor({
    content: value,
    extensions: [
      Placeholder.configure({
        placeholder: () => "",
        showOnlyWhenEditable: true,
      }),
    ],
    onUpdate: (updatedEditor) => {
      onChange(updatedEditor.getHTML());
    },
  });

  const hasFloatingBottom = Boolean(floatingBottom);

  // Check both editor state and value prop to handle external content updates (matches appStore)
  const hasTextContent =
    sanitizeHtml(value, { allowedAttributes: {}, allowedTags: [] }).trim().length > 0;

  // Check for structural content like lists (even if they have no text yet)
  const hasStructuralContent = /<(?<tag>ul|ol|li|h[1-6])\b/u.test(value);
  const isEmpty = !hasTextContent && !hasStructuralContent && (editor?.isEmpty ?? true);

  const [isFocused, setIsFocused] = useState(false);
  useEffect(() => {
    const activeEditor = editor;

    if (activeEditor === null) {
      return () => {
        void 0;
      };
    }

    const onFocus = () => {
      setIsFocused(true);
    };

    const onBlur = () => {
      setIsFocused(false);
    };

    activeEditor.on("focus", onFocus);
    activeEditor.on("blur", onBlur);

    return () => {
      activeEditor.off("focus", onFocus);
      activeEditor.off("blur", onBlur);
    };
  }, [editor]);

  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden rounded-lg border border-[#ddd] bg-white ${className}`}
    >
      {showToolbar ? (
        <div className="sticky top-0 z-10 flex shrink-0 flex-col border-b border-[#dfdfdf] bg-white">
          {/* Toolbar controls */}
          <div className={cn("flex flex-wrap items-center gap-2 p-2 pt-2")}>
            <EditorToolbar
              editor={editor}
              classes={{
                button: "hover:bg-[#f3f4f6] [&_svg]:h-5 [&_svg]:w-5 [&_svg]:text-[#111827]",
                buttonActive: "bg-[#e5e7eb]",
                divider: "h-6 w-px bg-[#e5e7eb]",
                select: "text-[#111827] hover:bg-[#f3f4f6]",
              }}
            />
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "relative min-h-0 flex-1 overflow-y-auto bg-[#fcfcfc]",
          hasFloatingBottom ? "pb-24" : undefined
        )}
      >
        <EditorContent
          editor={editor}
          className="h-full min-h-full [&_.ProseMirror]:h-full [&_.ProseMirror]:min-h-full"
        />

        {/* Custom placeholder overlay: hide when editor is focused */}
        {isEmpty && !isFocused ? (
          <div className="pointer-events-none absolute top-0 left-0 max-w-[calc(100%-32px)] p-4 font-inter leading-normal text-[#94a3b8] sm:max-w-[calc(100%-48px)] sm:p-6">
            <div className="mb-3 text-xl leading-[1.2] font-bold sm:mb-4 sm:text-[1.875rem]">
              Paste in your content and we&apos;ll tell you how easy it is to read.
            </div>
            <div className="text-sm leading-normal sm:text-base">
              Paste from clipboard, or just start typing.
            </div>
          </div>
        ) : null}
      </div>

      {hasFloatingBottom ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4">
          <div className="pointer-events-auto">{floatingBottom}</div>
        </div>
      ) : null}
    </div>
  );
};
