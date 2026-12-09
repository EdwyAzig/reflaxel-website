import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { operations } from './operations/catalog';
import rawCoverage from './operations/coverage.json';
import type { Coverage } from './operations/types';
import { lessons } from './playbooks';
import cautions from './operations/source-cautions.json';
const coverage = rawCoverage as Coverage[];
export function MethodMaintenance() {
  const [selected, setSelected] = useState('');
  const record = coverage.find(c => c.lessonId === selected), lesson = lessons.find(l => l.id === selected);
  return <details className="mw-card mw-method-maintenance"><summary><div><span className="mw-eyebrow">MANUTENZIONE DEL METODO</span><h2>La base, dietro il lavoro.</h2></div><ChevronDown size={18}/></summary><p>{coverage.length} fonti analizzate · {coverage.reduce((n,c) => n+c.sections.length,0).toLocaleString('it-IT')} sezioni rendicontate · {operations.length} azioni · {operations.reduce((n,o) => n+o.strategies.length,0)} scelte di metodo.</p><p>Le operazioni fondono i contenuti pertinenti. Casi, quiz, ripetizioni e argomenti esterni al lavoro non diventano automaticamente attività. Ogni azione mantiene i riferimenti alle sezioni e la versione della fonte.</p><label className="mw-field"><span>Controlla l’analisi di una fonte</span><select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Scegli una fonte</option>{lessons.map(l => <option key={l.id} value={l.id}>{l.id} · {l.title}</option>)}</select></label>{record && <div className="mw-coverage-list">{record.sections.map(s => <div key={s.sectionId}><strong>{lesson?.sections.find(v => v.id === s.sectionId)?.title}</strong><span className="mw-tag">{{operational:'Procedura',supporting:'Ragionamento',example:'Esempio',reference:'Riferimento',out_of_scope:'Fuori percorso'}[s.disposition]}</span><p>{s.note}</p>{s.operationIds.length>0&&<small>{s.operationIds.map(id=>operations.find(o=>o.id===id)?.title).filter(Boolean).join(' · ')}</small>}</div>)}</div>}<h3>Parti da integrare nelle fonti</h3>{cautions.gaps.map(g => <p key={g.topic}><strong>{g.topic}.</strong> {g.note}</p>)}<details><summary>Correzioni e verifiche editoriali <ChevronDown size={13}/></summary>{cautions.cautions.map((c,i) => <p key={i}><strong>{c.lessonIds.join(', ')}.</strong> {c.note}</p>)}<div className="mw-operation-links">{cautions.officialChecks.map(l => <a href={l.url} key={l.url} target="_blank" rel="noreferrer">{l.label}<ArrowUpRight size={12}/></a>)}</div></details></details>;
}
