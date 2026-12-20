import type { Editor } from "@tiptap/react";

import {
  applyBlockFormat,
  BLOCK_TAGS,
  getBlockFormatFromEditor,
  getBlockOptionLabel,
} from "../lib/editorBlockFormat";

interface EditorBlockFormatSelectProps {
  editor: Editor | null;
  selectClassName: string;
  selectOptionClassName?: string;
}

export const EditorBlockFormatSelect = ({
  editor,
  selectClassName,
  selectOptionClassName,
}: EditorBlockFormatSelectProps) => {
  const blockValue = getBlockFormatFromEditor(editor);

  return (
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
  );
};
