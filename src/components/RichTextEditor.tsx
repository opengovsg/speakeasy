import { useState, useRef, useEffect } from "react";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import DOMPurify from "dompurify";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  minHeight?: string;
  placeholder?: string;
  showToolbar?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  className = "",
  minHeight: _minHeight = "384px",
  placeholder: _placeholder = "Start typing...",
  showToolbar = true,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [_isFocused, setIsFocused] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);

  const escapeHtml = (unsafe: string): string => {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  // Check initial state
  useEffect(() => {
    checkIfEmpty();
  }, []);

  // Initialize content
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value;
      // Check if empty after setting content
      checkIfEmpty();
    }
  }, [value]);

  const checkIfEmpty = () => {
    if (!editorRef.current) {
      setIsEmpty(true);
      return;
    }
    const text = editorRef.current.textContent || "";
    setIsEmpty(text.trim().length === 0);
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      checkIfEmpty();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Handle Ctrl+A / Cmd+A to select all
    if ((e.ctrlKey || e.metaKey) && e.key === "a") {
      e.preventDefault();
      const selection = window.getSelection();
      const range = document.createRange();
      if (editorRef.current) {
        range.selectNodeContents(editorRef.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    // Trigger input event after a short delay to ensure DOM updates
    setTimeout(() => handleInput(), 10);
  };

  const formatBlock = (tag: string) => {
    document.execCommand("formatBlock", false, tag);
    editorRef.current?.focus();
    setTimeout(() => handleInput(), 10);
  };

  const insertList = (ordered: boolean) => {
    const command = ordered ? "insertOrderedList" : "insertUnorderedList";
    document.execCommand(command, false);
    editorRef.current?.focus();
    setTimeout(() => handleInput(), 10);
  };

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const handleInput = () => {
      onChange(editor.innerHTML);
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();

      // Get HTML from clipboard first, fallback to plain text
      let html = e.clipboardData?.getData("text/html") || "";
      const plainText = e.clipboardData?.getData("text/plain") || "";

      // If we have HTML, clean it to remove inline styles but keep structure
      if (html) {
        // Create a temporary div to parse the HTML
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = DOMPurify.sanitize(html);

        // Function to clean a node recursively
        const cleanNode = (node: Node): Node | null => {
          if (node.nodeType === Node.TEXT_NODE) {
            return node.cloneNode(true);
          }

          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as HTMLElement;
            const tagName = element.tagName.toLowerCase();

            // Keep only these structural tags
            const allowedTags = [
              "h1",
              "h2",
              "h3",
              "p",
              "ul",
              "ol",
              "li",
              "strong",
              "em",
              "b",
              "i",
              "br",
            ];

            if (!allowedTags.includes(tagName)) {
              // For disallowed tags, just process their children
              const fragment = document.createDocumentFragment();
              Array.from(element.childNodes).forEach((child) => {
                const cleaned = cleanNode(child);
                if (cleaned) fragment.appendChild(cleaned);
              });
              return fragment;
            }

            // Create new element without attributes
            const newElement = document.createElement(tagName);

            // Process children
            Array.from(element.childNodes).forEach((child) => {
              const cleaned = cleanNode(child);
              if (cleaned) newElement.appendChild(cleaned);
            });

            return newElement;
          }

          return null;
        };

        // Clean all nodes
        const cleaned = document.createDocumentFragment();
        Array.from(tempDiv.childNodes).forEach((child) => {
          const cleanedNode = cleanNode(child);
          if (cleanedNode) cleaned.appendChild(cleanedNode);
        });

        // Convert fragment back to HTML
        const cleanedDiv = document.createElement("div");
        cleanedDiv.appendChild(cleaned);
        html = cleanedDiv.innerHTML;

        // Insert the cleaned HTML
        document.execCommand("insertHTML", false, html);
      } else {
        // If no HTML, escape text, convert newlines to <br> tags and insert as HTML
        const safeText = escapeHtml(plainText);
        const htmlText = safeText.replace(/\n/g, "<br>");
        document.execCommand("insertHTML", false, htmlText);
      }
    };

    editor.addEventListener("input", handleInput);
    editor.addEventListener("paste", handlePaste);

    return () => {
      editor.removeEventListener("input", handleInput);
      editor.removeEventListener("paste", handlePaste);
    };
  }, [onChange]);

  return (
    <div
      className={`border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full ${className}`}
    >
      {showToolbar && (
        <div className="sticky top-0 z-10 flex items-center gap-2 p-2 bg-[#2a2e2a] border-b border-[#dfdfdf] flex-shrink-0">
          {/* Text style dropdown */}
          <select
            onChange={(e) => formatBlock(e.target.value)}
            className="px-2 py-1 bg-transparent text-[#f4f4f4] text-sm rounded hover:bg-[#3a3e3a] border-none focus:outline-none cursor-pointer"
            defaultValue="p"
          >
            <option value="p">Normal text</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
          </select>

          <div className="w-px h-6 bg-[#ededed]" />

          <button
            type="button"
            onClick={() => execCommand("bold")}
            className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
            title="Bold"
          >
            <Bold className="w-5 h-5 text-[#f4f4f4]" />
          </button>
          <button
            type="button"
            onClick={() => execCommand("italic")}
            className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
            title="Italic"
          >
            <Italic className="w-5 h-5 text-[#f4f4f4]" />
          </button>

          <div className="w-px h-6 bg-[#ededed]" />

          <button
            type="button"
            onClick={() => insertList(false)}
            className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
            title="Bullet List"
          >
            <List className="w-5 h-5 text-[#f4f4f4]" />
          </button>
          <button
            type="button"
            onClick={() => insertList(true)}
            className="p-1 hover:bg-[#3a3e3a] rounded transition-colors"
            title="Numbered List"
          >
            <ListOrdered className="w-5 h-5 text-[#f4f4f4]" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#fcfcfc] relative min-h-0">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className="p-6 focus:outline-none prose prose-slate max-w-none min-h-full"
          style={{ fontFamily: "Inter, sans-serif" }}
          suppressContentEditableWarning
        />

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

      <style>{`
        [contenteditable][data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: #94a3b8;
          pointer-events: none;
          position: absolute;
          white-space: pre-wrap;
          word-wrap: break-word;
          max-width: calc(100% - 48px);
        }
        
        [contenteditable][data-placeholder]:empty:first-line {
          font-size: 1.875rem;
          font-weight: 700;
          line-height: 1.2;
        }
        
        [contenteditable] h1 {
          font-size: 1.875rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          line-height: 1.2;
        }
        
        [contenteditable] h1:first-child {
          margin-top: 0;
        }
        
        [contenteditable] h2 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        
        [contenteditable] h2:first-child {
          margin-top: 0;
        }
        
        [contenteditable] h3 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          line-height: 1.4;
        }
        
        [contenteditable] h3:first-child {
          margin-top: 0;
        }
        
        [contenteditable] p {
          margin-bottom: 1rem;
          line-height: 1.7;
        }
        
        [contenteditable] ul,
        [contenteditable] ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        
        [contenteditable] ul {
          list-style-type: disc;
        }
        
        [contenteditable] ol {
          list-style-type: decimal;
        }
        
        [contenteditable] li {
          margin-bottom: 0.5rem;
          line-height: 1.6;
          display: list-item;
        }
        
        [contenteditable] strong {
          font-weight: 600;
        }
        
        [contenteditable] em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
