import { RichTextEditor } from "../components/RichTextEditor";
import { useAppStore } from "../stores/appStore";

interface DefaultViewProps {
  demoText: string;
}

export const DefaultView = ({ demoText }: DefaultViewProps) => {
  const { text, setText, targetLevel, setTargetLevel } = useAppStore();

  return (
    <>
      {/* Left side: Editor */}
      <div className="col-span-7 flex flex-col h-full min-h-0">
        <RichTextEditor
          value={text}
          onChange={setText}
          placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
          minHeight="100%"
          showToolbar={true}
        />
      </div>

      {/* Right side: Target Audience Selector */}
      <div className="col-span-5 flex flex-col gap-5 overflow-y-auto h-full min-h-0">
        {/* Target Audience Selector */}
        <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 flex-shrink-0">
          <div className="mb-4">
            <h3 className="text-[20px] font-semibold text-[#333] mb-1">Who are you writing for?</h3>
            <p className="text-[14px] text-[#606060]">
              Tell us more about your target audience to get an accurate analysis.
            </p>
          </div>

          {/* Radio Options */}
          <div className="space-y-3">
            <label
              className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                targetLevel === "professionals"
                  ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                  : "bg-white border-[#cbd5e1]"
              }`}
            >
              <input
                type="radio"
                name="targetLevel"
                value="professionals"
                checked={targetLevel === "professionals"}
                onChange={() => setTargetLevel("professionals")}
                className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
              />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                  Professionals or Academia
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                  Reserved for technical writing that has a clear audience.
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                  You're writing for a population that can read at university graduate level.
                </p>
              </div>
            </label>

            <label
              className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                targetLevel === "general"
                  ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                  : "bg-white border-[#cbd5e1]"
              }`}
            >
              <input
                type="radio"
                name="targetLevel"
                value="general"
                checked={targetLevel === "general"}
                onChange={() => setTargetLevel("general")}
                className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
              />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                  General public
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                  Recommended for most public communications.
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                  This assumes a minimum reading level of a Secondary 1-2 student.
                </p>
              </div>
            </label>

            <label
              className={`radio-card flex items-start p-3 rounded-md border cursor-pointer ${
                targetLevel === "widest"
                  ? "radio-card-selected bg-[#ebf1eb] border-[#2c492e]"
                  : "bg-white border-[#cbd5e1]"
              }`}
            >
              <input
                type="radio"
                name="targetLevel"
                value="widest"
                checked={targetLevel === "widest"}
                onChange={() => setTargetLevel("widest")}
                className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] flex-shrink-0"
              />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#2c492e] leading-[20px] mb-1">
                  Widest reach
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px] mb-1">
                  Recommended for critical and essential service communications.
                </p>
                <p className="text-[12px] font-normal text-[#64748b] leading-[16px]">
                  You're aiming for near-universally accessible content. The content will be
                  assessed against Primary 6 reading levels.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Run Demo Button */}
        <button
          onClick={() => setText(demoText)}
          className="text-[13px] text-[#2c492e] underline hover:text-[#1f3321] transition-colors self-start cursor-pointer"
        >
          Run demo
        </button>
      </div>
    </>
  );
};
