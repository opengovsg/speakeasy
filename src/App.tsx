import { Footer } from "./components/Footer";
import { StickyBanner } from "./components/StickyBanner";

import { DefaultView } from "./views/DefaultView";
import { AnalyzedView } from "./views/AnalyzedView";
import { ImprovedView } from "./views/ImprovedView";

import { useAppStore } from "./stores/appStore";

const App = () => {
  const viewStep = useAppStore((s) => s.viewStep);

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

  return (
    <div className="min-h-screen bg-[#f4f5f4] flex flex-col font-dm-sans">
      <StickyBanner />
      {renderView()}
      <Footer />
    </div>
  );
};

export default App;
