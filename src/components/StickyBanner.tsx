import { Info } from "lucide-react";

export const StickyBanner = () => (
  <div className="sticky top-0 z-50 bg-[#2c492e] text-white py-2 px-3 sm:py-3 sm:px-6">
    <div className="max-w-[1400px] mx-auto flex items-center justify-center gap-1.5 sm:gap-2">
      <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      <p className="text-xs sm:text-[14px]">
        This is an experimental prototype for OGP's 2026{" "}
        <a
          href="https://www.hack.gov.sg"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:no-underline font-medium"
        >
          Hack for Public Good
        </a>
        .
      </p>
    </div>
  </div>
);
