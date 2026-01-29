import imgRectangle from "figma:asset/e18e45fef349f1b2b1dab47f4889f753259eaee6.png";

function LoadingBar() {
  return (
    <div className="h-[11px] relative shrink-0 w-full" data-name="Loading bar">
      <div className="absolute bg-[#dfdfdf] h-[11px] left-0 rounded-[12px] top-0 w-[450px]" />
      <div className="absolute bg-[#2c492e] h-[11px] left-0 rounded-[12px] top-0 w-[308px]" />
    </div>
  );
}

function Frame() {
  return (
    <div className="content-stretch flex flex-col font-['DM_Sans:Medium',sans-serif] font-medium gap-[12px] items-center leading-[normal] relative shrink-0 text-[16px] text-center w-full">
      <p
        className="css-4hzbpn relative shrink-0 text-[#333] w-full"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Submitting dangling modifiers to the lost and found
      </p>
      <p
        className="css-4hzbpn relative shrink-0 text-[rgba(51,51,51,0.5)] w-full"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Facilitating subject-verb agreement
      </p>
      <p
        className="css-4hzbpn relative shrink-0 text-[rgba(51,51,51,0.2)] w-full"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Decrypting acronyms with a private key
      </p>
    </div>
  );
}

function Frame2() {
  return (
    <div className="absolute content-stretch flex flex-col gap-[27px] items-center left-[495px] top-[336px] w-[450px]">
      <div className="h-[81px] relative shrink-0 w-[85px]" data-name="Rectangle">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <img
            alt=""
            className="absolute h-[413.42%] left-[-47.65%] max-w-none top-[-191.9%] w-[541.18%]"
            src={imgRectangle}
          />
        </div>
      </div>
      <LoadingBar />
      <Frame />
    </div>
  );
}

export default function Frame1() {
  return (
    <div className="backdrop-blur-[4px] bg-[rgba(242,244,241,0.6)] relative size-full">
      <Frame2 />
    </div>
  );
}
