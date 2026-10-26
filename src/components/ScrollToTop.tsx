import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
/** Wait for a lazy route before resolving its anchor. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo({ top:0, left:0, behavior:'instant' }); return; }
    const id = decodeURIComponent(hash.slice(1));
    const scroll = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      const header = document.querySelector('header')?.getBoundingClientRect().height ?? 88;
      window.scrollTo({ top:Math.max(0, target.getBoundingClientRect().top + window.scrollY - header - 16), behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      return true;
    };
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
    const frame = requestAnimationFrame(() => { if (!scroll()) observer.observe(document.getElementById('main-content') ?? document.body, { childList:true, subtree:true }); });
    const timeout = window.setTimeout(() => observer.disconnect(), 10000);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.clearTimeout(timeout); };
  }, [pathname, hash]);
  return null;
}
