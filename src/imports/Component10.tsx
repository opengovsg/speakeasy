import svgPaths from "./svg-7gl6s4rtoh";

function Frame() {
  return (
    <div className="content-stretch flex flex-[1_0_0] items-center min-h-px min-w-px relative">
      <p
        className="css-ew64yg font-['DM_Sans:SemiBold',sans-serif] font-semibold leading-[normal] relative shrink-0 text-[#333] text-[24px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Reading level
      </p>
    </div>
  );
}

function Frame1() {
  return (
    <div className="content-stretch flex gap-[257px] items-start relative shrink-0 w-full">
      <Frame />
    </div>
  );
}

function Frame4() {
  return (
    <div className="content-stretch flex gap-[4px] items-center leading-[normal] relative shrink-0 text-[14px] w-full">
      <p
        className="css-ew64yg font-['DM_Sans:Regular',sans-serif] font-normal relative shrink-0 text-[#606060]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Recommended reading level is Secondary 1-2.
      </p>
      <p
        className="css-ew64yg font-['DM_Sans:SemiBold',sans-serif] font-semibold relative shrink-0 text-[#2c492e]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Change target
      </p>
    </div>
  );
}

function Frame2() {
  return (
    <div className="content-stretch flex flex-col gap-[4px] items-start relative shrink-0 w-full">
      <Frame1 />
      <Frame4 />
    </div>
  );
}

function Frame3() {
  return (
    <div className="h-[118px] relative shrink-0 w-[239px]">
      <div className="absolute h-[98px] left-[14px] top-[10px] w-[205px]">
        <div className="absolute inset-[-6.12%_-2.93%]">
          <svg
            className="block size-full"
            fill="none"
            preserveAspectRatio="none"
            viewBox="0 0 217 110"
          >
            <path
              d={svgPaths.p2d990b00}
              id="Ellipse 1"
              stroke="url(#paint0_linear_118_922)"
              strokeLinecap="round"
              strokeWidth="12"
            />
            <defs>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id="paint0_linear_118_922"
                x1="211"
                x2="5.97631"
                y1="104"
                y2="100.321"
              >
                <stop stopColor="#2A7730" />
                <stop offset="0.5" stopColor="#FFE923" />
                <stop offset="1" stopColor="#D32F2F" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      <div className="absolute left-[65px] size-[26px] top-[5px]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 26 26">
          <circle
            cx="13"
            cy="13"
            fill="var(--fill-0, white)"
            id="Ellipse 4"
            r="10"
            stroke="var(--stroke-0, #ED9D28)"
            strokeWidth="6"
          />
        </svg>
      </div>
      <p
        className="absolute css-4hzbpn font-['DM_Sans:SemiBold',sans-serif] font-semibold leading-[normal] left-[116.5px] text-[#4f4d4d] text-[20px] text-center top-[56px] translate-x-[-50%] w-[127px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Secondary 3-4
      </p>
    </div>
  );
}

export default function Component() {
  return (
    <div className="bg-[#fdfdfd] relative rounded-[6px] size-full" data-name="Component 10">
      <div className="content-stretch flex flex-col gap-[24px] items-center justify-center overflow-clip p-[20px] relative rounded-[inherit] size-full">
        <Frame2 />
        <Frame3 />
      </div>
      <div
        aria-hidden="true"
        className="absolute border border-[#ddd] border-solid inset-0 pointer-events-none rounded-[6px]"
      />
    </div>
  );
}
