import landingImage1 from "../assets/landing-image-1.svg";
import landingImage2 from "../assets/landing-image-2.svg";
import { Footer } from "../components/Footer";
import { RichTextEditor } from "../components/RichTextEditor";
import { DEMO_TEXT } from "../constants/demoContent";
import { cn } from "../lib/cn";
import { useAppStore } from "../stores/appStore";
import { extractPlainTextFromHTML, getWords } from "../utils/textAnalysis";

const START_ANALYSIS_BUTTON_STYLE =
  "text-[14px] font-medium text-white rounded-md transition-colors bg-[#2c492e] shadow-[0_10px_25px_rgba(0,0,0,0.12)]";
const START_ANALYSIS_BUTTON_DESKTOP = "px-4 py-2";
const START_ANALYSIS_BUTTON_ENABLED = "cursor-pointer";

export const DefaultView = () => {
  const { text, setText, analyseText, setViewStep } = useAppStore();

  const plainText = extractPlainTextFromHTML(text, document);
  const wordCount = getWords(plainText).length;
  const isEmpty = wordCount === 0;

  const handleStartAnalysis = () => {
    analyseText();
    setViewStep("analyzed");
  };

  return (
    <>
      {/* Tablet and below: 3 sections within the view (hero, RTE, footer).
          The disclaimer banner is provided globally by `StickyBanner` above the view. */}
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden lg:hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden border border-[#ddd]">
          {/* Hero */}
          <div className="shrink-0 bg-[#fdfdfd] p-6">
            <div className="flex flex-col gap-5">
              <div
                className="text-[20px] leading-[20px] text-[#1A201B]"
                style={{ fontFamily: "Instrument Serif" }}
              >
                SpeakEasy
              </div>

              <h1
                className="text-[40px] leading-[40px] text-[#1A201B]"
                style={{ fontFamily: "Instrument Serif" }}
              >
                Make your government writing readable.
              </h1>

              <div
                className="grid grid-cols-2 gap-6 text-[#4E5550]"
                style={{ fontFamily: "Plus Jakarta Sans" }}
              >
                <p className="text-[12px] leading-[18px] font-medium">
                  ✷ Understand your writing’s reading level to comply with Digital Service
                  Standards (DSS).
                </p>
                <p className="text-[12px] leading-[18px] font-medium">
                  ✷ Get an improved version that follows Web Content Accessibility Guidelines
                  (WCAG).
                </p>
              </div>

              {isEmpty && (
                <button
                  type="button"
                  onClick={() => setText(DEMO_TEXT)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-[10px] rounded-[6px] bg-[#39513B] px-4 py-[10px] text-[14px] font-medium text-white transition-colors hover:bg-[#2c3c2d]"
                >
                  View sample text
                </button>
              )}
            </div>
          </div>

          {/* Rich text editor */}
          <div className="min-h-0 flex-1 bg-[rgba(100,123,105,1)] p-6">
            <div className="h-full min-h-0">
              <RichTextEditor
                value={text}
                onChange={setText}
                placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
                minHeight="100%"
                showToolbar={false}
                className="h-full min-h-0 rounded-[6px] border-0"
                floatingBottom={
                  !isEmpty ? (
                    <button
                      onClick={handleStartAnalysis}
                      className={cn(
                        "flex w-full items-start justify-center gap-5 rounded-[6px] bg-[#39513B] px-6 py-3 text-[14px] font-medium text-white shadow-[0_4px_5.4px_rgba(24,34,24,0.46)]",
                        START_ANALYSIS_BUTTON_ENABLED,
                      )}
                    >
                      Start analysis →
                    </button>
                  ) : null
                }
              />
            </div>
          </div>

          {/* Footer (sticky bottom within the view) */}
          <div className="shrink-0 border-t border-[#e5e5e5] bg-[#f4f5f4] flex items-start justify-center gap-5 self-stretch px-6 py-3 rounded-none">
            <Footer />
          </div>
        </div>
      </div>

      {/* Desktop (lg+): keep existing design */}
      <div className="mx-auto hidden min-h-0 w-full max-w-[1369px] flex-1 flex-col px-3 pt-3 pb-0 sm:px-4 sm:pt-4 lg:flex lg:p-6">
        {/* Main content area: height based on viewport minus footer; no own scrolling on desktop */}
        <div className="flex min-h-0 flex-1 flex-col lg:overflow-visible lg:pb-0">
          <div className="flex grid-cols-12 flex-col-reverse gap-3 overflow-hidden rounded-[12px] border border-[#ddd] sm:gap-5 lg:grid lg:h-[calc(100vh-222px)] lg:min-h-0 lg:flex-1 lg:grid-cols-5 lg:flex-col lg:gap-0">
            {/* Left side (40%) */}
            <div className="flex shrink-0 flex-col lg:col-span-2 lg:h-full lg:min-h-0 lg:overflow-y-auto">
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
                  <h1
                    className="text-[56px] leading-[56px] text-[#1A201B]"
                    style={{ fontFamily: "Instrument Serif" }}
                  >
                    Make your
                    <br />
                    government writing readable.
                  </h1>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {/* A3: Image 1 + DSS description (192 : 20 : 276 ratio, responsive) */}
                    <div className="flex flex-col gap-4">
                      <div className="w-full">
                        <img
                          src={landingImage1}
                          alt="Example of reading level analysis"
                          className="h-auto w-full rounded-[4px]"
                        />
                      </div>
                      <p className="text-sm leading-snug text-[#1A201B]">
                        Understand your writing’s reading level to comply with Digital Service
                        Standards (DSS).
                      </p>
                    </div>

                    {/* A4: Image 2 + WCAG description (192 : 20 : 276 ratio, responsive) */}
                    <div className="flex flex-col gap-4">
                      <div className="w-full">
                        <img
                          src={landingImage2}
                          alt="Example of improved, clearer wording"
                          className="h-auto w-full rounded-[4px]"
                        />
                      </div>
                      <p className="text-sm leading-snug text-[#1A201B]">
                        Get an improved version that follows Web Content Accessibility Guidelines
                        (WCAG).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom section (B) */}
                <div className="mt-auto flex flex-col gap-6 pt-6">
                  {/* B1: Green CTA box */}
                  <div className="rounded-[4px] bg-[rgba(241,244,241,1)] p-5">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-2">
                        <h2
                          className="text-[20px] leading-[30px] font-semibold text-[#1A201B]"
                          style={{ fontFamily: "Plus Jakarta Sans" }}
                        >
                          See it in action
                        </h2>
                        <p
                          className="text-[14px] leading-[21px] font-medium text-[#1A201B]"
                          style={{ fontFamily: "Plus Jakarta Sans" }}
                        >
                          See how we can simplify guidelines on what to do if you’ve lost your
                          passport.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setText(DEMO_TEXT)}
                        className="inline-flex cursor-pointer items-center justify-center gap-[10px] self-start rounded-[6px] bg-[#39513B] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#2c3c2d]"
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
            <div className="flex flex-col bg-[rgba(100,123,105,1)] lg:col-span-3 lg:h-full lg:min-h-0 lg:overflow-hidden">
              <div className="min-h-0 flex-1 p-[36px] lg:h-full lg:max-h-[calc(100vh-100px)]">
                <div className="relative h-full">
                  <RichTextEditor
                    value={text}
                    onChange={setText}
                    placeholder="Paste in your content and we'll tell you how easy it is to read.\n\nPaste from clipboard, or just start typing."
                    minHeight="100%"
                    showToolbar={true}
                    className="h-full min-h-0 rounded-[6px] border-0"
                  />

                  {/* Desktop-only Start analysis button, full-width, aligned to editor padding */}
                  {!isEmpty && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden lg:flex lg:px-8 lg:pb-8">
                      <div className="pointer-events-auto w-full">
                        <div className="w-full">
                          <button
                            onClick={handleStartAnalysis}
                            className={cn(
                              "w-full",
                              START_ANALYSIS_BUTTON_DESKTOP,
                              START_ANALYSIS_BUTTON_STYLE,
                              START_ANALYSIS_BUTTON_ENABLED,
                            )}
                          >
                            Start analysis →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
