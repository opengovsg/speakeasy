import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent } from "@tiptap/react";
import { Bold, Italic, ChevronDown, ChevronUp, List, ListOrdered } from "lucide-react";
import sanitizeHtml from "sanitize-html";
import { useBoolean } from "usehooks-ts";

import { useBaseEditor } from "../hooks/useBaseEditor";
import { cn } from "../lib/cn";

const BLOCK_TAGS = ["p", "h1", "h2", "h3"] as const;

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  placeholder?: string;
  showToolbar?: boolean;
}

export const RichTextEditor = ({
  value,
  onChange,
  className = "",
  minHeight: _minHeight = "384px",
  placeholder: _placeholder = "Start typing...",
  showToolbar = true,
}: RichTextEditorProps) => {
  const editor = useBaseEditor({
    content: value,
    extensions: [
      Placeholder.configure({
        placeholder: () => "",
        showOnlyWhenEditable: true,
      }),
    ],
    onUpdate: (editor) => {
      onChange(editor.getHTML());
    },
  });

  // Check both editor state and value prop to handle external content updates (matches appStore)
  const hasTextContent =
    sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;
  // Check for structural content like lists (even if they have no text yet)
  const hasStructuralContent = /<(ul|ol|li|h[1-6])\b/.test(value);
  const isEmpty = !hasTextContent && !hasStructuralContent && (editor?.isEmpty ?? true);

  const { value: toolbarCollapsed, toggle: toggleToolbar } = useBoolean(true);

  return (
    <div
      className={`border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full ${className}`}
    >
      {showToolbar && (
        <div className="sticky top-0 z-10 flex flex-col bg-[#2a2e2a] border-b border-[#dfdfdf] shrink-0">
          {/* Mobile only: collapsible toggle */}
          <button
            type="button"
            onClick={toggleToolbar}
            className="flex lg:hidden items-center justify-between gap-2 w-full min-h-9 px-2 py-2 text-left hover:bg-[#3a3e3a] transition-colors cursor-pointer text-[#f4f4f4] text-sm leading-5"
            aria-expanded={!toolbarCollapsed}
            aria-label={
              toolbarCollapsed ? "Expand formatting toolbar" : "Collapse formatting toolbar"
            }
          >
            <span className="leading-5 pl-3">Format</span>
            {toolbarCollapsed ? (
              <ChevronDown className="w-5 h-5 shrink-0" />
            ) : (
              <ChevronUp className="w-5 h-5 shrink-0" />
            )}
          </button>
          {/* Toolbar controls: on mobile/tablet collapse when toolbarCollapsed; on desktop (lg+) always visible */}
          <div
            className={cn(
              "flex items-center gap-2 p-2 pt-0 flex-wrap lg:pt-2",
              toolbarCollapsed && "hidden lg:flex",
            )}
          >
            {/* Text style dropdown */}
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
              className="px-2 py-1 bg-transparent text-[#f4f4f4] text-sm rounded hover:bg-[#3a3e3a] border-none focus:outline-none cursor-pointer"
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

            <div className="w-px h-6 bg-[#ededed]" />

            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors cursor-pointer ${
                editor?.isActive("bold") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Bold"
            >
              <Bold className="w-5 h-5 text-[#f4f4f4]" />
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors cursor-pointer ${
                editor?.isActive("italic") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Italic"
            >
              <Italic className="w-5 h-5 text-[#f4f4f4]" />
            </button>

            <div className="w-px h-6 bg-[#ededed]" />

            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors cursor-pointer ${
                editor?.isActive("bulletList") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Bullet List"
            >
              <List className="w-5 h-5 text-[#f4f4f4]" />
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className={`p-1 hover:bg-[#3a3e3a] rounded transition-colors cursor-pointer ${
                editor?.isActive("orderedList") ? "bg-[#3a3e3a]" : ""
              }`}
              title="Numbered List"
            >
              <ListOrdered className="w-5 h-5 text-[#f4f4f4]" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#fcfcfc] relative min-h-0">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Custom placeholder overlay */}
        {isEmpty && (
          <div className="absolute top-0 left-0 p-4 sm:p-6 pointer-events-none text-[#94a3b8] font-inter max-w-[calc(100%-32px)] sm:max-w-[calc(100%-48px)] leading-[1.5]">
            <div className="text-xl sm:text-[1.875rem] font-bold leading-[1.2] mb-3 sm:mb-4">
              Paste in your content and we'll tell you how easy it is to read.
            </div>
            <div className="text-sm sm:text-base leading-[1.5]">
              Paste from clipboard, or just start typing.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
