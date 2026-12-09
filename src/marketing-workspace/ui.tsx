import { useWorkLanguage } from './language';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Workspace } from '@/management/types';
import type { StudioData } from '@/studio/types';
import type { MarketingData, Profile, Campaign } from './types';
export interface Bundle { management: Workspace; studio: StudioData; marketing: MarketingData }
export interface ViewProps {
  bundle: Bundle; clientId: string; profile: Profile; campaigns: Campaign[]; saving: boolean;
  go: (view: string, extras?: Record<string, string>) => void;
  act: (mutate: (d: MarketingData) => void, message?: string) => Promise<boolean>;
  run: (work: () => Promise<unknown>, message?: string) => Promise<boolean>;
  newCampaign: (service?: string) => void; newMetric: (campaignId?: string) => void;
}
export function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
 const {t:uiText}=useWorkLanguage();
 return <label className={'mw-field' + (wide ? uiText(" mw-wide") : '')}><span>{label}</span>{children}</label>; }
export function Modal({ title, close, children, busy }: { title: string; close: () => void; children: ReactNode; busy: boolean }) {
 const {t:uiText}=useWorkLanguage();

  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="mw-dialog" onCancel={e => { e.preventDefault(); if (!busy) close(); }} aria-labelledby="mw-dialog-title"><header><div><span className="mw-eyebrow">{uiText("RE: MARKETING WORKSPACE")}</span><h2 id="mw-dialog-title">{title}</h2></div><button type="button" className="mw-icon" aria-label={uiText("Chiudi finestra")} disabled={busy} onClick={close}><X size={20}/></button></header>{children}</dialog>;
}
