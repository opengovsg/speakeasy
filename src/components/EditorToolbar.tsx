import type { Editor } from "@tiptap/react";
import { Bold, Italic, List, ListOrdered } from "lucide-react";

import { cn } from "../lib/cn";
import { EditorBlockFormatSelect } from "./EditorBlockFormatSelect";
import { EditorToolbarButton } from "./EditorToolbarButton";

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
  const selectClassName = cn(defaultClasses.select, custom.select);
  const dividerClassName = cn(defaultClasses.divider, custom.divider);
  const buttonClassName = cn(defaultClasses.button, custom.button);
  const buttonActiveClassName = cn(defaultClasses.buttonActive, custom.buttonActive);

  return (
    <>
      {showBlockFormat ? (
        <>
          <EditorBlockFormatSelect
            editor={editor}
            selectClassName={selectClassName}
            selectOptionClassName={custom.selectOption}
          />
          <div className={dividerClassName} aria-hidden />
        </>
      ) : null}
      <EditorToolbarButton
        editor={editor}
        mark="bold"
        title="Bold"
        icon={Bold}
        buttonClassName={buttonClassName}
        buttonActiveClassName={buttonActiveClassName}
        onClick={() => {
          void editor?.chain().focus().toggleBold().run();
        }}
      />
      <EditorToolbarButton
        editor={editor}
        mark="italic"
        title="Italic"
        icon={Italic}
        buttonClassName={buttonClassName}
        buttonActiveClassName={buttonActiveClassName}
        onClick={() => {
          void editor?.chain().focus().toggleItalic().run();
        }}
      />
      <div className={dividerClassName} aria-hidden />
      <EditorToolbarButton
        editor={editor}
        mark="bulletList"
        title="Bullet List"
        icon={List}
        buttonClassName={buttonClassName}
        buttonActiveClassName={buttonActiveClassName}
        onClick={() => {
          void editor?.chain().focus().toggleBulletList().run();
        }}
      />
      <EditorToolbarButton
        editor={editor}
        mark="orderedList"
        title="Numbered List"
        icon={ListOrdered}
        buttonClassName={buttonClassName}
        buttonActiveClassName={buttonActiveClassName}
        onClick={() => {
          void editor?.chain().focus().toggleOrderedList().run();
        }}
      />
    </>
  );
};
