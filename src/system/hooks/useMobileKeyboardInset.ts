import { useEffect } from 'react';

function updateKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv) {
    document.documentElement.style.setProperty('--mobile-keyboard-inset', '0px');
    return;
  }
  const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty('--mobile-keyboard-inset', `${inset}px`);
}

function scrollFocusedInputIntoView(e: FocusEvent) {
  const target = e.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) {
    return;
  }
  // Ritardo breve per iOS: attende l'apertura tastiera, scroll istantaneo (no bounce)
  window.setTimeout(() => {
    target.scrollIntoView({ block: 'center', behavior: 'auto' });
  }, 320);
}

/** Sincronizza --mobile-keyboard-inset e scroll automatico degli input con tastiera virtuale. */
export function useMobileKeyboardInset(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    updateKeyboardInset();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateKeyboardInset);
    vv?.addEventListener('scroll', updateKeyboardInset);
    document.addEventListener('focusin', scrollFocusedInputIntoView);

    return () => {
      vv?.removeEventListener('resize', updateKeyboardInset);
      vv?.removeEventListener('scroll', updateKeyboardInset);
      document.removeEventListener('focusin', scrollFocusedInputIntoView);
      document.documentElement.style.setProperty('--mobile-keyboard-inset', '0px');
    };
  }, [enabled]);
}
