import { useRef } from "react";

import { useAppStore } from "../stores/appStore";
import { extractPlainTextFromHTML, getWords } from "../utils/textAnalysis";
import { DefaultViewDesktop } from "./default-view/DefaultViewDesktop";
import { DefaultViewMobile } from "./default-view/DefaultViewMobile";

export const DefaultView = () => {
  const { text, setText, analyse } = useAppStore();
  const editorRef = useRef<HTMLDivElement>(null);

  const plainText = extractPlainTextFromHTML(text, document);
  const wordCount = getWords(plainText).length;
  const isEmpty = wordCount === 0;

  const handleStartAnalysis = () => {
    analyse();
  };

  return (
    <>
      {/* Tablet and below: 3 sections within the view (hero, RTE, footer).
          The disclaimer banner is provided globally by `StickyBanner` above the view. */}
      <DefaultViewMobile
        text={text}
        isEmpty={isEmpty}
        editorRef={editorRef}
        onTextChange={setText}
        onStartAnalysis={handleStartAnalysis}
      />

      {/* Desktop (lg+): keep existing design */}
      <DefaultViewDesktop
        text={text}
        isEmpty={isEmpty}
        onTextChange={setText}
        onStartAnalysis={handleStartAnalysis}
      />
    </>
  );
};
