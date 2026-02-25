import { motion } from "framer-motion";
import { pick } from "lodash-es";
import sanitizeHtml from "sanitize-html";

import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { RichTextEditor } from "../components/RichTextEditor";
import { TargetAudienceOption } from "../components/TargetAudienceOption";
import { DEMO_TEXT } from "../constants/demoContent";
import { TARGET_OPTIONS } from "../constants/targetAudience";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";

const TRY_SAMPLE_BUTTON_CLASS =
  "text-[13px] font-medium text-[#2c492e] bg-[#2c492e]/12 hover:bg-[#2c492e]/20 px-3 py-1.5 rounded-md border border-[#2c492e]/30 transition-colors cursor-pointer";

const START_ANALYSIS_BUTTON_STYLE =
  "text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e]";
const START_ANALYSIS_BUTTON_DESKTOP = "px-4 py-2";
const START_ANALYSIS_BUTTON_MOBILE = "w-full min-h-[44px] px-4 py-2.5";
const START_ANALYSIS_BUTTON_DISABLED = "opacity-50 cursor-not-allowed";
const START_ANALYSIS_BUTTON_ENABLED = "cursor-pointer";

export const DefaultView = () => {
  const { text, setText, targetLevel, setTargetLevel, analyseText, setViewStep } = useAppStore();

  // Compute directly from `text` so React Compiler sees the dependency
  const hasTextContent =
    sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;

  const handleStartAnalysis = () => {
    analyseText();
    setViewStep("analyzed");
  };

  return (
    <div className="flex-1 w-full mx-auto flex flex-col min-h-0 pt-3 px-3 pb-0 sm:pt-4 sm:px-4 lg:p-6 max-w-[1280px]">
      {/* Scrollable area: header + content; pb on mobile for fixed CTA + footer */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col pb-[120px] lg:pb-0">
        {/* Header: on desktop, button in header; on mobile, button at bottom */}
        <div className="flex flex-col gap-2 mb-3 sm:gap-4 sm:mb-5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] lg:text-[28px]">
              SpeakEasy
            </h1>
            <p className="text-[11px] text-[#606060] mt-0.5 sm:mt-1 sm:text-[13px]">
              Please do not input any sensitive or confidential information.
            </p>
          </div>
          <div className="hidden lg:flex lg:items-center lg:gap-3 lg:shrink-0">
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

        {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
        <div className="flex flex-col-reverse lg:flex-col lg:grid grid-cols-12 gap-3 sm:gap-5 lg:flex-1 lg:h-[calc(100vh-222px)] lg:min-h-0">
          {/* Left side: Editor */}
          <div className="col-span-7 flex flex-col h-[300px] sm:h-[500px] lg:h-full lg:min-h-0">
            <RichTextEditor
              value={text}
              onChange={setText}
              placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
              minHeight="100%"
              showToolbar={true}
            />
          </div>

          {/* Right side: Target Audience Selector */}
          <div className="col-span-5 flex flex-col gap-3 sm:gap-5 lg:overflow-y-auto lg:h-full lg:min-h-0 shrink-0">
            {/* Target Audience Selector — tighter padding on mobile */}
            <div className="bg-[#fdfdfd] rounded-md border border-[#ddd] p-3 sm:p-4 lg:p-5 shrink-0">
              <div className="mb-2 sm:mb-3 lg:mb-4">
                <h3 className="text-[17px] sm:text-[20px] font-semibold text-[#333] mb-0.5 sm:mb-1">
                  Who are you writing for?
                </h3>
                <p className="text-[11px] sm:text-[12px] text-[#606060] lg:text-[14px]">
                  <span className="lg:hidden">Pick your audience for accurate analysis.</span>
                  <span className="hidden lg:inline">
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
            <div className="hidden lg:flex justify-center">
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
        <div className="mt-4 sm:mt-5 flex justify-center lg:hidden shrink-0">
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
