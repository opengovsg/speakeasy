import { DisabledButtonPopover } from "../components/DisabledButtonPopover";
import { MobileBottomStrip } from "../components/MobileBottomStrip";
import { Footer } from "../components/Footer";
import { RichTextEditor } from "../components/RichTextEditor";
import speakeasyImage1 from "../assets/speakeasy-image-1.png";
import speakeasyImage2 from "../assets/speakeasy-image-2.png";
import { DEMO_TEXT } from "../constants/demoContent";
import { MIN_WORDS } from "../constants/validation";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";
import { extractPlainTextFromHTML, getWords } from "../utils/textAnalysis";

const START_ANALYSIS_BUTTON_STYLE =
  "text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e] shadow-[0_10px_25px_rgba(0,0,0,0.12)]";
const START_ANALYSIS_BUTTON_DESKTOP = "px-4 py-2";
const START_ANALYSIS_BUTTON_MOBILE = "w-full min-h-[44px] px-4 py-2.5";
const START_ANALYSIS_BUTTON_DISABLED = "opacity-50 cursor-not-allowed";
const START_ANALYSIS_BUTTON_ENABLED = "cursor-pointer";

export const DefaultView = () => {
  const { text, setText, analyseText, setViewStep } = useAppStore();

  // Compute directly from `text` so React Compiler sees the dependency
  const plainText = extractPlainTextFromHTML(text, document);
  const wordCount = getWords(plainText).length;
  const hasEnoughWords = wordCount >= MIN_WORDS;

  const handleStartAnalysis = () => {
    analyseText();
    setViewStep("analyzed");
  };

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:p-6">
      {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
      <div className="flex min-h-0 flex-1 flex-col pb-[120px] lg:pb-0 lg:overflow-visible">
        {/* Content grid: on mobile/tablet, natural height + flow; on desktop (lg+), fixed height + scroll regions */}
        <div className="flex grid-cols-12 flex-col-reverse gap-3 sm:gap-5 lg:grid lg:grid-cols-5 lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-0 rounded-[12px] border border-[#ddd] overflow-hidden">
          {/* Left side (40%) */}
          <div className="lg:col-span-2 flex shrink-0 flex-col lg:h-full lg:min-h-0 lg:overflow-y-auto">
            {/* Left panel container */}
            <div className="flex h-full flex-col bg-[#fdfdfd] p-9 lg:border-r lg:border-[#ddd]">
              {/* Top section (A) */}
              <div className="flex flex-col gap-6">
                {/* A1: Logo */}
                <div
                  className="text-[24px] leading-[24px] text-[#1A201B]"
                  style={{ fontFamily: "Instrument Serif" }}
                >
                  SpeakEasy
                </div>

                {/* A2: Heading */}
                <div
                  className="text-[32px] leading-[32px] sm:text-[40px] sm:leading-[40px] lg:text-[48px] lg:leading-[48px] text-[#1A201B]"
                  style={{ fontFamily: "Instrument Serif" }}
                >
                  Make your government writing readable.
                </div>

                {/* A3: Image 1 + DSS description (192 : 20 : 276 ratio, responsive) */}
                <div className="flex items-start gap-5">
                  <div
                    className="shrink-0"
                    style={{ flex: "0 0 39.34%", maxWidth: "192px" }}
                  >
                    <img
                      src={speakeasyImage1}
                      alt="Example of reading level analysis"
                      className="h-auto w-full rounded-[4px]"
                      style={{
                        aspectRatio: "48 / 19",
                        boxShadow: "0 0 2px 0 #838383",
                      }}
                    />
                  </div>
                  <p
                    className="text-sm leading-snug text-[#1A201B]"
                    style={{ flex: "0 0 56.56%", maxWidth: "276px" }}
                  >
                    Understand your writing’s reading level to comply with Digital Service Standards
                    (DSS).
                  </p>
                </div>

                {/* A4: Image 2 + WCAG description (192 : 20 : 276 ratio, responsive) */}
                <div className="flex items-start gap-5">
                  <div
                    className="shrink-0"
                    style={{ flex: "0 0 39.34%", maxWidth: "192px" }}
                  >
                    <img
                      src={speakeasyImage2}
                      alt="Example of improved, clearer wording"
                      className="h-auto w-full rounded-[4px]"
                      style={{
                        aspectRatio: "48 / 19",
                        boxShadow: "0 0 2px 0 #838383",
                      }}
                    />
                  </div>
                  <p
                    className="text-sm leading-snug text-[#1A201B]"
                    style={{ flex: "0 0 56.56%", maxWidth: "276px" }}
                  >
                    Get an improved version that follows Web Content Accessibility Guidelines (WCAG).
                  </p>
                </div>
              </div>

              {/* Bottom section (B) */}
              <div className="mt-auto flex flex-col gap-6 pt-6">
                {/* B1: Green CTA box */}
                <div className="rounded-[4px] bg-[rgba(241,244,241,1)] p-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <h2
                        className="text-[18px] font-semibold leading-[27px] text-[#1A201B]"
                        style={{ fontFamily: "Plus Jakarta Sans" }}
                      >
                        See it in action
                      </h2>
                      <p
                        className="text-[14px] font-medium leading-[21px] text-[#1A201B]"
                        style={{ fontFamily: "Plus Jakarta Sans" }}
                      >
                        See how we can simplify guidelines on what to do if you’ve lost your
                        passport.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setText(DEMO_TEXT)}
                      className="inline-flex items-center justify-center gap-[10px] self-start rounded-[6px] bg-[#39513B] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#2c3c2d] cursor-pointer"
                    >
                      View sample text
                    </button>
                  </div>
                </div>

                {/* B2: Footer moved inside left column */}
                <Footer />
              </div>
            </div>
          </div>

          {/* Right side: Editor (60%) */}
          <div className="lg:col-span-3 flex flex-col lg:h-full lg:min-h-0 lg:overflow-hidden bg-[rgba(100,123,105,1)]">
            <div className="flex-1 min-h-0 lg:h-full lg:max-h-[calc(100vh-100px)] p-[36px]">
              <div className="relative h-full">
                <RichTextEditor
                  value={text}
                  onChange={setText}
                  placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
                  minHeight="100%"
                  showToolbar={true}
                  className="h-full min-h-0 border-0 rounded-[6px]"
                />

                {/* Desktop-only Start analysis button, full-width, aligned to editor padding */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:flex lg:px-8 lg:pb-8">
                  <div className="pointer-events-auto w-full">
                    <DisabledButtonPopover
                      disabled={!hasEnoughWords}
                      message={`Add at least ${MIN_WORDS} words to start analysis.`}
                      className="w-full"
                    >
                      <button
                        onClick={handleStartAnalysis}
                        disabled={!hasEnoughWords}
                        title={
                          !hasEnoughWords
                            ? `Add at least ${MIN_WORDS} words to start analysis.`
                            : undefined
                        }
                        className={cn(
                          "w-full",
                          START_ANALYSIS_BUTTON_DESKTOP,
                          START_ANALYSIS_BUTTON_STYLE,
                          hasEnoughWords
                            ? START_ANALYSIS_BUTTON_ENABLED
                            : START_ANALYSIS_BUTTON_DISABLED,
                        )}
                      >
                        Start analysis →
                      </button>
                    </DisabledButtonPopover>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
