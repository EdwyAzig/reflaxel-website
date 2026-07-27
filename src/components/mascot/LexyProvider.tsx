import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useLexyCompanion, type LexyCompanionState } from './useLexyCompanion';
import { prefetchLexySprites } from './lexySprites';

const LexyContext = createContext<LexyCompanionState | null>(null);

export function LexyProvider({ children }: { children: ReactNode }) {
  const companion = useLexyCompanion();

  useEffect(() => {
    prefetchLexySprites('/assets/lexy.svg');
  }, []);

  return <LexyContext.Provider value={companion}>{children}</LexyContext.Provider>;
}

export function useLexy(): LexyCompanionState {
  const ctx = useContext(LexyContext);
  if (!ctx) throw new Error('useLexy must be used within LexyProvider');
  return ctx;
}

export function useLexyOptional(): LexyCompanionState | null {
  return useContext(LexyContext);
}

/** @deprecated Use useLexyOptional */
export const useLexyContext = useLexyOptional;
