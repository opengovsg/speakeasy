function Frame() {
  return (
    <div className="content-stretch flex flex-[1_0_0] items-center min-h-px min-w-px relative">
      <p
        className="css-ew64yg font-['DM_Sans:SemiBold',sans-serif] font-semibold leading-[normal] relative shrink-0 text-[#333] text-[24px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Jargons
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

function Frame2() {
  return (
    <div className="content-stretch flex flex-col gap-[4px] items-start relative shrink-0 w-full">
      <Frame1 />
      <p
        className="css-4hzbpn font-['DM_Sans:Regular',sans-serif] font-normal leading-[normal] relative shrink-0 text-[#606060] text-[14px] w-full"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Technical, complex words are difficult to understand. Consider replacing them or explaining
        what they mean.
      </p>
    </div>
  );
}

function Frame3() {
  return (
    <div className="bg-[#ddebde] content-stretch flex items-center justify-center px-[12px] py-[8px] relative rounded-[4px] shrink-0">
      <p
        className="css-ew64yg font-['DM_Sans:Regular',sans-serif] font-normal leading-[normal] relative shrink-0 text-[#2c492e] text-[14px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        paradigm
      </p>
    </div>
  );
}

function Frame4() {
  return (
    <div className="bg-[#ddebde] content-stretch flex items-center justify-center px-[12px] py-[8px] relative rounded-[4px] shrink-0">
      <p
        className="css-ew64yg font-['DM_Sans:Regular',sans-serif] font-normal leading-[normal] relative shrink-0 text-[#2c492e] text-[14px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        means-tested
      </p>
    </div>
  );
}

function Frame5() {
  return (
    <div className="bg-[#ddebde] content-stretch flex items-center justify-center px-[12px] py-[8px] relative rounded-[4px] shrink-0">
      <p
        className="css-ew64yg font-['DM_Sans:Regular',sans-serif] font-normal leading-[normal] relative shrink-0 text-[#2c492e] text-[14px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        jurisdiction
      </p>
    </div>
  );
}

function Frame6() {
  return (
    <div className="bg-[#ddebde] content-stretch flex items-center justify-center px-[12px] py-[8px] relative rounded-[4px] shrink-0">
      <p
        className="css-ew64yg font-['DM_Sans:Regular',sans-serif] font-normal leading-[normal] relative shrink-0 text-[#2c492e] text-[14px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Members of Public
      </p>
    </div>
  );
}

function Frame7() {
  return (
    <div className="content-center flex flex-wrap gap-[8px] items-center relative shrink-0 w-full">
      <Frame3 />
      <Frame4 />
      <Frame5 />
      <Frame6 />
    </div>
  );
}

export default function Component() {
  return (
    <div className="bg-[#fdfdfd] relative rounded-[6px] size-full" data-name="Component 11">
      <div className="content-stretch flex flex-col gap-[20px] items-center justify-center overflow-clip p-[20px] relative rounded-[inherit] size-full">
        <Frame2 />
        <Frame7 />
      </div>
      <div
        aria-hidden="true"
        className="absolute border border-[#ddd] border-solid inset-0 pointer-events-none rounded-[6px]"
      />
    </div>
  );
}
