// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { services } from '@/data/services';
export function ServiceLinks({ current }: { current?: string }) {
  return <section className="rf-next"><div className="rf-wrap"><p className="rf-eyebrow">{tr("IL TUO PROGETTO NON FINISCE QUI")}</p><div className="rf-section-heading"><h2>{tr("Il prossimo")} <em>{tr("passo.")}</em></h2><p>{tr("Un solo partner. Più modi per crescere.")}</p></div><div className="rf-next-links">{services.filter(item => item.id !== current).map(item => <Link to={item.href} key={item.id}><item.icon size={22} strokeWidth={1.4} /><span>{item.label}</span><ArrowUpRight size={24} /></Link>)}</div></div></section>;
}
