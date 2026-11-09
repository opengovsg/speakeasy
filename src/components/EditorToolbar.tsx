import type { Editor } from "@tiptap/react";
import { Bold, Italic, List, ListOrdered } from "lucide-react";

import { cn } from "../lib/cn";
import {
  applyBlockFormat,
  BLOCK_TAGS,
  getBlockFormatFromEditor,
  getBlockOptionLabel,
} from "../lib/editorBlockFormat";

interface EditorToolbarClasses {
  select?: string;
  selectOption?: string;
  divider?: string;
  button?: string;
  buttonActive?: string;
}

const EMPTY_TOOLBAR_CLASSES: EditorToolbarClasses = {};

const defaultClasses: EditorToolbarClasses = {
  button: "cursor-pointer touch-manipulation rounded p-1 transition-colors",
  buttonActive: "",
  divider: "h-6 w-px",
  select: "cursor-pointer rounded border-0 bg-transparent px-2 py-1 text-sm focus:outline-none",
};

interface EditorToolbarProps {
  editor: Editor | null;
  /** Styling only; structure and behavior are fixed. */
  classes?: EditorToolbarClasses;
  /** Hide the block format select (paragraph/headings). */
  showBlockFormat?: boolean;
}

/**
 * Shared toolbar controls for the rich text editor: block format (p/h1/h2/h3),
 * bold, italic, bullet list, ordered list. Styling is passed via `classes`;
 * both DefaultView (dark) and AnalyzedView (light) use this with different styles.
 */
export const EditorToolbar = ({
  editor,
  classes: custom = EMPTY_TOOLBAR_CLASSES,
  showBlockFormat = true,
}: EditorToolbarProps) => {
  const blockValue = getBlockFormatFromEditor(editor);
  const selectClassName = cn(defaultClasses.select, custom.select);
  const dividerClassName = cn(defaultClasses.divider, custom.divider);
  const buttonClassName = cn(defaultClasses.button, custom.button);
  const buttonActiveClassName = cn(defaultClasses.buttonActive, custom.buttonActive);
  const selectOptionClassName = custom.selectOption;

  return (
    <>
      {showBlockFormat ? (
        <>
          <select
            aria-label="Block format"
            value={blockValue}
            onChange={(e) => {
              const val = e.target.value;
              const tag = BLOCK_TAGS.find((blockTag) => blockTag === val);

              if (tag !== undefined) {
                applyBlockFormat(editor, tag);
              }
            }}
            className={selectClassName}
          >
            {BLOCK_TAGS.map((tag) => (
              <option key={tag} value={tag} className={selectOptionClassName}>
                {getBlockOptionLabel(tag)}
              </option>
            ))}
          </select>
          <div className={dividerClassName} aria-hidden />
        </>
      ) : null}
      <button
        type="button"
        onClick={() => {
          void editor?.chain().focus().toggleBold().run();
        }}
        className={cn(buttonClassName, editor?.isActive("bold") === true && buttonActiveClassName)}
        title="Bold"
      >
        <Bold className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => {
          void editor?.chain().focus().toggleItalic().run();
        }}
        className={cn(
          buttonClassName,
          editor?.isActive("italic") === true && buttonActiveClassName
        )}
        title="Italic"
      >
        <Italic className="h-4 w-4" />
      </button>
      <div className={dividerClassName} aria-hidden />
      <button
        type="button"
        onClick={() => {
          void editor?.chain().focus().toggleBulletList().run();
        }}
        className={cn(
          buttonClassName,
          editor?.isActive("bulletList") === true && buttonActiveClassName
        )}
        title="Bullet List"
      >
        <List className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => {
          void editor?.chain().focus().toggleOrderedList().run();
        }}
        className={cn(
          buttonClassName,
          editor?.isActive("orderedList") === true && buttonActiveClassName
        )}
        title="Numbered List"
      >
        <ListOrdered className="h-4 w-4" />
      </button>
    </>
  );
};
