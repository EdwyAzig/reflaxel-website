import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, BookOpen, Search } from 'lucide-react';
import { lessons } from './playbooks';
import type { Lesson } from './types';
const modules = import.meta.glob('../../ReFlaxel Marketing/Marketing Knowledge/*.md', { query: '?raw', import: 'default' });
const cache = new Map<string, Promise<string>>();
export function loadLesson(lesson: Lesson) {
  if (!cache.has(lesson.id)) {
    const loader = modules['../../ReFlaxel Marketing/Marketing Knowledge/' + lesson.file];
    cache.set(lesson.id, loader ? loader().then(v => String(v)) : Promise.reject(new Error('File originale non disponibile.')));
  }
  return cache.get(lesson.id)!;
}
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return /^https?:\/\//.test(link[2]) ? <a key={i} href={link[2]} target="_blank" rel="noreferrer">{link[1]} ↗</a> : <span key={i}>{link[1]} ({link[2]})</span>;
    return part;
  });
}
function Markdown({ raw, lesson }: { raw: string; lesson: Lesson }) {
  const lines = raw.split(/\r?\n/), content: ReactNode[] = []; let start = 0;
  if (lines[0] === '---') { start = lines.findIndex((l, i) => i > 0 && l === '---') + 1; }
  for (let i = start; i < lines.length; i++) {
    const line = lines[i], key = i, heading = lesson.sections.find(s => s.line === i + 1);
    if (heading) { const Tag = ('h' + Math.min(heading.depth + 1, 6)) as 'h2'; content.push(<Tag id={heading.id} key={key}>{inline(heading.title)}</Tag>); }
    else if (/^\s*(```|~~~)/.test(line)) { const fence = line.trim().slice(0, 3), block: string[] = []; while (++i < lines.length && !lines[i].trim().startsWith(fence)) block.push(lines[i]); content.push(<pre key={key}><code>{block.join('\n')}</code></pre>); }
    else if (/^\s*[-*_]{3,}\s*$/.test(line)) content.push(<hr key={key}/>);
    else if (/^\s*\|/.test(line)) {
      const rows = [line]; while (i + 1 < lines.length && /^\s*\|/.test(lines[i + 1])) rows.push(lines[++i]);
      const cells = (s: string) => s.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      content.push(<div className="mw-table-scroll" key={key}><table><thead><tr>{cells(rows[0]).map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead><tbody>{rows.slice(1).filter(r => !/^\s*\|?[\s:|-]+$/.test(r)).map((r, n) => <tr key={n}>{cells(r).map((c, n) => <td key={n}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);
    } else if (/^\s*[-*+]\s/.test(line)) {
      const items = [line]; while (i + 1 < lines.length && /^\s*[-*+]\s/.test(lines[i + 1])) items.push(lines[++i]);
      content.push(<ul key={key}>{items.map((v, n) => <li key={n}>{inline(v.replace(/^\s*[-*+]\s/, ''))}</li>)}</ul>);
    } else if (/^\s*\d+[.)]\s/.test(line)) {
      const items = [line]; while (i + 1 < lines.length && /^\s*\d+[.)]\s/.test(lines[i + 1])) items.push(lines[++i]);
      content.push(<ol key={key}>{items.map((v, n) => <li key={n}>{inline(v.replace(/^\s*\d+[.)]\s/, ''))}</li>)}</ol>);
    } else if (line.startsWith('>')) content.push(<blockquote key={key}>{inline(line.replace(/^>\s?/, ''))}</blockquote>);
    else if (line.trim()) { const parts = [line]; while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#{1,6}\s|\s*[-*+>|`~]|\s*\d+[.)]\s)/.test(lines[i + 1])) parts.push(lines[++i]); content.push(<p key={key}>{inline(parts.join('\n'))}</p>); }
  }
  return <article className="mw-markdown">{content}</article>;
}
export function Knowledge({ lessonId, sectionId, open }: { lessonId?: string; sectionId?: string; open: (lesson?: string, section?: string) => void }) {
  const [search, setSearch] = useState(''), [category, setCategory] = useState('all'), [full, setFull] = useState(false), [bodyMatches, setBodyMatches] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const [raw, setRaw] = useState(''), [error, setError] = useState('');
  const selected = lessons.find(l => l.id === lessonId);
  useEffect(() => { let alive = true; setRaw(''); setError(''); if (selected) loadLesson(selected).then(text => { if (alive) setRaw(text); }).catch(e => { if (alive) setError(e.message); }); return () => { alive = false; }; }, [selected]);
  useEffect(() => { if (raw && sectionId) document.getElementById(sectionId)?.scrollIntoView({ block: 'start' }); }, [raw, sectionId]);
  useEffect(() => { let alive = true; if (!full || !search.trim()) { setBusy(false); return; } setBusy(true); Promise.all(lessons.map(async l => (await loadLesson(l)).toLowerCase().includes(search.toLowerCase()) ? l.id : '')).then(ids => { if (alive) { setBodyMatches(ids); setBusy(false); } }).catch(() => { if (alive) { setError('Ricerca integrale non disponibile.'); setBusy(false); } }); return () => { alive = false; }; }, [full, search]);
  if (selected) return <><button className="mw-text-button" onClick={() => open()}><ArrowLeft size={16}/> Tutte le lezioni</button><div className="mw-lesson-layout"><aside className="mw-card mw-toc"><span className="mw-eyebrow">INDICE DELLA LEZIONE</span><h2>{selected.title}</h2><p>{selected.id} · rev. {selected.version.slice(0, 8)}</p><nav aria-label="Sezioni della lezione">{selected.sections.filter(s => s.depth <= 3).map(s => <button key={s.id} onClick={() => open(selected.id, s.id)}>{s.title.replace(/\*\*/g, '')}</button>)}</nav></aside><div className="mw-card mw-lesson"><span className="mw-tag">Originale Markdown · {selected.category}</span><p className="mw-muted">Fonte interna integrale. I dettagli delle piattaforme richiedono verifica sulla documentazione ufficiale corrente.</p>{error && <p role="alert">{error}</p>}{raw ? <Markdown raw={raw} lesson={selected}/> : !error && <p>Carico la lezione originale…</p>}</div></div></>;
  const query = search.toLowerCase().trim();
  const results = lessons.filter(l => (category === 'all' || l.category === category) && (!query || (full ? bodyMatches.includes(l.id) : [l.title, l.id, l.category, ...l.sections.map(s => s.title)].join(' ').toLowerCase().includes(query))));
  return <><div className="mw-section-intro"><div><span className="mw-eyebrow">LA CONOSCENZA, AL LAVORO.</span><h2>Le tue lezioni. Il nostro metodo.</h2><p>67 originali, consultabili senza modificare una riga. Le procedure ti portano alla sezione che serve.</p></div><BookOpen size={38}/></div><div className="mw-filter-bar"><label className="mw-search"><Search size={17}/><input aria-label="Cerca nelle lezioni" placeholder="Cerca un concetto, una piattaforma, una lezione…" value={search} onChange={e => setSearch(e.target.value)}/></label><select aria-label="Categoria lezioni" value={category} onChange={e => setCategory(e.target.value)}><option value="all">Tutte le categorie</option>{[...new Set(lessons.map(l => l.category))].sort().map(c => <option key={c}>{c}</option>)}</select><label className="mw-check"><input type="checkbox" checked={full} onChange={e => setFull(e.target.checked)}/> Testo integrale</label></div><p className="mw-muted" role="status">{busy ? 'Cerco nei file originali…' : `${results.length} lezioni trovate · ricerca ${full ? 'nel testo' : 'in titoli e sezioni'}`}</p><div className="mw-knowledge-grid">{!busy && results.map((l, n) => <button className="mw-card mw-lesson-card" key={l.id} onClick={() => open(l.id)}><div><span className="mw-tag">{l.category}</span><ArrowUpRight size={17}/></div><span className="mw-lesson-number">{l.id.replace('l-', '')}</span><h3>{l.title}</h3><p>{l.sections.length} sezioni · originale Markdown</p><footer>Apri la lezione <ArrowUpRight size={14}/></footer></button>)}</div>{!busy && !results.length && <div className="mw-empty"><BookOpen/><h3>Nessun risultato.</h3><p>Prova un altro termine, anche in inglese come nelle lezioni originali.</p></div>}</>;
}
