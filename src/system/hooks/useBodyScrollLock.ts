import { useEffect } from 'react';

/** Blocca lo scroll del body mentre un overlay (sheet/modal) è aperto. */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return undefined;

    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev || '';
    };
  }, [locked]);
}
