import { EditorContent } from "@tiptap/react";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import { useBaseEditor } from "../hooks/useBaseEditor";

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

  // Check both editor state and value prop to handle external content updates
  const hasTextContent = value.replace(/<[^>]*>/g, "").trim().length > 0;
  // Check for structural content like lists (even if they have no text yet)
  const hasStructuralContent = /<(ul|ol|li|h[1-6])\b/.test(value);
  const isEmpty = !hasTextContent && !hasStructuralContent && (editor?.isEmpty ?? true);

  return (
    <div
      className={`border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full ${className}`}
    >
      {showToolbar && (
        <div className="sticky top-0 z-10 flex items-center gap-2 p-2 bg-[#2a2e2a] border-b border-[#dfdfdf] shrink-0">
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
      )}

      <div className="flex-1 overflow-y-auto bg-[#fcfcfc] relative min-h-0">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Custom placeholder overlay */}
        {isEmpty && (
          <div
            className="absolute top-0 left-0 p-6 pointer-events-none text-[#94a3b8]"
            style={{
              fontFamily: "Inter, sans-serif",
              maxWidth: "calc(100% - 48px)",
            }}
          >
            <div className="text-[1.875rem] font-bold leading-[1.2] mb-4">
              Paste in your content and we'll tell you how easy it is to read.
            </div>
            <div className="text-base">Paste from clipboard, or just start typing.</div>
          </div>
        )}
      </div>
    </div>
  );
};
