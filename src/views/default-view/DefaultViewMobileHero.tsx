import type { RefObject } from "react";

import { DEMO_TEXT } from "../../constants/demoContent";

interface DefaultViewMobileHeroProps {
  isEmpty: boolean;
  editorRef: RefObject<HTMLDivElement | null>;
  onTextChange: (value: string) => void;
}

export const DefaultViewMobileHero = ({
  isEmpty,
  editorRef,
  onTextChange,
}: DefaultViewMobileHeroProps) => (
  <div className="shrink-0 bg-surface-elevated p-6">
    <div className="flex flex-col gap-5">
      <div
        className="text-[20px] leading-[20px] text-ink"
        style={{ fontFamily: "Instrument Serif" }}
      >
        SpeakEasy
      </div>

      <h1
        className="text-[40px] leading-[40px] text-ink"
        style={{ fontFamily: "Instrument Serif" }}
      >
        Make your government writing readable.
      </h1>

      <div className="grid grid-cols-2 gap-6 text-ink-dim">
        <p className="text-[12px] leading-[18px] font-medium">
          ✷ Understand your writing’s reading level to comply with Digital Service Standards (DSS).
        </p>
        <p className="text-[12px] leading-[18px] font-medium">
          ✷ Get an improved version that follows Web Content Accessibility Guidelines (WCAG).
        </p>
      </div>

      {isEmpty ? (
        <button
          type="button"
          onClick={() => {
            onTextChange(DEMO_TEXT);
            editorRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-[10px] rounded-[6px] bg-brand-secondary px-4 py-[10px] text-[14px] font-medium text-white transition-colors hover:bg-brand-dark"
        >
          Try with sample text
        </button>
      ) : null}
    </div>
  </div>
);
