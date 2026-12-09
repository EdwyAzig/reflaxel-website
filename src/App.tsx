import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout, DemoLayout } from '@/components/layout/Layout';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LandingPage } from '@/pages/LandingPage';
import {RebitesDemoLoader} from '@/components/marketing/RebitesDemoLoader';
import { ContentProvider } from '@/hooks/useContent';
import { ReducedMotionProvider } from '@/hooks/useReducedMotion';
import { getLocale, localeFromPath } from '@/i18n/core';

const RebitesPage = lazy(() => import('@/pages/RebitesPage').then(m=>({default:m.RebitesPage})));
const RebitesDemoPage = lazy(() => import('@/pages/RebitesDemoPage').then(m=>({default:m.RebitesDemoPage})));
const SoftwarePage = lazy(() => import('@/pages/SoftwarePage').then((m) => ({ default: m.SoftwarePage })));
const FactoryPage = lazy(() => import('@/pages/FactoryPage').then((m) => ({ default: m.FactoryPage })));
const FeaturesPage = lazy(() => import('@/pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const DemoPage = lazy(() => import('@/pages/DemoPage').then((m) => ({ default: m.DemoPage })));
const PricingPage = lazy(() => import('@/pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const PartnersPage = lazy(() => import('@/pages/PartnersPage').then((m) => ({ default: m.PartnersPage })));
const SitesPage = lazy(() => import('@/pages/SitesPage').then((m) => ({ default: m.SitesPage })));
const MarketingPage = lazy(() => import('@/pages/MarketingPage').then((m) => ({ default: m.MarketingPage })));
const IdeasJourneyPage = lazy(() => import('@/pages/IdeasJourneyPage').then((m) => ({ default: m.IdeasJourneyPage })));
const AboutPage = lazy(() => import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const CookiePage = lazy(() => import('@/pages/CookiePage').then((m) => ({ default: m.CookiePage })));
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const LoginRedirectPage = lazy(() => import('@/pages/LoginRedirectPage').then((m) => ({ default: m.LoginRedirectPage })));
// The local archive and its preview are development tools, excluded from public builds.
const ManagementPage = import.meta.env.DEV ? lazy(() => import('@/management/ManagementPage')) : null;
const MarketingWorkspacePage = import.meta.env.DEV ? lazy(() => import('@/marketing-workspace/MarketingWorkspacePage')) : null;
const ClientAccessPage = lazy(() => import('@/portal/ClientAccessPage'));
const WorkspaceAccess = lazy(() => import('@/management/ManagementAccess').then(m=>({default:m.ManagementAccess})));
const StudioPage = lazy(() => import('@/studio/StudioPage'));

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
        <ContentProvider locale={getLocale()}>
          <BrowserRouter basename={typeof window !== 'undefined' && !localeFromPath(window.location.pathname) ? '' : '/'+getLocale()}>
            <Routes>
              <Route path="rebites/demo" element={<Suspense fallback={<RebitesDemoLoader />}><RebitesDemoPage /></Suspense>} />
              <Route path="gestionale/*" element={ManagementPage ? <Suspense fallback={<PageLoader />}><ManagementPage /></Suspense> : <Navigate to="/area-clienti" replace />} />
              <Route path="ads-manager/*" element={MarketingWorkspacePage ? <Suspense fallback={<PageLoader />}><WorkspaceAccess><MarketingWorkspacePage /></WorkspaceAccess></Suspense> : <Navigate to="/area-clienti" replace />} />
              <Route path="area-clienti/*" element={<Suspense fallback={<PageLoader />}><ClientAccessPage /></Suspense>} />
              <Route path="studio/*" element={<Suspense fallback={<PageLoader />}><WorkspaceAccess><StudioPage /></WorkspaceAccess></Suspense>} />
              <Route element={<Layout />}>
                <Route index element={<LandingPage />} />
                <Route path="rebites" element={<Suspense fallback={<PageLoader />}><RebitesPage /></Suspense>} />
                <Route path="chi-siamo" element={<Suspense fallback={<PageLoader />}><AboutPage /></Suspense>} />
                <Route path="software" element={<Suspense fallback={<PageLoader />}><SoftwarePage /></Suspense>} />
                <Route path="fabbriche" element={<Suspense fallback={<PageLoader />}><FactoryPage /></Suspense>} />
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
                  path="siti-web"
                  element={<Suspense fallback={<PageLoader />}><SitesPage /></Suspense>}
                />
                <Route
                  path="marketing"
                  element={<Suspense fallback={<PageLoader />}><MarketingPage /></Suspense>}
                />
                <Route
                  path="idee-realta"
                  element={<Suspense fallback={<PageLoader />}><IdeasJourneyPage /></Suspense>}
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
