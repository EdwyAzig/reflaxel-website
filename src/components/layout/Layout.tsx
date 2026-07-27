import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { StickyMobileCta } from './StickyMobileCta';
import { LexyProvider } from '@/components/mascot/LexyProvider';
import { LexyCompanionLayer } from '@/components/mascot/LexyCompanionLayer';
import { ScrollToTop } from '@/components/ScrollToTop';

export function Layout() {
  return (
    <LexyProvider>
      <ScrollToTop />
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <Header />
        <LexyCompanionLayer />
        <main className="flex-1 pb-20 lg:pb-0">
          <Outlet />
        </main>
        <Footer />
        <StickyMobileCta />
      </div>
    </LexyProvider>
  );
}

export function DemoLayout() {
  return (
    <div className="h-[100dvh] min-h-0 overflow-hidden">
      <Outlet />
    </div>
  );
}
