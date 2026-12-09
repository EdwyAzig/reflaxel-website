import { useWorkLanguage } from './language';
import { lazy, Suspense, useState } from 'react';
const MethodMaintenance = lazy(() => import('./MethodMaintenance').then(m => ({ default: m.MethodMaintenance })));
import { ArrowDownToLine, ArrowUpRight, Database, Upload } from 'lucide-react';
import { loadWorkspace, importWorkspace, downloadJson } from '@/management/storage';
import { validateWorkspace } from '@/management/validation';
import { loadStudio, saveStudio, validateBackup } from '@/studio/storage';
import { loadMarketing, replaceMarketing, validateMarketing } from './storage';
import { Field, type Bundle, type ViewProps } from './ui';
interface BackupFile extends Bundle { format: 'reflaxel-marketing-bundle'; version: 1; exportedAt: string }
export function validateBundle(input: unknown): BackupFile {
  if (!input || typeof input !== 'object') throw new Error('Backup non leggibile.'); const raw = input as BackupFile;
  if (raw.format !== 'reflaxel-marketing-bundle' || raw.version !== 1) throw new Error('Scegli un backup completo esportato dal Marketing Workspace.');
  const management = validateWorkspace(raw.management), studio = validateBackup(raw.studio), marketing = validateMarketing(raw.marketing);
  for (const p of marketing.profiles) if (!management.clients.some(c => c.id === p.clientId) || p.brandId && !studio.brands.some(b => b.id === p.brandId)) throw new Error('Il backup contiene collegamenti cliente/brand mancanti.');
  const brands = marketing.profiles.filter(p => p.brandId).map(p => p.brandId); if (new Set(brands).size !== brands.length) throw new Error('Un Brand Kit è assegnato a più clienti.');
  for (const c of marketing.campaigns) { const brandId = marketing.profiles.find(p => p.clientId === c.clientId)?.brandId; if (c.projectIds.some(id => !studio.projects.some(p => p.id === id && p.brandId === brandId))) throw new Error('Il backup contiene creazioni estranee alla campagna.'); }
  return { format: 'reflaxel-marketing-bundle', version: 1, exportedAt: String(raw.exportedAt || ''), management, studio, marketing };
}
async function snapshot(): Promise<BackupFile> { const [management, studio, marketing] = await Promise.all([loadWorkspace(), loadStudio(), loadMarketing()]); return { format: 'reflaxel-marketing-bundle', version: 1, exportedAt: new Date().toISOString(), management, studio, marketing }; }
export function Backup(p: ViewProps) {
 const {t:uiText}=useWorkLanguage();

  const [pending, setPending] = useState<BackupFile | null>(null), [error, setError] = useState(''), [showAnalysis, setShowAnalysis] = useState(false);
  const exportAll = () => p.run(async () => downloadJson(await snapshot(), 'reflaxel-workspace-completo-' + new Date().toISOString().slice(0, 10) + '.json'), 'Backup completo preparato per il download.');
  const inspect = async (file?: File) => {
    setError(''); setPending(null); if (!file) return;
    try { if (file.size > 200 * 1024 * 1024) throw new Error('Il backup supera 200 MB.'); setPending(validateBundle(JSON.parse(await file.text()))); } catch (e) { setError(e instanceof Error ? e.message : 'Backup non valido.'); }
  };
  return <><div className="mw-section-intro"><div><span className="mw-eyebrow">{uiText("UN ARCHIVIO DA PORTARE CON TE.")}</span><h2>{uiText("Il lavoro resta tuo.")}</h2><p>{uiText("Marketing, gestionale e Studio: un backup completo conserva anche i collegamenti.")}</p></div><Database size={36}/></div><div className="mw-next-grid"><section className="mw-card mw-backup-card"><ArrowDownToLine size={28}/><h2>{uiText("Esporta tutto.")}</h2><p>{uiText("Anagrafiche, materiali, Brand Kit, creazioni, campagne e risultati del browser attuale, per tutti i clienti.")}</p><button className="mw-button mw-primary" disabled={p.saving} onClick={exportAll}>{uiText("Scarica backup completo")}<ArrowDownToLine size={16}/></button></section><section className="mw-card mw-backup-card"><Upload size={28}/><h2>{uiText("Ripristina un backup.")}</h2><p>{uiText("Prima controlliamo formato e collegamenti. Il ripristino sostituisce i tre archivi dopo aver scaricato una copia di quelli attuali.")}</p><label className="mw-button">{uiText("Scegli file JSON")}<Upload size={16}/><input type="file" accept="application/json,.json" className="mw-file-input" disabled={p.saving} onChange={e => { inspect(e.target.files?.[0]); e.target.value = ''; }}/></label></section></div>{error && <p className="mw-alert mw-error" role="alert">{error}</p>}{pending && <section className="mw-card mw-restore"><h2>{uiText("Backup verificato.")}</h2><p>{pending.management.clients.length} {uiText("clienti ·")}{pending.studio.brands.length} {uiText("brand ·")}{pending.studio.projects.length} {uiText("creazioni ·")}{pending.marketing.campaigns.length} {uiText("campagne ·")}{pending.marketing.metrics.length} {uiText("rilevazioni.")}</p><p>{uiText("Il ripristino sostituirà i dati attuali di tutti i clienti. Chiudi le altre schede del gestionale e dello Studio e conserva il backup precedente che verrà scaricato.")}</p><form onSubmit={async e => {
    e.preventDefault(); const f = new FormData(e.currentTarget); if (f.get('confirm') !== 'RIPRISTINA') { setError(uiText("Scrivi RIPRISTINA per confermare la sostituzione.")); return; }
    const ok = await p.run(async () => {
      const previous = await snapshot(); downloadJson(previous, 'reflaxel-prima-ripristino-' + Date.now() + ".json");
      try { await importWorkspace(pending.management); await saveStudio(pending.studio); await replaceMarketing(pending.marketing); }
      catch (cause) { try { await importWorkspace(previous.management); await saveStudio(previous.studio); await replaceMarketing(previous.marketing); } catch { throw new Error(uiText("Ripristino interrotto. Usa la copia precedente appena scaricata per recuperare tutti gli archivi.")); } throw cause; }
    }, uiText("Backup completo ripristinato.")); if (ok) setPending(null);
  }}><Field label={uiText("Scrivi RIPRISTINA per sostituire gli archivi")}><input name="confirm" required autoComplete="off" pattern={uiText("RIPRISTINA")}/></Field><div className="mw-form-actions"><button className="mw-button" type="button" disabled={p.saving} onClick={() => setPending(null)}>{uiText("Annulla")}</button><button className="mw-button mw-primary" disabled={p.saving}>{uiText("Ripristina gli archivi")}<ArrowUpRight size={16}/></button></div></form></section>}<section className="mw-card mw-archive-note"><span className="mw-tag">{uiText("Edizione locale · nessuna sincronizzazione remota")}</span><h2>{uiText("Lo stesso browser. Lo stesso spazio.")}</h2><p>{uiText("I dati sono legati a questo profilo browser e all’origine del sito. Cambiando dispositivo, porta o dominio si apre un archivio diverso. Il backup contiene informazioni di tutti i clienti: conservalo nel tuo archivio di lavoro.")}</p><p>{uiText("Le approvazioni registrano nomi e riscontri locali. Autenticazione, ruoli server, collaborazione e collegamenti automatici alle piattaforme appartengono alla successiva edizione condivisa.")}</p></section><div style={{marginTop:23}}><button className="mw-text-button" onClick={()=>setShowAnalysis(v=>!v)}>{uiText("Controlla la base operativa e le fonti")}<ArrowUpRight size={14}/></button></div>{showAnalysis&&<Suspense fallback={<p className="mw-muted">{uiText("Carico l’analisi delle fonti…")}</p>}><MethodMaintenance/></Suspense>}</>;
}
