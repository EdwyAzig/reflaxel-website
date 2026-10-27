// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { projects } from '@/data/projects';
export function ClientMarquee(){
 const [paused,setPaused]=useState(false);
 return <div className="rf-client-ribbon"><span>{tr("HANNO GIÀ MESSO UN’IDEA")}<br/><strong>{tr("NELLE NOSTRE MANI.")}</strong></span><div className="rf-marquee-window" aria-label={(tr("Progetti: ") + (projects.map(p=>p.name).join(', ')) + tr(""))}><div className="rf-marquee-track" style={{animationPlayState:paused?'paused':undefined}} aria-hidden="true">{[0,1].map(copy=><div key={copy}>{projects.map(project=><span key={project.name}>{project.name}<i aria-hidden="true">/</i></span>)}</div>)}</div></div><button className="rf-marquee-pause" type="button" onClick={()=>setPaused(!paused)} aria-label={paused?tr("Riprendi lo scorrimento dei clienti"):tr("Metti in pausa lo scorrimento dei clienti")}>{paused?<Play size={13}/>:<Pause size={13}/>}</button></div>;
}
