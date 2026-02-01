import { motion } from "framer-motion";
import { pick } from "lodash-es";
import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { RichTextEditor } from "../components/RichTextEditor";
import { TargetAudienceOption } from "../components/TargetAudienceOption";
import { useAppStore } from "../stores/appStore";
import { cn } from "../lib/cn";

const TRY_SAMPLE_BUTTON_CLASS =
  "text-[13px] font-medium text-[#2c492e] bg-[#2c492e]/12 hover:bg-[#2c492e]/20 px-3 py-1.5 rounded-md border border-[#2c492e]/30 transition-colors cursor-pointer";

const START_ANALYSIS_BUTTON_STYLE =
  "text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e]";
const START_ANALYSIS_BUTTON_DESKTOP = "px-4 py-2";
const START_ANALYSIS_BUTTON_MOBILE = "w-full min-h-[44px] px-4 py-2.5";
const START_ANALYSIS_BUTTON_DISABLED = "opacity-50 cursor-not-allowed";
const START_ANALYSIS_BUTTON_ENABLED = "cursor-pointer";

const DEMO_TEXT = `<h1>Loss of Singapore passport</h1>
<p>Information on what to do if you have lost your passport while travelling in Japan, and applying for a Document of Identity for urgent return to Singapore.</p>

<p>Singaporean travellers who have lost their passport should visit <a href="https://www.ica.gov.sg" target="_blank" rel="noopener noreferrer">ICA's website</a> to (i) report the loss of their Singapore passport; and (ii) apply for a temporary travel document known as a Document of Identity (DOI) to facilitate their return home.</p>

<p>When reporting the loss of the passport, <strong>please indicate "Japan" as the location of loss</strong> and proceed to make online payment of SGD15 (or JPY1,900) for the DOI. Once the application for the DOI is approved, ICA will send the DOI via PDF format to the Singaporean's designated email.</p>

<p>The DOI must be <strong>printed in colour and presented as a physical copy</strong> to the Japanese immigration authorities for exit from the country.</p>

<p>Please note that the DOI is for one-way travel to Singapore only, and needs to be surrendered to the Immigration Officer upon return. A new passport needs to be applied at ICA for replacement. <strong>The passport which was reported lost would be cancelled with immediate effect</strong> and cannot be used for travel even if it is recovered subsequently. Should you recover your lost passport, you must surrender it to ICA or the Embassy personally within 14 days.</p>

<p>If you are not able to access the MyICA e-Services portal with your SingPass or if you face issues with the application process, please contact the Embassy.</p>`;

const TARGET_OPTIONS = [
  {
    value: "professionals" as const,
    title: "Professionals or Academia",
    main: "Reserved for technical writing that has a clear audience.",
    additional: "You're writing for a population that can read at university graduate level.",
  },
  {
    value: "general" as const,
    title: "General public",
    main: "Recommended for most public communications.",
    additional: "This assumes a minimum reading level of a Secondary 1-2 student.",
  },
  {
    value: "widest" as const,
    title: "Widest reach",
    main: "Recommended for critical and essential service communications.",
    additional:
      "You're aiming for near-universally accessible content. The content will be assessed against Primary 6 reading levels.",
  },
] as const;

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
    <div className="flex-1 w-full mx-auto flex flex-col min-h-0 pt-3 px-3 pb-0 sm:pt-4 sm:px-4 md:p-6 max-w-[1280px]">
      {/* Scrollable area: header + content; pb on mobile for fixed CTA + footer */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col pb-[120px] md:pb-0">
        {/* Header: on desktop, button in header; on mobile, button at bottom */}
        <div className="flex flex-col gap-2 mb-3 sm:gap-4 sm:mb-5 md:flex-row md:items-center md:justify-between md:gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] md:text-[28px]">
              SpeakEasy
            </h1>
            <p className="text-[11px] text-[#606060] mt-0.5 sm:mt-1 sm:text-[13px]">
              Please do not input any sensitive or confidential information.
            </p>
          </div>
          <div className="hidden md:flex md:items-center md:gap-3 md:shrink-0">
            <button
              onClick={handleStartAnalysis}
              disabled={!hasTextContent}
              className={cn(
                START_ANALYSIS_BUTTON_DESKTOP,
                START_ANALYSIS_BUTTON_STYLE,
                hasTextContent ? START_ANALYSIS_BUTTON_ENABLED : START_ANALYSIS_BUTTON_DISABLED,
              )}
            >
              Start analysis
            </button>
          </div>
        </div>

        {/* Content grid: on mobile, natural height + flow; on md+, fixed height + scroll regions */}
        <div className="flex flex-col-reverse md:flex-col md:grid grid-cols-12 gap-3 sm:gap-5 md:flex-1 md:h-[calc(100vh-222px)] md:min-h-0">
          {/* Left side: Editor */}
          <div className="col-span-7 flex flex-col h-[300px] md:h-full md:min-h-0">
            <RichTextEditor
              value={text}
              onChange={setText}
              placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
              minHeight="100%"
              showToolbar={true}
            />
          </div>

          {/* Right side: Target Audience Selector */}
          <div className="col-span-5 flex flex-col gap-3 sm:gap-5 md:overflow-y-auto md:h-full md:min-h-0 shrink-0">
            {/* Target Audience Selector — tighter padding on mobile */}
            <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 md:p-5 shrink-0">
              <div className="mb-2 sm:mb-3 md:mb-4">
                <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-0.5 sm:mb-1">
                  Who are you writing for?
                </h3>
                <p className="text-[11px] sm:text-[12px] text-[#606060] md:text-[14px]">
                  <span className="md:hidden">Pick your audience for accurate analysis.</span>
                  <span className="hidden md:inline">
                    Tell us more about your target audience to get an accurate analysis.
                  </span>
                </p>
              </div>

              {/* Radio Options — tighter on mobile */}
              <div className="space-y-2 sm:space-y-3">
                {TARGET_OPTIONS.map((opt) => (
                  <TargetAudienceOption
                    key={opt.value}
                    name="targetLevel"
                    {...pick(opt, ["value", "title", "main", "additional"])}
                    selected={targetLevel === opt.value}
                    onChange={() => setTargetLevel(opt.value)}
                  />
                ))}
              </div>
            </div>

            {/* Try sample text: desktop only — centered, no pulse */}
            <div className="hidden md:flex justify-center">
              <button
                onClick={() => setText(DEMO_TEXT)}
                className={TRY_SAMPLE_BUTTON_CLASS}
                aria-label="Load sample text into the editor"
              >
                Try sample text
              </button>
            </div>
          </div>
        </div>

        {/* Try sample text: mobile only, below editor */}
        <div className="mt-4 sm:mt-5 flex justify-center md:hidden shrink-0">
          <motion.button
            onClick={() => setText(DEMO_TEXT)}
            className={cn(TRY_SAMPLE_BUTTON_CLASS, "touch-manipulation")}
            aria-label="Load sample text into the editor"
            initial={{ scale: 1 }}
            animate={{ scale: 1.12 }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              repeatType: "reverse",
              repeatDelay: 0.4,
            }}
          >
            Try sample text
          </motion.button>
        </div>
      </div>

      <MobileBottomStrip actionRowClassName="flex justify-end">
        <button
          onClick={handleStartAnalysis}
          disabled={!hasTextContent}
          className={cn(
            START_ANALYSIS_BUTTON_MOBILE,
            START_ANALYSIS_BUTTON_STYLE,
            hasTextContent ? START_ANALYSIS_BUTTON_ENABLED : START_ANALYSIS_BUTTON_DISABLED,
          )}
        >
          Start analysis
        </button>
      </MobileBottomStrip>
    </div>
  );
};
