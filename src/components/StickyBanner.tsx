import { Info } from "lucide-react";

export const StickyBanner = () => (
  <div className="sticky top-0 z-50 flex min-h-[48px] items-center bg-black p-3 text-white sm:px-6 sm:py-2">
    <div className="mx-auto flex max-w-[1400px] items-center justify-center gap-1.5 sm:gap-2">
      <Info className="size-3.5 shrink-0 sm:size-4" />
      <p className="text-[14px] leading-[20px]">
        This product is a limited release. It is available for use, but may change or be
        discontinued in the future.{" "}
        <a
          href="https://www.hack.gov.sg/about-hfpg/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline hover:no-underline"
          aria-label="Learn more about this limited release (opens in new tab)"
        >
          Learn more
        </a>
        .
      </p>
    </div>
  </div>
);
