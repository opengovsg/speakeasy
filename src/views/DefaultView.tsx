import { motion } from "framer-motion";
import { pick } from "lodash-es";

import { DisabledButtonPopover } from "../components/DisabledButtonPopover";
import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { RichTextEditor } from "../components/RichTextEditor";
import { TargetAudienceOption } from "../components/TargetAudienceOption";
import { DEMO_TEXT } from "../constants/demoContent";
import { TARGET_OPTIONS } from "../constants/targetAudience";
import { MIN_WORDS } from "../constants/validation";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";
import { extractPlainTextFromHTML, getWords } from "../utils/textAnalysis";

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
  const plainText = extractPlainTextFromHTML(text, document);
  const wordCount = getWords(plainText).length;
  const hasEnoughWords = wordCount >= MIN_WORDS;

  const handleStartAnalysis = () => {
    analyseText();
    setViewStep("analyzed");
  };

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1280px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:p-6">
      {/* Scrollable area: header + content; pb on mobile for fixed CTA + footer */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-[120px] lg:pb-0">
        {/* Header: on desktop, button in header; on mobile, button at bottom */}
        <div className="mb-3 flex flex-col gap-2 sm:mb-5 sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#333] sm:text-[22px] lg:text-[28px]">
              SpeakEasy
            </h1>
            <p className="mt-0.5 text-[11px] text-[#606060] sm:mt-1 sm:text-[13px]">
              Please do not input any sensitive or confidential information.
            </p>
          </div>
          <div className="hidden lg:flex lg:shrink-0 lg:items-center lg:gap-3">
            <DisabledButtonPopover
              disabled={!hasEnoughWords}
              message={`Add at least ${MIN_WORDS} words to start analysis.`}
            >
              <button
                onClick={handleStartAnalysis}
                disabled={!hasEnoughWords}
                title={
                  !hasEnoughWords ? `Add at least ${MIN_WORDS} words to start analysis.` : undefined
                }
                className={cn(
                  START_ANALYSIS_BUTTON_DESKTOP,
                  START_ANALYSIS_BUTTON_STYLE,
                  hasEnoughWords ? START_ANALYSIS_BUTTON_ENABLED : START_ANALYSIS_BUTTON_DISABLED,
                )}
              >
                Start analysis
              </button>
            </DisabledButtonPopover>
          </div>
        </div>

        {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
        <div className="flex grid-cols-12 flex-col-reverse gap-3 sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:flex-col">
          {/* Left side: Editor */}
          <div className="col-span-7 flex h-[300px] flex-col sm:h-[500px] lg:h-full lg:min-h-0">
            <RichTextEditor
              value={text}
              onChange={setText}
              placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
              minHeight="100%"
              showToolbar={true}
            />
          </div>

          {/* Right side: Target Audience Selector */}
          <div className="col-span-5 flex shrink-0 flex-col gap-3 sm:gap-5 lg:h-full lg:min-h-0 lg:overflow-y-auto">
            {/* Target Audience Selector — tighter padding on mobile */}
            <div className="shrink-0 rounded-md border border-[#ddd] bg-[#fdfdfd] p-3 sm:p-4 lg:p-5">
              <div className="mb-2 sm:mb-3 lg:mb-4">
                <h3 className="mb-0.5 text-[17px] font-semibold text-[#333] sm:mb-1 sm:text-[20px]">
                  Who are you writing for?
                </h3>
                <p className="text-[11px] text-[#606060] sm:text-[12px] lg:text-[14px]">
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
            <div className="hidden justify-center lg:flex">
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
        <div className="mt-4 flex shrink-0 justify-center sm:mt-5 lg:hidden">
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
        <DisabledButtonPopover
          disabled={!hasEnoughWords}
          message={`Add at least ${MIN_WORDS} words to start analysis.`}
        >
          <button
            onClick={handleStartAnalysis}
            disabled={!hasEnoughWords}
            title={
              !hasEnoughWords ? `Add at least ${MIN_WORDS} words to start analysis.` : undefined
            }
            className={cn(
              START_ANALYSIS_BUTTON_MOBILE,
              START_ANALYSIS_BUTTON_STYLE,
              hasEnoughWords ? START_ANALYSIS_BUTTON_ENABLED : START_ANALYSIS_BUTTON_DISABLED,
            )}
          >
            Start analysis
          </button>
        </DisabledButtonPopover>
      </MobileBottomStrip>
    </div>
  );
};
