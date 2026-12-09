import { update } from 'idb-keyval';
import { loadStudio, validateBackup } from '@/studio/storage';
import { changeMarketing, loadMarketing } from './storage';
import { loadWorkspace } from '@/management/storage';
import { emptyProfile, uid, record, invalidateFrom } from './engine';
import type { StudioData } from '@/studio/types';
export async function changeStudio(mutate: (d: StudioData) => void) {
  // Initialize once, then transact against the current record rather than a stale UI snapshot.
  const initial = await loadStudio(); let result!: StudioData;
  await update<StudioData>('reflaxel-creative-studio-v1', current => { const d = current === undefined ? initial : validateBackup(current); mutate(d); result = validateBackup(d); return result; });
  return result;
}
export async function connectBrand(clientId: string, existingId = '') {
  const workspace = await loadWorkspace(), client = workspace.clients.find(c => c.id === clientId);
  if (!client) throw new Error('Cliente non trovato nel gestionale.');
  const marketing = await loadMarketing(), profile = marketing.profiles.find(p => p.clientId === clientId);
  if (profile?.brandId && profile.brandId !== existingId) throw new Error('Il cliente ha già un Brand Kit collegato.');
  if (existingId && marketing.profiles.some(p => p.clientId !== clientId && p.brandId === existingId)) throw new Error('Questo Brand Kit è già collegato a un altro cliente.');
  const brandId = existingId || uid();
  await changeStudio(d => {
    if (existingId) { const brand = d.brands.find(b => b.id === existingId); if (!brand) throw new Error('Brand Kit non trovato.'); if (!brand.email) brand.email = client.email; }
    else d.brands.push({ id: brandId, name: client.name.slice(0, 100), industry: '', accent: '#b9b0dc', background: '#f5f2eb', ink: '#292e2b', font: 'sans-serif', logo: '', description: '', cta: 'Scopri di più', hashtags: '', email: client.email });
  });
  await changeMarketing(d => {
    if (d.profiles.some(p => p.clientId !== clientId && p.brandId === brandId)) throw new Error('Brand Kit già assegnato.');
    let p = d.profiles.find(p => p.clientId === clientId); if (!p) { p = emptyProfile(clientId); d.profiles.push(p); } p.brandId = brandId;
  });
  return brandId;
}
export async function campaignContext(id: string) {
  const [m, w, studio] = await Promise.all([loadMarketing(), loadWorkspace(), loadStudio()]);
  const campaign = m.campaigns.find(c => c.id === id), profile = m.profiles.find(p => p.clientId === campaign?.clientId), client = w.clients.find(c => c.id === campaign?.clientId);
  if (!campaign || !client || !profile?.brandId || !studio.brands.some(b => b.id === profile.brandId)) throw new Error('Campagna o Brand Kit non disponibile. Apri il Marketing Workspace.');
  return { campaignId: campaign.id, campaignName: campaign.name, clientId: client.id, clientName: client.name, brandId: profile.brandId };
}
export async function linkProject(campaignId: string, projectId: string) {
  const [context, studio] = await Promise.all([campaignContext(campaignId), loadStudio()]);
  if (!studio.projects.some(p => p.id === projectId && p.brandId === context.brandId)) throw new Error('La creazione non appartiene al cliente della campagna.');
  await changeMarketing(d => {
    const c = d.campaigns.find(c => c.id === campaignId)!;
    if (!c.projectIds.includes(projectId)) { c.projectIds.push(projectId); record(d, c, c.owner, 'Creazione dello Studio collegata.'); }
  });
}
export async function invalidateChangedBrands(brandIds: string[]) {
  const current = await loadMarketing();
  if (!current.profiles.some(p => brandIds.includes(p.brandId))) return;
  await changeMarketing(d => {
    for (const profile of d.profiles.filter(p => brandIds.includes(p.brandId))) {
      profile.brandApproved = false;
      for (const c of d.campaigns.filter(c => c.clientId === profile.clientId)) {
        invalidateFrom(c, 'brand');
        record(d, c, 'Creative Studio', 'Brand Kit aggiornato nello Studio: ricontrollare identità e contenuti dipendenti.');
      }
    }
  });
}
export async function invalidateChangedProjects(projectIds: string[]) {
  const current = await loadMarketing();
  if (!current.campaigns.some(c => c.projectIds.some(id => projectIds.includes(id)))) return;
  await changeMarketing(d => {
    for (const campaign of d.campaigns.filter(c => c.projectIds.some(id => projectIds.includes(id)))) {
      for (const task of campaign.tasks.filter(t => t.definition.approval)) invalidateFrom(campaign, task.definition.id);
      record(d, campaign, 'Creative Studio', 'Creazione o caption aggiornata: ricontrollare l’approvazione e i passaggi di consegna.');
    }
  });
}
