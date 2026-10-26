import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useLexyCompanion, type LexyCompanionState } from './useLexyCompanion';
import { prefetchLexySprites } from './lexySprites';
/** Lexy is paused, not removed. Set true to restore the companion and its behavior. */
export const LEXY_ENABLED = false;
const LexyContext = createContext<LexyCompanionState | null>(null);
function EnabledLexyProvider({ children }: { children: ReactNode }) {
  const companion = useLexyCompanion();
  useEffect(() => { prefetchLexySprites('/assets/lexy.svg'); }, []);
  return <LexyContext.Provider value={companion}>{children}</LexyContext.Provider>;
}
export function LexyProvider({ children }: { children: ReactNode }) {
  if (LEXY_ENABLED) return <EnabledLexyProvider>{children}</EnabledLexyProvider>;
  return <LexyContext.Provider value={null}>{children}</LexyContext.Provider>;
}
export function useLexy(): LexyCompanionState {
  const ctx = useContext(LexyContext);
  if (!ctx) throw new Error('useLexy must be used within an enabled LexyProvider');
  return ctx;
}
export function useLexyOptional(): LexyCompanionState | null { return useContext(LexyContext); }
/** @deprecated Use useLexyOptional */
export const useLexyContext = useLexyOptional;
