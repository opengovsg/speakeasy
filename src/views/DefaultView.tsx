import { RichTextEditor } from "../components/RichTextEditor";
import { useAppStore } from "../stores/appStore";
import { cn } from "../lib/cn";

const DEMO_TEXT = `<h1>Loss of Singapore passport</h1>
<p>Information on what to do if you have lost your passport while travelling in Japan, and applying for a Document of Identity for urgent return to Singapore.</p>

<p>Singaporean travellers who have lost their passport should visit <a href="https://www.ica.gov.sg" target="_blank" rel="noopener noreferrer">ICA's website</a> to (i) report the loss of their Singapore passport; and (ii) apply for a temporary travel document known as a Document of Identity (DOI) to facilitate their return home.</p>

<p>When reporting the loss of the passport, <strong>please indicate "Japan" as the location of loss</strong> and proceed to make online payment of SGD15 (or JPY1,900) for the DOI. Once the application for the DOI is approved, ICA will send the DOI via PDF format to the Singaporean's designated email.</p>

<p>The DOI must be <strong>printed in colour and presented as a physical copy</strong> to the Japanese immigration authorities for exit from the country.</p>

<p>Please note that the DOI is for one-way travel to Singapore only, and needs to be surrendered to the Immigration Officer upon return. A new passport needs to be applied at ICA for replacement. <strong>The passport which was reported lost would be cancelled with immediate effect</strong> and cannot be used for travel even if it is recovered subsequently. Should you recover your lost passport, you must surrender it to ICA or the Embassy personally within 14 days.</p>

<p>If you are not able to access the MyICA e-Services portal with your SingPass or if you face issues with the application process, please contact the Embassy.</p>`;

export const DefaultView = () => {
  const {
    text,
    setText,
    targetLevel,
    setTargetLevel,
    getHasTextContent,
    analyseText,
    setViewStep,
  } = useAppStore();
  const hasTextContent = getHasTextContent();

  const handleStartAnalysis = () => {
    analyseText();
    setViewStep("analyzed");
  };

  return (
    <div className="flex-1 w-full mx-auto flex flex-col p-6 max-w-[1280px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[28px] font-semibold text-[#333]">SpeakEasy</h1>
          <p className="text-[13px] text-[#606060] mt-1">
            Please do not input any sensitive or confidential information.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleStartAnalysis}
            disabled={!hasTextContent}
            className={cn(
              "px-4 py-2 text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e]",
              hasTextContent ? "cursor-pointer" : "opacity-50 cursor-not-allowed",
            )}
          >
            Start analysis
          </button>
        </div>
      </div>

      {/* Content grid */}
      <div className="grid grid-cols-12 gap-5 flex-1 h-[calc(100vh-222px)] min-h-0">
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
          <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-5 shrink-0">
            <div className="mb-4">
              <h3 className="text-[20px] font-semibold text-[#333] mb-1">
                Who are you writing for?
              </h3>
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
                  className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] shrink-0"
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
                  className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] shrink-0"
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
                  className="mt-1 mr-3 w-4 h-4 text-[#2c492e] border-[#cbd5e1] focus:ring-[#2c492e] shrink-0"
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
            onClick={() => setText(DEMO_TEXT)}
            className="text-[13px] text-[#2c492e] underline hover:text-[#1f3321] transition-colors cursor-pointer"
          >
            Run demo
          </button>
        </div>
      </div>
    </div>
  );
};
