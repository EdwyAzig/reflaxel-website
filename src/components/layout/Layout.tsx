// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { StickyMobileCta } from './StickyMobileCta';
import { LexyProvider, LEXY_ENABLED } from '@/components/mascot/LexyProvider';
import { LexyCompanionLayer } from '@/components/mascot/LexyCompanionLayer';
import { SiteExperience } from '@/components/marketing/SiteExperience';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ScrollToTop } from '@/components/ScrollToTop';
export function Layout() {
  const {pathname}=useLocation();
  const reduced=useReducedMotion();
  return <LexyProvider><ScrollToTop /><div className="rf-layout"><a href={localizeHref("#main-content")} className="rf-skip-link">{tr("Vai al contenuto")}</a><Header /><SiteExperience />{LEXY_ENABLED && <LexyCompanionLayer />}<main id="main-content"><motion.div key={pathname} initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.45,ease:[.16,1,.3,1]}}><Outlet /></motion.div></main><Footer /><StickyMobileCta /></div></LexyProvider>;
}
export function DemoLayout() {
  return <div className="h-[100dvh] min-h-0 overflow-hidden"><Outlet /></div>;
}
