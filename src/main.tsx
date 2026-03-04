import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Outlet, useLocation } from "react-router-dom";
import { Toaster } from "sileo";
import { useSessionStorage } from "usehooks-ts";

import { EntryDisclaimerModal } from "./components/EntryDisclaimerModal.tsx";
import { Footer } from "./components/Footer.tsx";
import { StickyBanner } from "./components/StickyBanner.tsx";
import { useAppStore } from "./stores/appStore.ts";
import { HomeView } from "./views/HomeView.tsx";
import "./index.css";

const TermsOfUse = lazy(() =>
  import("./pages/terms-of-use.tsx").then((m) => ({ default: m.TermsOfUse })),
);
const PrivacyPolicy = lazy(() =>
  import("./pages/privacy-policy.tsx").then((m) => ({ default: m.PrivacyPolicy })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      retry: false, // Don't retry mutations by default
    },
  },
});

const AppShell = () => {
  const location = useLocation();
  const viewStep = useAppStore((s) => s.viewStep);
  const [acknowledged, setAcknowledged] = useSessionStorage("speakeasy-disclaimer-ack", false);
  const isHome = location.pathname === "/";
  const footerInView = isHome && (viewStep === "default" || viewStep === "analyzed");

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f4] font-dm-sans">
      <EntryDisclaimerModal isOpen={!acknowledged} onAcknowledge={() => setAcknowledged(true)} />
      <StickyBanner />
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
        <Outlet />
      </div>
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

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<HomeView />} />
          <Route
            path="terms-of-use"
            element={
              <Suspense fallback={null}>
                <TermsOfUse />
              </Suspense>
            }
          />
          <Route
            path="privacy-policy"
            element={
              <Suspense fallback={null}>
                <PrivacyPolicy />
              </Suspense>
            }
          />
        </Route>
      </Routes>
      <Toaster position="bottom-right" />
    </BrowserRouter>
  </QueryClientProvider>,
);
