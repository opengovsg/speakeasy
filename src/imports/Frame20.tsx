import svgPaths from "./svg-z3q3ik7v7p";

function Content() {
  return (
    <div
      className="content-stretch flex flex-[1_0_0] flex-col font-['DM_Sans:Regular',sans-serif] font-normal gap-[4px] items-start min-h-px min-w-px relative"
      data-name="Content"
    >
      <p
        className="css-ew64yg leading-[28px] relative shrink-0 text-[#2c492e] text-[24px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Who are you writing for?
      </p>
      <p
        className="css-ew64yg leading-[20px] relative shrink-0 text-[#64748b] text-[14px]"
        style={{ fontVariationSettings: "'opsz' 14" }}
      >
        Tell us more about your target audience to get an accurate analysis.
      </p>
    </div>
  );
}

function Frame6() {
  return (
    <div className="content-stretch flex items-start relative shrink-0 w-full">
      <Content />
    </div>
  );
}

function InputSmall() {
  return (
    <div
      className="bg-white flex-[1_0_0] min-h-px min-w-px relative rounded-[6px] w-full"
      data-name="input/small"
    >
      <div
        aria-hidden="true"
        className="absolute border border-[#cbd5e1] border-solid inset-[-1px] pointer-events-none rounded-[7px]"
      />
      <div className="content-stretch flex flex-col font-['DM_Sans:Regular',sans-serif] font-normal gap-[4px] items-start px-[12px] py-[8px] relative size-full">
        <p
          className="css-ew64yg leading-[24px] relative shrink-0 text-[#2c492e] text-[14px]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          Professionals
        </p>
        <div
          className="leading-[16px] min-w-full relative shrink-0 text-[#64748b] text-[12px] w-[min-content]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          <p className="css-4hzbpn mb-0">
            Reserved for technical writing that has a clear audience.
          </p>
          <p className="css-4hzbpn mb-0">&nbsp;</p>
          <p className="css-4hzbpn">
            You’re writing for a population that can read at university graduate level.
          </p>
        </div>
      </div>
    </div>
  );
}

function Frame() {
  return (
    <div className="content-stretch flex flex-[1_0_0] flex-col h-full items-start min-h-px min-w-px relative">
      <InputSmall />
    </div>
  );
}

function InputSmall1() {
  return (
    <div
      className="bg-[#ebf1eb] flex-[1_0_0] min-h-px min-w-px relative rounded-[6px] w-full"
      data-name="input/small"
    >
      <div
        aria-hidden="true"
        className="absolute border border-[#2c492e] border-solid inset-[-1px] pointer-events-none rounded-[7px]"
      />
      <div className="content-stretch flex flex-col font-['DM_Sans:Regular',sans-serif] font-normal gap-[4px] items-start px-[12px] py-[8px] relative size-full">
        <p
          className="css-ew64yg leading-[24px] relative shrink-0 text-[#2c492e] text-[14px]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          General public
        </p>
        <div
          className="leading-[16px] min-w-full relative shrink-0 text-[#64748b] text-[12px] w-[min-content]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          <p className="css-4hzbpn mb-0">Recommended for most public communications.</p>
          <p className="css-4hzbpn mb-0">&nbsp;</p>
          <p className="css-4hzbpn">
            This assumes a minimum reading level of a Secondary 1-2 student.
          </p>
        </div>
      </div>
    </div>
  );
}

function Check() {
  return (
    <div className="absolute left-[345px] size-[20px] top-[25px]" data-name="Check">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 20">
        <g id="Check">
          <path d={svgPaths.p33bb9300} fill="var(--fill-0, #606060)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Frame2() {
  return (
    <div className="content-stretch flex flex-[1_0_0] flex-col gap-[16px] items-start justify-center min-h-px min-w-px relative w-full">
      <InputSmall1 />
      <Check />
    </div>
  );
}

function Inputs() {
  return (
    <div
      className="content-stretch flex flex-[1_0_0] flex-col h-full items-start min-h-px min-w-px relative"
      data-name="inputs"
    >
      <Frame2 />
    </div>
  );
}

function InputSmall2() {
  return (
    <div
      className="bg-white flex-[1_0_0] min-h-px min-w-px relative rounded-[6px] w-full"
      data-name="input/small"
    >
      <div
        aria-hidden="true"
        className="absolute border border-[#cbd5e1] border-solid inset-[-1px] pointer-events-none rounded-[7px]"
      />
      <div className="content-stretch flex flex-col font-['DM_Sans:Regular',sans-serif] font-normal gap-[4px] items-start px-[12px] py-[8px] relative size-full">
        <p
          className="css-ew64yg leading-[24px] relative shrink-0 text-[#2c492e] text-[14px]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          Widest reach
        </p>
        <div
          className="leading-[16px] min-w-full relative shrink-0 text-[#64748b] text-[12px] w-[min-content]"
          style={{ fontVariationSettings: "'opsz' 14" }}
        >
          <p className="css-4hzbpn mb-0">
            Recommended for critical and essential service communications.
          </p>
          <p className="css-4hzbpn mb-0">&nbsp;</p>
          <p className="css-4hzbpn">
            You’re aiming for near-universally accessible content. The content will be assessed
            against Primary 6 reading levels.
          </p>
        </div>
      </div>
    </div>
  );
}

function Frame1() {
  return (
    <div className="content-stretch flex flex-[1_0_0] flex-col h-full items-start justify-center min-h-px min-w-px relative">
      <InputSmall2 />
    </div>
  );
}

function Frame5() {
  return (
    <div className="content-stretch flex flex-[1_0_0] gap-[20px] items-start min-h-px min-w-px relative w-[594px]">
      <Frame />
      <Inputs />
      <Frame1 />
    </div>
  );
}

function Frame3() {
  return (
    <div className="content-stretch flex flex-[1_0_0] flex-col gap-[24px] items-start min-h-px min-w-px relative">
      <Frame6 />
      <Frame5 />
    </div>
  );
}

function Button() {
  return (
    <div
      className="bg-[#2c492e] flex-[1_0_0] min-h-px min-w-px relative rounded-[6px]"
      data-name="button"
    >
      <div className="flex flex-row items-center justify-center size-full">
        <div className="content-stretch flex items-center justify-center px-[16px] py-[8px] relative w-full">
          <p className="css-ew64yg font-['Inter:Medium',sans-serif] font-medium leading-[24px] not-italic relative shrink-0 text-[14px] text-white">
            Save changes
          </p>
        </div>
      </div>
    </div>
  );
}

function ButtonSection() {
  return (
    <div
      className="content-stretch flex items-center relative shrink-0 w-full"
      data-name="button section"
    >
      <Button />
    </div>
  );
}

function Dialog() {
  return (
    <div
      className="absolute bg-white content-stretch flex flex-col gap-[24px] h-[380px] items-start left-1/2 p-[24px] rounded-[8px] top-1/2 translate-x-[-50%] translate-y-[-50%]"
      data-name="dialog"
    >
      <div
        aria-hidden="true"
        className="absolute border border-[#cbd5e1] border-solid inset-0 pointer-events-none rounded-[8px] shadow-[0px_0px_4px_2px_#d6deda]"
      />
      <Frame3 />
      <ButtonSection />
    </div>
  );
}

export default function Frame4() {
  return (
    <div className="backdrop-blur-[4px] bg-[rgba(242,244,241,0.4)] relative size-full">
      <Dialog />
    </div>
  );
}
