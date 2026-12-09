import { createStore, update } from 'idb-keyval';
import { emptyData } from './engine';
import { validAnswer, validInputDefinition } from './fieldInputs';
import type { MarketingData } from './types';
const db = createStore('reflaxel-marketing-v1', 'workspace');
const key = 'workspace';
const event = 'reflaxel-marketing-changed';
const channel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(event) : undefined;
channel?.addEventListener('message', () => window.dispatchEvent(new Event(event)));
const text = (s: unknown, max = 30000): s is string => typeof s === 'string' && s.length <= max;
const fail = (): never => { throw new Error('Archivio marketing non valido. Nessun dato è stato sostituito.'); };
const array = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const num = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export function validateMarketing(input: unknown): MarketingData {
  if (!input || typeof input !== 'object') return fail(); const d = input as MarketingData;
  if (d.version !== 1 || !num(d.revision) || !array(d.profiles, 10000) || !array(d.campaigns, 10000) || !array(d.metrics, 50000) || !array(d.audit, 100000)) return fail();
  const profileIds = new Set<string>(), campaignIds = new Set<string>(), metricIds = new Set<string>();
  for (const p of d.profiles) {
    if (!p || !text(p.clientId, 100) || !p.clientId || profileIds.has(p.clientId) || typeof p.brandApproved !== 'boolean') return fail();
    for (const k of ['brandId', 'sector', 'audience', 'area', 'offer', 'competitors', 'voice', 'guidelines', 'goals', 'facebook', 'instagram', 'accountUrl', 'tracking'] as const) if (!text(p[k])) return fail();
    profileIds.add(p.clientId);
  }
  for (const c of d.campaigns) {
    if (!c || !text(c.id, 100) || !c.id || campaignIds.has(c.id) || !profileIds.has(c.clientId) || !['social', 'meta', 'google', 'seo', 'tiktok', 'email'].includes(c.service) || !['beginner', 'intermediate', 'advanced'].includes(c.level) || !num(c.mediaCents) || !num(c.feeCents) || !array(c.projectIds, 5000) || !c.projectIds.every(v => text(v, 100)) || new Set(c.projectIds).size !== c.projectIds.length || !array(c.tasks, 100) || !c.tasks.length) return fail();
    for (const k of ['name', 'planId', 'objective', 'owner', 'start', 'end', 'templateVersion', 'createdAt'] as const) if (!text(c[k])) return fail();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.start) || !/^\d{4}-\d{2}-\d{2}$/.test(c.end) || c.start > c.end) return fail();
    const taskIds = new Set<string>();
    for (const t of c.tasks) {
      if (!t || !['todo', 'progress', 'review', 'done'].includes(t.status) || !t.responses || typeof t.responses !== 'object' || !Object.values(t.responses).every(v => text(v)) || !array(t.checks, 100) || !t.checks.every(v => text(v))) return fail();
      for (const k of ['evidence', 'operator', 'updatedAt', 'reviewer', 'reviewNote'] as const) if (!text(t[k])) return fail();
      const s = t.definition;
      if (!s || !text(s.id, 100) || !s.id || taskIds.has(s.id) || !text(s.phase) || !text(s.title) || !text(s.goal) || !array(s.instructions, 100) || !s.instructions.every(v => text(v)) || !array(s.checks, 100) || !s.checks.every(v => text(v)) || !array(s.fields, 100) || !s.fields.every(f => f && text(f.key, 100) && text(f.label)) || !array(s.sources, 100) || !s.sources.every(r => r && text(r.lessonId, 100) && text(r.sectionId, 300) && text(r.version, 100)) || (s.condition !== undefined && !['missingBrand', 'missingSocial', 'socialReady'].includes(s.condition))) return fail();
      if (s.dependencies !== undefined && (!array(s.dependencies, 100) || !s.dependencies.every(v => text(v, 100)))) return fail();
      if (s.levelInstructions !== undefined && (!s.levelInstructions || !['beginner', 'intermediate', 'advanced'].every(l => array(s.levelInstructions![l as 'beginner'], 100) && s.levelInstructions![l as 'beginner'].every(v => text(v))))) return fail();
      if (s.strategies !== undefined && (!array(s.strategies, 100) || !s.strategies.every(v => v && text(v.id, 100) && text(v.name) && text(v.when) && array(v.steps, 100) && v.steps.every(v => text(v))))) return fail();
      if (s.links !== undefined && (!array(s.links, 100) || !s.links.every(v => v && text(v.label) && text(v.url, 3000) && /^https?:\/\//.test(v.url)))) return fail();
      if (s.fields.some(f => (f.type !== undefined && !['text', 'textarea', 'number', 'url'].includes(f.type)) || (f.help !== undefined && !text(f.help)) || (f.placeholder !== undefined && !text(f.placeholder)) || (f.required !== undefined && typeof f.required !== 'boolean')) || new Set(s.fields.map(f => f.key)).size !== s.fields.length) return fail();
      if (t.selectedStrategy !== undefined && !text(t.selectedStrategy, 200)) return fail();
      if(t.inputDefinitions!==undefined&&(!t.inputDefinitions||typeof t.inputDefinitions!=='object'||Array.isArray(t.inputDefinitions)||Object.entries(t.inputDefinitions).some(([key,value])=>!s.fields.some(f=>f.key===key)||!validInputDefinition(value))))return fail();
      if(t.answers!==undefined&&(!t.answers||typeof t.answers!=='object'||Array.isArray(t.answers)||Object.entries(t.answers).some(([key,value])=>!t.inputDefinitions?.[key]||!validAnswer(value,t.inputDefinitions[key]))))return fail();
      taskIds.add(s.id);
    }
    campaignIds.add(c.id);
    if (c.number !== undefined && (!num(c.number) || c.number < 301 || d.campaigns.some(v => v.id !== c.id && v.number === c.number))) return fail();
    if (c.objectivePreset !== undefined && !['requests','sales','visits','awareness'].includes(c.objectivePreset)) return fail();
    if (c.contractMonths !== undefined && ![3,6].includes(c.contractMonths)) return fail();
    if (c.planner && (![c.planner.cpcCents, c.planner.marginCents].every(num) || c.planner.cpcCents <= 0 || !Number.isFinite(c.planner.rate) || c.planner.rate <= 0 || c.planner.rate > 100 || !Number.isFinite(c.planner.closeRate) || c.planner.closeRate < 0 || c.planner.closeRate > 100)) return fail();
    if (c.allocation && (!num(c.allocation.targetLeads) || c.allocation.targetLeads < 1 || !num(c.allocation.variants) || c.allocation.variants < 1 || c.allocation.variants > 100 || !Number.isFinite(c.allocation.reservePct) || c.allocation.reservePct < 0 || c.allocation.reservePct > 100)) return fail();
    for (const t of c.tasks) if (t.definition.dependencies?.some(dep => dep !== '@prelaunch' && !taskIds.has(dep))) return fail();
  }
  for (const m of d.metrics) {
    if (!m || !text(m.id, 100) || metricIds.has(m.id) || !campaignIds.has(m.campaignId) || !text(m.from, 10) || !text(m.to, 10) || !/^\d{4}-\d{2}-\d{2}$/.test(m.from) || !/^\d{4}-\d{2}-\d{2}$/.test(m.to) || m.from > m.to || !text(m.decision) || !text(m.createdAt)) return fail();
    if (![m.spendCents, m.impressions, m.clicks, m.leads, m.customers, m.revenueCents].every(num)) return fail(); metricIds.add(m.id);
  }
  for (const id of campaignIds) { const periods = d.metrics.filter(m => m.campaignId === id).sort((a,b) => a.from.localeCompare(b.from)); if (periods.some((m,i) => i > 0 && periods[i-1].to >= m.from)) return fail(); }
  for (const a of d.audit) if (!a || !text(a.id, 100) || !campaignIds.has(a.campaignId) || !text(a.at) || !text(a.actor) || !text(a.message)) return fail();
  return structuredClone(d);
}
export async function loadMarketing() { let result!: MarketingData; await update<MarketingData>(key, current => { result = current === undefined ? emptyData() : validateMarketing(current); return result; }, db); return result; }
export async function changeMarketing(mutate: (d: MarketingData) => void) {
  let result!: MarketingData;
  await update<MarketingData>(key, current => { const d = current === undefined ? emptyData() : validateMarketing(current); mutate(d); d.revision++; result = validateMarketing(d); return result; }, db);
  window.dispatchEvent(new Event(event)); channel?.postMessage('changed'); return result;
}
export function watchMarketing(read: () => void) { window.addEventListener(event, read); return () => window.removeEventListener(event, read); }
export async function replaceMarketing(input: unknown) { const next = validateMarketing(input); return changeMarketing(d => Object.assign(d, next, { revision: d.revision })); }
