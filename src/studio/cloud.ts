import type { StudioData } from './types';
import { safeImage, validateBackup } from './storage';
import { safeFontSource } from './fontCatalog';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface CloudWorkspace { id: string; name: string; owner_id: string; revision: number; snapshot: unknown; updated_at: string }
export interface CloudReview { id: string; workspace_id: string; project_id: string; revision: number; actor_id: string; decision: 'approved' | 'changes'; note: string; created_at: string }
export interface CloudMember { workspace_id: string; user_id: string; role: 'editor' | 'reviewer' }
interface Session { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string } }
let session: Session | null = null, refreshPromise: Promise<void> | null = null;
let sdkPromise: Promise<SupabaseClient> | undefined;
const baseRevisions = new Map<string, number>();
export const cloudBaseRevision = (id: string) => baseRevisions.get(id);
export function adoptCloudBase(workspace: CloudWorkspace) { baseRevisions.set(workspace.id, workspace.revision); }
const env = import.meta.env ?? {};
const origin = (env.VITE_STUDIO_SUPABASE_URL ?? '').replace(/\/$/, ''), key = env.VITE_STUDIO_SUPABASE_PUBLISHABLE_KEY ?? '';
function publishable(value: string) {
  if (value.startsWith('sb_publishable_')) return true;
  try { return JSON.parse(atob(value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon'; } catch { return false; }
}
export const cloudConfigured = /^https:\/\/[a-z\d.-]+(?::\d+)?$/i.test(origin) && publishable(key);
function requireConfig() { if (!cloudConfigured) throw new Error('Configura URL e chiave pubblicabile Supabase dello Studio.'); }
async function sdk(): Promise<SupabaseClient> {
  requireConfig();
  return sdkPromise ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(origin, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(30000) }) },
  }));
}
async function request(path: string, init: RequestInit = {}, authenticated = true): Promise<Response> {
  requireConfig(); if (authenticated) await ensureSession();
  const headers = new Headers(init.headers); headers.set('apikey', key);
  if (authenticated) headers.set('Authorization', `Bearer ${session!.access_token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(origin + path, { ...init, headers, credentials: 'omit', signal: init.signal ?? AbortSignal.timeout(30000) });
  if (!response.ok) { let message = `Supabase: richiesta non riuscita (${response.status}).`; try { const result = await response.json(); message = result.msg || result.message || result.error_description || message; } catch {} throw new Error(message); }
  return response;
}
async function ensureSession() {
  if (!session) throw new Error('Accedi prima al workspace cloud.');
  if (session.expires_at > Date.now() + 60000) return;
  if (!refreshPromise) refreshPromise = (async () => { try { const { data, error } = await (await sdk()).auth.refreshSession({ refresh_token: session!.refresh_token }); if (error) throw error; setSession(data.session!); } catch (e) { session = null; throw e; } })().finally(() => { refreshPromise = null; });
  await refreshPromise;
}
function setSession(value: Omit<Session, 'expires_at'> & { expires_in: number }) { if (!value.access_token || !value.refresh_token || !value.user?.id || !Number.isFinite(value.expires_in) || value.expires_in <= 0) throw new Error('Sessione Supabase non valida.'); session = { ...value, expires_at: Date.now() + value.expires_in * 1000 }; }
export const cloudAuth = {
  user: () => session?.user ?? null,
  async requestCode(email: string) { const { error } = await (await sdk()).auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); if (error) throw error; },
  async verifyCode(email: string, token: string) { const { data, error } = await (await sdk()).auth.verifyOtp({ email, token, type: 'email' }); if (error) throw error; setSession(data.session!); return session!.user; },
  async signOut() { try { if (session) { const { error } = await (await sdk()).auth.signOut({ scope: 'local' }); if (error) throw error; } } finally { session = null; baseRevisions.clear(); } },
};
export async function listCloudWorkspaces(): Promise<CloudWorkspace[]> { return (await request('/rest/v1/studio_workspaces?select=id,name,owner_id,revision,updated_at&order=updated_at.desc')).json(); }
export async function getCloudWorkspace(id: string): Promise<CloudWorkspace> {
  const rows: CloudWorkspace[] = await (await request(`/rest/v1/studio_workspaces?id=eq.${encodeURIComponent(id)}&select=*`)).json(); if (!rows[0]) throw new Error('Workspace non trovato o accesso non consentito.'); return rows[0];
}
export async function listCloudReviews(id: string): Promise<CloudReview[]> { return (await request(`/rest/v1/studio_reviews?workspace_id=eq.${encodeURIComponent(id)}&order=created_at.desc&limit=100`)).json(); }
export async function submitCloudReview(workspace: CloudWorkspace, projectId: string, decision: CloudReview['decision'], note: string) {
  if (note.trim().length < 5 || note.length > 4000) throw new Error('Inserisci un riscontro da 5 a 4.000 caratteri.');
  await request('/rest/v1/studio_reviews', { method: 'POST', body: JSON.stringify({ workspace_id: workspace.id, project_id: projectId, revision: workspace.revision, actor_id: cloudAuth.user()!.id, decision, note: note.trim() }) });
}
export async function addCloudMember(id: string, userId: string, role: 'editor' | 'reviewer') {
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(userId)) throw new Error('Indica l’UUID di un utente già creato in Supabase Auth.');
  await request('/rest/v1/studio_members', { method: 'POST', body: JSON.stringify({ workspace_id: id, user_id: userId, role }) });
}
export async function listCloudMembers(id: string): Promise<CloudMember[]> { return (await request(`/rest/v1/studio_members?workspace_id=eq.${encodeURIComponent(id)}&select=*`)).json(); }
export async function removeCloudMember(id: string, userId: string) { await request(`/rest/v1/studio_members?workspace_id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`, { method: 'DELETE' }); }
async function transformImages(value: unknown, transform: (s: string) => Promise<string>): Promise<unknown> {
  if (typeof value === 'string') return transform(value);
  if (Array.isArray(value)) { const result = []; for (const item of value) result.push(await transformImages(item, transform)); return result; }
  if (value && typeof value === 'object') { const result: Record<string, unknown> = Object.create(null); for (const [k, v] of Object.entries(value)) result[k] = await transformImages(v, transform); return result; }
  return value;
}
export function companySnapshot(data: StudioData, brandId: string): StudioData {
  const brand = data.brands.find(b => b.id === brandId); if (!brand) throw new Error('Azienda non trovata.');
  return validateBackup({ version: 1, brands: [brand], projects: data.projects.filter(p => p.brandId === brandId), assets: data.assets.filter(a => a.brandId === brandId || a.scope === 'global').map(a => ({ ...a, brandId, scope: 'company' })), activeBrandId: brandId, ...(data.inspiration?{inspiration:data.inspiration.filter(n=>n.brandId===brandId)}:{}) });
}
export async function pushCloudWorkspace(data: StudioData, brandId: string, expectedRevision: number | null) {
  await ensureSession(); const local = companySnapshot(data, brandId), cache = new Map<string, string>();
  if (expectedRevision === null) {
    const shell = { ...local, brands: [{ ...local.brands[0], logo: '',fonts:[],font:'sans-serif' }], assets: [], projects: [] };
    await request('/rest/v1/studio_workspaces', { method: 'POST', body: JSON.stringify({ id: brandId, name: local.brands[0].name, owner_id: session!.user.id, snapshot: shell, revision: 1 }) });
    expectedRevision = 1;
  }
  const snapshot = await transformImages(local, async src => {
    if (!src.startsWith('data:image/')&&!src.startsWith('data:font/')) return src;
    if (!safeImage(src)&&!safeFontSource(src)) throw new Error('Asset non supportato nel workspace.');
    if (cache.has(src)) return cache.get(src)!;
    const blob = await (await fetch(src)).blob(), bytes = await blob.arrayBuffer();
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
    const path = `${brandId}/${hash}.${blob.type.split('/')[1]}`;
    // Immutable, content-addressed files. A collision means that exact image is already present.
    try { await request(`/storage/v1/object/studio-assets/${path}`, { method: 'POST', headers: { 'Content-Type': blob.type, 'x-upsert': 'false' }, body: blob }); }
    catch (e) { const exists = await request(`/storage/v1/object/authenticated/studio-assets/${path}`).catch(() => null); if (!exists) throw e; }
    const ref = 'studio-asset:' + path; cache.set(src, ref); return ref;
  });
  const body = { name: local.brands[0].name, snapshot, revision: expectedRevision + 1 };
  const response = await request(`/rest/v1/studio_workspaces?id=eq.${encodeURIComponent(brandId)}&revision=eq.${expectedRevision}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(body) });
  const rows: CloudWorkspace[] = await response.json(); if (!rows[0]) throw new Error('La versione cloud è cambiata o non hai permessi di modifica. Ricaricala prima di salvare.'); adoptCloudBase(rows[0]); return rows[0];
}
export async function hydrateCloudWorkspace(workspace: CloudWorkspace): Promise<StudioData> {
  const cache = new Map<string, string>();
  const hydrated = await transformImages(workspace.snapshot, async ref => {
    if (!ref.startsWith('studio-asset:')) return ref;
    const path = ref.slice('studio-asset:'.length);
    if (!path.startsWith(workspace.id + '/') || !/^[a-f\d-]{36}\/[a-f\d]{64}\.(png|jpeg|webp|woff2|ttf|otf)$/.test(path)) throw new Error('Riferimento asset cloud non valido.');
    if (cache.has(path)) return cache.get(path)!;
    const response = await request('/storage/v1/object/authenticated/studio-assets/' + path), blob = await response.blob();
    if (blob.size > (/\.(woff2|ttf|otf)$/.test(path)?2:12) * 1024 * 1024) throw new Error('Asset cloud troppo grande.');
    const src = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob); }); cache.set(path, src); return src;
  });
  const result = validateBackup(hydrated); if (result.brands.length !== 1 || result.brands[0].id !== workspace.id || result.assets.some(a => a.brandId !== workspace.id) || result.projects.some(p => p.brandId !== workspace.id)) throw new Error('Il workspace contiene dati di aziende differenti.'); return result;
}
