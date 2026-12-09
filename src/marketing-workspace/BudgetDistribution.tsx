import { useWorkLanguage } from './language';
import { useState } from 'react';
import { Save, Target } from 'lucide-react';
import { Field, type ViewProps } from './ui';
import { euro, record } from './engine';
import type { Campaign } from './types';
export function BudgetDistribution(p: ViewProps & { campaign: Campaign; cpc: number; rate: number }) {
 const {t:uiText}=useWorkLanguage();

  const { campaign: c } = p;
  const [target, setTarget] = useState(c.allocation ? String(c.allocation.targetLeads) : ''), [variants, setVariants] = useState(c.allocation ? String(c.allocation.variants) : ''), [reserve, setReserve] = useState(c.allocation ? String(c.allocation.reservePct) : '');
  const requiredBudget = p.cpc > 0 && p.rate > 0 && p.rate <= 100 && Number(target) > 0 ? Number(target) / (p.rate / 100) * p.cpc * 100 : null;
  const validSplit = Number.isSafeInteger(Number(variants)) && Number(variants) > 0 && Number(variants) <= 100 && reserve !== '' && Number(reserve) >= 0 && Number(reserve) <= 100;
  const perVariant = validSplit ? c.mediaCents * (1 - Number(reserve) / 100) / Number(variants) : null;
  return <section className="mw-budget-distribution"><h3>{uiText("Quanto serve. Come lo distribuiamo.")}</h3><p className="mw-muted">{uiText("Parti da un obiettivo e da ipotesi documentate. Definisci tu quante varianti confrontare e quanta riserva conservare.")}</p><div className="mw-form-grid"><Field label="Contatti obiettivo del mese"><input type="number" min="1" step="1" value={target} onChange={e => setTarget(e.target.value)}/></Field><Field label="Varianti da confrontare nello stesso test"><input type="number" min="1" max="100" step="1" value={variants} onChange={e => setVariants(e.target.value)}/></Field><Field label="Riserva per i test successivi (%)"><input type="number" min="0" max="100" step="0.01" value={reserve} onChange={e => setReserve(e.target.value)}/></Field></div><div className="mw-budget-answers">{requiredBudget !== null && <div><span>{uiText("Budget media necessario sotto queste ipotesi")}</span><strong>{euro(requiredBudget)}</strong><small>{Number(target)} {uiText("contatti × CPC / conversione. I contatti effettivi possono essere diversi.")}</small></div>}{perVariant !== null && <div><span>{uiText("Quota aritmetica per variante")}</span><strong>{euro(perVariant)}</strong><small>{uiText("Su")}{euro(c.mediaCents)} {uiText("media concordati; riserva")}{euro(c.mediaCents * Number(reserve) / 100)}{uiText(". La piattaforma può distribuire diversamente la spesa.")}</small></div>}</div><button className="mw-button" disabled={p.saving || !Number.isSafeInteger(Number(target)) || Number(target) < 1 || !validSplit} onClick={() => p.act(d => { const campaign = d.campaigns.find(v => v.id === c.id)!; campaign.allocation = { targetLeads: Number(target), variants: Number(variants), reservePct: Number(reserve) }; record(d, campaign, campaign.owner, uiText("Obiettivo e suddivisione del budget documentati.")); }, uiText("Obiettivo e quote di test salvati."))}><Save size={15}/> {uiText("Salva obiettivo e quote")}</button></section>;
}
