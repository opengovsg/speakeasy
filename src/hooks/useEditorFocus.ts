import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";

export const useEditorFocus = (editor: Editor) => {
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const onFocus = () => {
      setIsFocused(true);
    };

    const onBlur = () => {
      setIsFocused(false);
    };

    editor.on("focus", onFocus);
    editor.on("blur", onBlur);

    return () => {
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);

  return isFocused;
};
