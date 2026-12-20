import type { RefObject } from "react";

import { Footer } from "../../components/Footer";
import { RichTextEditor } from "../../components/RichTextEditor";
import { DefaultViewMobileHero } from "./DefaultViewMobileHero";

interface DefaultViewMobileProps {
  text: string;
  isEmpty: boolean;
  editorRef: RefObject<HTMLDivElement | null>;
  onTextChange: (value: string) => void;
  onStartAnalysis: () => void;
}

export const DefaultViewMobile = ({
  text,
  isEmpty,
  editorRef,
  onTextChange,
  onStartAnalysis,
}: DefaultViewMobileProps) => (
  <div className="flex min-h-0 w-full flex-1 flex-col lg:hidden">
    <div className="flex min-h-0 flex-1 flex-col overflow-y-scroll border border-border-ui">
      <DefaultViewMobileHero isEmpty={isEmpty} editorRef={editorRef} onTextChange={onTextChange} />

      <div ref={editorRef} className="min-h-120 flex-1 bg-brand-hero p-6">
        <div className="h-full min-h-0">
          <RichTextEditor
            value={text}
            onChange={onTextChange}
            placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
            minHeight="100%"
            showToolbar={true}
            className="h-full min-h-0 rounded-[6px] border-0"
            floatingBottom={
              isEmpty ? null : (
                <button
                  type="button"
                  onClick={onStartAnalysis}
                  className="flex w-full cursor-pointer items-start justify-center gap-5 rounded-[6px] bg-brand-secondary px-6 py-2 text-[14px] font-medium text-white shadow-dropdown"
                >
                  Analyse this text →
                </button>
              )
            }
          />
        </div>
      </div>

      <div className="flex shrink-0 items-start justify-center gap-5 self-stretch rounded-none border-t border-border-subtle bg-surface-app px-6 py-3">
        <Footer />
      </div>
    </div>
  </div>
);
