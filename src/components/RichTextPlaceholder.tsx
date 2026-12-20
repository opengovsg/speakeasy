export const RichTextPlaceholder = () => (
  <div className="pointer-events-none absolute top-0 left-0 max-w-[calc(100%-32px)] p-4 font-inter leading-normal text-ink-placeholder sm:max-w-[calc(100%-48px)] sm:p-6">
    <div className="mb-3 text-xl leading-[1.2] font-bold sm:mb-4 sm:text-[1.875rem]">
      Paste in your content and we&apos;ll tell you how easy it is to read.
    </div>
    <div className="text-sm leading-normal sm:text-base">
      Paste from clipboard, or just start typing.
    </div>
  </div>
);
