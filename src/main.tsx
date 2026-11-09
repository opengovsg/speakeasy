import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "sileo";

import { StickyBanner } from "./components/StickyBanner.tsx";
import { HomeView } from "./views/HomeView.tsx";

import "./index.css";

const TermsOfUse = lazy(async () => {
  const m = await import("./pages/terms-of-use.tsx");

  return { default: m.TermsOfUse };
});

const PrivacyPolicy = lazy(async () => {
  const m = await import("./pages/privacy-policy.tsx");

  return { default: m.PrivacyPolicy };
});

const GeoAccessHelp = lazy(async () => {
  const m = await import("./pages/geo-access-help.tsx");

  return { default: m.GeoAccessHelp };
});

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: {
      // Don't retry mutations by default
      retry: false,
    },
  },
});

const AppShell = () => (
  <div className="flex h-dvh flex-col bg-surface-app">
    <StickyBanner />
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <Outlet />
    </div>
  </div>
);

const rootElement = document.querySelector("#root");

if (rootElement === null) {
  throw new Error("Missing #root element");
}

createRoot(rootElement).render(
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
          <Route
            path="geo-access-help"
            element={
              <Suspense fallback={null}>
                <GeoAccessHelp />
              </Suspense>
            }
          />
        </Route>
      </Routes>
      <Toaster position="bottom-right" />
    </BrowserRouter>
    <Analytics />
  </QueryClientProvider>
);
