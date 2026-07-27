import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout, DemoLayout } from '@/components/layout/Layout';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LandingPage } from '@/pages/LandingPage';
import { ContentProvider } from '@/hooks/useContent';
import { ReducedMotionProvider } from '@/hooks/useReducedMotion';

const FeaturesPage = lazy(() => import('@/pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const DemoPage = lazy(() => import('@/pages/DemoPage').then((m) => ({ default: m.DemoPage })));
const PricingPage = lazy(() => import('@/pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const PartnersPage = lazy(() => import('@/pages/PartnersPage').then((m) => ({ default: m.PartnersPage })));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const CookiePage = lazy(() => import('@/pages/CookiePage').then((m) => ({ default: m.CookiePage })));
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const LoginRedirectPage = lazy(() => import('@/pages/LoginRedirectPage').then((m) => ({ default: m.LoginRedirectPage })));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[50vh] bg-white">
      <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ReducedMotionProvider>
        <ContentProvider locale="it">
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<LandingPage />} />
                <Route
                  path="features"
                  element={<Suspense fallback={<PageLoader />}><FeaturesPage /></Suspense>}
                />
                <Route
                  path="pricing"
                  element={<Suspense fallback={<PageLoader />}><PricingPage /></Suspense>}
                />
                <Route
                  path="partners"
                  element={<Suspense fallback={<PageLoader />}><PartnersPage /></Suspense>}
                />
                <Route
                  path="login"
                  element={<Suspense fallback={<PageLoader />}><LoginRedirectPage /></Suspense>}
                />
                <Route
                  path="privacy"
                  element={<Suspense fallback={<PageLoader />}><PrivacyPage /></Suspense>}
                />
                <Route
                  path="cookie"
                  element={<Suspense fallback={<PageLoader />}><CookiePage /></Suspense>}
                />
                <Route
                  path="terms"
                  element={<Suspense fallback={<PageLoader />}><TermsPage /></Suspense>}
                />
                <Route
                  path="*"
                  element={<Suspense fallback={<PageLoader />}><NotFoundPage /></Suspense>}
                />
              </Route>
              <Route element={<DemoLayout />}>
                <Route
                  path="demo"
                  element={<Suspense fallback={<PageLoader />}><DemoPage /></Suspense>}
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </ContentProvider>
      </ReducedMotionProvider>
    </ErrorBoundary>
  );
}
