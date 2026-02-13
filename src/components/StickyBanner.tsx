import { Info } from "lucide-react";

export const StickyBanner = () => (
  <div className="sticky top-0 z-50 bg-[#000000] text-white min-h-[48px] py-3 sm:py-2 px-3 sm:px-6 flex items-center">
    <div className="max-w-[1400px] mx-auto flex items-center justify-center gap-1.5 sm:gap-2">
      <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      <p className="text-[14px] leading-[20px]">
        This is a prototype, available for testing and feedback purposes only. It may change or be
        discontinued without notice.{" "}
        <a
          href="https://www.hack.gov.sg/about-hfpg/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:no-underline font-medium"
        >
          Learn more
        </a>
        .
      </p>
    </div>
  </div>
);
