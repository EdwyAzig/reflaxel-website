import { playbook, templateVersion } from './playbooks';
import { recommendedOperations, operationStep } from './operations/catalog';
import { inputSnapshot, storedAnswerReady, socialProfileLinks } from './fieldInputs';
import type { Campaign, MarketingData, Metric, Profile, ServiceId, Task } from './types';
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const date = () => new Date().toLocaleDateString('en-CA');
export const euro = (cents: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(cents / 100);
export function nextCampaignNumber(campaigns: Campaign[]) {
  const next=Math.max(300,...campaigns.map(c=>c.number??300))+1;
  if(!Number.isSafeInteger(next))throw new Error('Numero campagna non valido.');
  return next;
}
export function cents(value: string): number {
  const n = Number(value.replace(',', '.')); if (!Number.isFinite(n) || n < 0 || n > 10000000) throw new Error('Inserisci un importo valido e non negativo.');
  return Math.round(n * 100);
}
export function emptyData(): MarketingData { return { version: 1, revision: 0, profiles: [], campaigns: [], metrics: [], audit: [] }; }
export function emptyProfile(clientId: string): Profile { return { clientId, brandId: '', sector: '', audience: '', area: '', offer: '', competitors: '', voice: '', guidelines: '', goals: '', facebook: '', instagram: '', accountUrl: '', tracking: '', brandApproved: false }; }
export function applicable(task: Task, profile: Profile) {
  switch (task.definition.condition) {
    case 'missingBrand': return !profile.brandApproved;
    case 'missingSocial': return !(profile.facebook && profile.instagram);
    case 'socialReady': return !!(profile.facebook && profile.instagram);
    default: return true;
  }
}
export const activeTasks = (c: Campaign, p: Profile) => c.tasks.filter(t => applicable(t, p));
export function progress(c: Campaign, p: Profile) { const tasks = activeTasks(c, p); return { done: tasks.filter(t => t.status === 'done').length, total: tasks.length }; }
export function campaignStatus(c: Campaign, p: Profile) {
  const tasks = activeTasks(c, p);
  return tasks.every(t => t.status === 'done') ? 'Completata' : tasks.some(t => t.status === 'review') ? 'Da approvare' : tasks.some(t => t.status !== 'todo') ? 'In lavorazione' : 'Da iniziare';
}
export function createCampaign(input: Omit<Campaign, 'id' | 'tasks' | 'projectIds' | 'createdAt' | 'templateVersion'>, profile?: Profile): Campaign {
  if (!input.name.trim() || !input.objective.trim() || !input.owner.trim()) throw new Error('Nome, obiettivo e responsabile sono richiesti.');
  if (!input.start || !input.end || input.end < input.start) throw new Error('Controlla le date della campagna.');
  const order: Record<string, number> = { brief: 0, accounts: 1, research: 2, positioning: 3, strategy: 4, production: 5, launch: 6, optimization: 7, sales: 8, business: 9 };
  const base = playbook(input.service), allRecommended = recommendedOperations(input.service).sort((a, b) => order[a.phase] - order[b.phase]);
  const briefOperation = allRecommended.find(o => o.id === 'strategy-obiettivo-kpi');
  const brandOperation = allRecommended.find(o => o.id === 'content-visual-system');
  const reportOperation = allRecommended.find(o => o.id === 'paid-measurement-review');
  const recommended = allRecommended.filter(o => o !== briefOperation && o !== brandOperation && o !== reportOperation);
  const usesSocialProfile = allRecommended.some(o => o.id === 'content-social-profile');
  if (briefOperation) base[0] = { ...operationStep(briefOperation), id: 'brief', phase: 'Fondamenta', optional: false };
  if (brandOperation) { const position = base.findIndex(s => s.id === 'brand'); base[position] = { ...operationStep(brandOperation), id: 'brand', phase: 'Fondamenta', condition: 'missingBrand', optional: false }; }
  if (reportOperation) { const position = base.findIndex(s => s.id === 'report'); base[position] = { ...operationStep(reportOperation), id: 'report', phase: 'Risultati & miglioramento', optional: false }; }
  const preparation = recommended.filter(o => !['optimization', 'sales'].includes(o.phase)), followUp = recommended.filter(o => ['optimization', 'sales'].includes(o.phase));
  const definitions = allRecommended.length ? [
    ...base.filter(s => ['brief', 'brand', ...(usesSocialProfile ? [] : ['social-create', 'social-access'])].includes(s.id)),
    ...preparation.map(operationStep), ...base.filter(s => ['approval', 'publish'].includes(s.id)), ...followUp.map(operationStep), ...base.filter(s => s.id === 'report'),
  ] : base;
  // Research and account preparation can run together; gates depend on outputs, not list position.
  const idsByPhase = (phases: string[]) => recommended.filter(o => phases.includes(o.phase)).map(o => o.id);
  for (const s of definitions) {
    const corePhases: Record<string,string> = { brief: 'Fondamenta', brand: 'Fondamenta', 'social-create': 'Account & accessi', 'social-access': 'Account & accessi', approval: 'Approvazione', publish: 'Pubblicazione', report: 'Risultati & miglioramento' };
    if (corePhases[s.id]) s.phase = corePhases[s.id];
    if (s.id === 'brief') s.dependencies = [];
    else if (s.id === 'brand') s.dependencies = ['brief'];
    else if (s.approval) s.dependencies = ['@prelaunch'];
    else if (s.id === 'publish') s.dependencies = ['approval'];
    else if (s.id === 'report') s.dependencies = ['publish'];
    else {
      const operation = recommended.find(o => o.id === s.id);
      if (operation?.phase === 'optimization' || operation?.phase === 'sales') s.dependencies = ['publish'];
      else if (operation?.phase === 'positioning') s.dependencies = ['brief', ...idsByPhase(['research'])];
      else if (operation?.phase === 'strategy') s.dependencies = ['brief', ...idsByPhase(['research', 'positioning'])];
      else if (operation?.phase === 'production' || s.creative) s.dependencies = ['brief', 'brand', ...idsByPhase(['strategy'])];
      else s.dependencies = ['brief'];
    }
  }
  return { ...input, id: uid(), name: input.name.trim(), templateVersion, tasks: definitions.map(definition => ({ definition: structuredClone(definition), inputDefinitions:inputSnapshot(definition), status: 'todo', responses: {}, checks: [], evidence: '', operator: input.owner, updatedAt: '', reviewer: '', reviewNote: '', selectedStrategy: definition.operationId === 'content-social-profile' && profile?.facebook && profile.instagram ? 'existing' : '' })), projectIds: [], createdAt: now() };
}
export function getTask(c: Campaign, id: string) { const t = c.tasks.find(t => t.definition.id === id); if (!t) throw new Error('Attività non trovata.'); return t; }
export function blockedReason(c: Campaign, id: string, p: Profile): string {
  const list = activeTasks(c, p), index = list.findIndex(t => t.definition.id === id);
  if (index < 0) return 'Attività non necessaria per il profilo attuale.';
  const definition = list[index].definition;
  const dependencies = definition.dependencies;
  const relevant = dependencies?.includes('@prelaunch') ? list.filter(t => !['approval', 'publish', 'report'].includes(t.definition.id) && !t.definition.dependencies?.includes('publish')) : dependencies ? list.filter(t => dependencies.includes(t.definition.id)) : list.slice(0, index);
  const previous = relevant.find(t => t.status !== 'done');
  return previous ? 'Completa prima: ' + previous.definition.title : '';
}
export function record(d: MarketingData, c: Campaign, actor: string, message: string) { d.audit.push({ id: uid(), campaignId: c.id, at: now(), actor, message }); }
export function invalidateFrom(c: Campaign, id: string) {
  const affected = new Set([id]); let grew = true;
  while (grew) {
    grew = false;
    for (const t of c.tasks) {
      if (affected.has(t.definition.id)) continue;
      const deps = t.definition.dependencies;
      const prelaunchChanged = deps?.includes('@prelaunch') && c.tasks.some(a => affected.has(a.definition.id) && !['approval', 'publish', 'report'].includes(a.definition.id) && !a.definition.dependencies?.includes('publish'));
      const legacy = deps === undefined && c.tasks.findIndex(a => a.definition.id === t.definition.id) > c.tasks.findIndex(a => a.definition.id === id);
      if (prelaunchChanged || legacy || deps?.some(dep => affected.has(dep))) { affected.add(t.definition.id); grew = true; }
    }
  }
  for (const t of c.tasks.filter(t => affected.has(t.definition.id))) { if (t.status === 'done' || t.status === 'review') t.status = 'progress'; t.reviewer = ''; t.reviewNote = ''; }
}
export function saveTask(d: MarketingData, c: Campaign, id: string, input: Pick<Task, 'responses' | 'checks' | 'evidence' | 'operator' | 'selectedStrategy' | 'answers' | 'inputDefinitions'>) {
  if (!input.operator.trim()) throw new Error('Indica chi sta eseguendo il lavoro.');
  const t = getTask(c, id); if (t.status === 'done' || t.status === 'review') invalidateFrom(c, id);
  Object.assign(t, input, { status: 'progress', updatedAt: now() }); record(d, c, input.operator, 'Salvata attività: ' + t.definition.title);
}
export function completeTask(d: MarketingData, c: Campaign, id: string, p: Profile) {
  const blocked = blockedReason(c, id, p); if (blocked) throw new Error(blocked);
  const t = getTask(c, id);
  if (id === 'brand' && !p.brandId) throw new Error('Collega il Brand Kit del cliente prima di verificare l’identità.');
  if (!t.operator.trim() || t.definition.fields.some(f => f.required !== false && !storedAnswerReady(t,f.key)) || t.definition.checks.some(check => !t.checks.includes(check)) || t.evidence.trim().length < 8) throw new Error('Completa le risposte, tutte le verifiche e una prova descrittiva o un link prima di procedere.');
  if (t.definition.strategies?.length && !t.definition.strategies.some(s => s.id === t.selectedStrategy)) throw new Error('Scegli il metodo da applicare a questa attività.');
  const social=(t.definition.operationId||t.definition.id)==='content-social-profile'&&t.answers?.field1?socialProfileLinks(t.answers):null;
  if(social&&!social.facebook&&!social.instagram)throw new Error('Prepara almeno un profilo e registra il suo link prima di completare.');
  if (id === 'report' && !d.metrics.some(m => m.campaignId === c.id)) throw new Error('Registra almeno una rilevazione nella sezione Risultati.');
  t.status = t.definition.approval ? 'review' : 'done'; t.updatedAt = now();
  record(d, c, t.operator, (t.status === 'review' ? 'Richiesta revisione: ' : 'Completata: ') + t.definition.title);
  if(t.definition.operationId==='content-social-profile'||t.definition.id==='content-social-profile'){
    if(social){
      const {facebook,instagram}=social;
      if(p.facebook!==facebook||p.instagram!==instagram){p.facebook=facebook;p.instagram=instagram;
        for(const other of d.campaigns.filter(v=>v.clientId===c.clientId&&v.id!==c.id))for(const task of other.tasks.filter(v=>['content-social-profile','social-create','social-access'].includes(v.definition.id)))invalidateFrom(other,task.definition.id);
        record(d,c,t.operator,'Link dei profili social aggiornati nella scheda cliente.');
      }
    }
  }
}
export function reviewTask(d: MarketingData, c: Campaign, p: Profile, reviewer: string, note: string, approved: boolean) {
  const t = c.tasks.find(t => t.status === 'review'); if (!t) throw new Error('Nessuna attività in revisione.');
  if (blockedReason(c, t.definition.id, p)) throw new Error('Le fasi precedenti richiedono una nuova verifica.');
  if (!reviewer.trim() || note.trim().length < 8) throw new Error('Indica il revisore e una nota che documenti l’esito.');
  t.status = approved ? 'done' : 'progress'; t.reviewer = reviewer.trim(); t.reviewNote = note.trim(); t.updatedAt = now();
  record(d, c, reviewer, (approved ? 'Approvazione registrata: ' : 'Revisione richiesta: ') + note);
}
export function calculateScenario(mediaCents: number, cpcCents: number, rate: number, feeCents = 0) {
  if (![mediaCents, cpcCents, rate, feeCents].every(Number.isFinite) || mediaCents < 0 || cpcCents <= 0 || rate <= 0 || rate > 100 || feeCents < 0) return null;
  const clicks = mediaCents / cpcCents, leads = clicks * rate / 100;
  return { clicks, leads, cplCents: leads > 0 ? mediaCents / leads : null, totalCplCents: leads > 0 ? (mediaCents + feeCents) / leads : null };
}
export function metricTotals(metrics: Metric[]) {
  const totals = metrics.reduce((a, m) => ({ spend: a.spend + m.spendCents, revenue: a.revenue + m.revenueCents, impressions: a.impressions + m.impressions, clicks: a.clicks + m.clicks, leads: a.leads + m.leads, customers: a.customers + m.customers }), { spend: 0, revenue: 0, impressions: 0, clicks: 0, leads: 0, customers: 0 });
  return { ...totals, cpl: totals.leads ? totals.spend / totals.leads : null, roas: totals.spend ? totals.revenue / totals.spend : null };
}
export function addMetric(d: MarketingData, metric: Omit<Metric, 'id' | 'createdAt'>) {
  if (!d.campaigns.some(c => c.id === metric.campaignId) || !metric.from || !metric.to || metric.from > metric.to) throw new Error('Seleziona una campagna e un periodo valido.');
  if (d.metrics.some(m => m.campaignId === metric.campaignId && m.from <= metric.to && m.to >= metric.from)) throw new Error('Esiste già una rilevazione per parte di questo periodo. Usa intervalli separati per evitare doppi conteggi.');
  if (['spendCents', 'impressions', 'clicks', 'leads', 'customers', 'revenueCents'].some(k => !Number.isSafeInteger(metric[k as keyof typeof metric]) || Number(metric[k as keyof typeof metric]) < 0) || !metric.decision.trim()) throw new Error('Inserisci KPI non negativi e una decisione.');
  d.metrics.push({ ...metric, id: uid(), createdAt: now() });
}
export function serviceIsPaid(id: ServiceId) { return ['meta', 'google', 'tiktok'].includes(id); }
