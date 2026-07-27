import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const HEADER_OFFSET = 88;

function scrollToHash(hash: string) {
  const id = hash.replace('#', '');
  if (!id) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    return;
  }

  const el = document.getElementById(id);
  if (!el) return;

  const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'smooth' });
}

/** Scroll to top on route change; honor hash anchors with header offset. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      // Wait for layout after navigation.
      const t = window.setTimeout(() => scrollToHash(hash), 0);
      return () => window.clearTimeout(t);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}
