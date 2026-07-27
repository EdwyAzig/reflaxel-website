import React, { useEffect } from 'react';

/** Scrolla tutti i contenitori scrollabili dell'app (main + shell mobile + window). */
export function scrollAppToTop(behavior: ScrollBehavior = 'auto') {
  document.getElementById('main-scroll-area')?.scrollTo({ top: 0, behavior });
  document.getElementById(MOBILE_SCREEN_SCROLL_ID)?.scrollTo({ top: 0, behavior });
  window.scrollTo({ top: 0, behavior });
}

/** Reset scroll quando cambiano dipendenze di navigazione (tab, view, ordine, …). */
export function useScrollToTop(deps: React.DependencyList, behavior: ScrollBehavior = 'auto') {
  useEffect(() => {
    scrollAppToTop(behavior);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Altezza tab bar globale — usata anche da dock/barre pagina */
export const MOBILE_TAB_BAR_CSS = 'calc(3.5rem + env(safe-area-inset-bottom, 0px))';

/** Spazio riservato sopra barre fisse in fondo (bottom bar / dock) */
export const MOBILE_BOTTOM_BAR_CSS = 'calc(5.5rem + env(safe-area-inset-bottom, 0px))';

interface MobileAppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: React.ReactNode;
}

export const MobileAppBar: React.FC<MobileAppBarProps> = ({
  title,
  subtitle,
  onBack,
  backLabel = 'Indietro',
  rightSlot,
}) => (
  <header
    className="mobile-app-bar shrink-0 z-10"
    style={{ paddingTop: 'max(0px, env(safe-area-inset-top))' }}
  >
    <div className="flex items-center gap-2 px-4 min-h-[52px]">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 font-bold text-sm min-h-[44px] px-1 active:opacity-70"
          style={{ color: 'var(--brand-primary-dark)' }}
        >
          ← {backLabel}
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="mobile-app-bar__title truncate">{title}</h1>
        {subtitle && <p className="mobile-app-bar__subtitle truncate">{subtitle}</p>}
      </div>
      {rightSlot && <div className="shrink-0 flex items-center gap-1">{rightSlot}</div>}
    </div>
  </header>
);

export const MobileIconButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  label: string;
  className?: string;
}> = ({ children, onClick, label, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`mobile-icon-btn ${className}`}
  >
    {children}
  </button>
);

interface MobileScreenProps {
  appBar?: React.ReactNode;
  children: React.ReactNode;
  bottom?: React.ReactNode;
  className?: string;
}

export const MOBILE_SCREEN_SCROLL_ID = 'mobile-screen-scroll';

export const MobileScreen: React.FC<MobileScreenProps> = ({
  appBar,
  children,
  bottom,
  className = '',
}) => (
  <div className={`mobile-screen flex flex-col flex-1 min-h-0 w-full ${className}`}>
    {appBar}
    <div
      id={MOBILE_SCREEN_SCROLL_ID}
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y"
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        scrollPaddingBottom: bottom
          ? 'calc(var(--mobile-bottom-bar-padding, 5.5rem) + var(--mobile-keyboard-inset, 0px) + 1rem)'
          : '1rem',
      }}
    >
      <div
        className="px-4 py-4 max-w-full"
        style={{
          paddingBottom: bottom
            ? 'calc(var(--mobile-bottom-bar-padding, 5.5rem) + var(--mobile-keyboard-inset, 0px))'
            : undefined,
        }}
      >
        {children}
      </div>
    </div>
    {bottom}
  </div>
);

export const MobileBottomDock: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div
    className={`fixed left-0 right-0 z-40 px-4 py-3 bg-white/95 border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] ${className}`}
    style={{
      bottom: 'max(var(--mobile-tab-bar-height, 0px), var(--mobile-keyboard-inset, 0px))',
      paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      WebkitBackdropFilter: 'blur(12px)',
      backdropFilter: 'blur(12px)',
      transform: 'translateZ(0)',
    }}
  >
    {children}
  </div>
);
