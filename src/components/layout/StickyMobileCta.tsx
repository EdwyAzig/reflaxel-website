// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link, useLocation } from 'react-router-dom';
import { rebitesManagementUrl } from '@/config/rebites';
import { ArrowUpRight } from 'lucide-react';
export function StickyMobileCta(){
 const {pathname}=useLocation();if(pathname==='/rebites')return <div className="rf-mobile-cta" aria-label={tr("Azioni rapide")}><a href="/rebites/demo">{tr("Prova la demo")}</a><a href={rebitesManagementUrl}>{tr("Accedi al gestionale")}</a></div>;const software=['/software','/features','/pricing'].includes(pathname);const growth=pathname==='/partners';const marketing=pathname==='/marketing';const websites=pathname==='/siti-web';
 return <div className="rf-mobile-cta" aria-label={tr("Azioni rapide")}><Link to={growth?'/partners#programmi':marketing?'/marketing#simula-investimento':websites?'/siti-web#prezzi-siti':software?'/demo':pathname==='/'?'/partners':'/#servizi'}>{growth?tr("I programmi"):marketing?tr("Simula il tuo piano"):websites?tr("Scegli il tuo sito"):software?tr("Prova la demo"):pathname==='/'?'Growth Hub':tr("Esplora i servizi")}<ArrowUpRight size={16}/></Link><Link to={growth?'/partners#candidatura':marketing?'/?service=marketing#contatti':websites?'/?service=sites#contatti':'/#contatti'}>{growth?tr("Candidati"):tr("Parliamone")}<ArrowUpRight size={16}/></Link></div>;
}
