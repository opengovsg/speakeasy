import { useSessionStorage } from "usehooks-ts";
import { Footer } from "./components/Footer";
import { StickyBanner } from "./components/StickyBanner";
import { EntryDisclaimerModal } from "./components/EntryDisclaimerModal";

import { DefaultView } from "./views/DefaultView";
import { AnalyzedView } from "./views/AnalyzedView";
import { ImprovedView } from "./views/ImprovedView";

import { useAppStore } from "./stores/appStore";

const App = () => {
  const viewStep = useAppStore((s) => s.viewStep);
  const [acknowledged, setAcknowledged] = useSessionStorage("speakeasy-disclaimer-ack", false);

  const renderView = () => {
    switch (viewStep) {
      case "improved":
        return <ImprovedView />;
      case "analyzed":
        return <AnalyzedView />;
      case "default":
        return <DefaultView />;
      default:
        const _exhaustiveCheck: never = viewStep;
        return _exhaustiveCheck;
    }
  };

  // Default and Analyzed render Footer in their fixed bottom on mobile; show App footer on desktop or when Improved
  const footerInView = viewStep === "default" || viewStep === "analyzed";

  return (
    <div className="min-h-screen bg-[#f4f5f4] flex flex-col font-dm-sans">
      <EntryDisclaimerModal isOpen={!acknowledged} onAcknowledge={() => setAcknowledged(true)} />
      <StickyBanner />
      <div className="flex-1 flex flex-col min-h-0 w-full">{renderView()}</div>
      {footerInView ? (
        <div className="hidden lg:block">
          <Footer />
        </div>
      ) : (
        <Footer />
      )}
    </div>
  );
};

export default App;
