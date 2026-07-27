/** Allineato al breakpoint Tailwind `md:` (768px): mobile = larghezza < 768px */
export const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

export const isMobileViewport = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia(MOBILE_MEDIA_QUERY).matches;
