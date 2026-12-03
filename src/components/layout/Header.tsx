import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Lightbulb, Globe2, Megaphone, PanelsTopLeft, Factory, UtensilsCrossed, Menu, X } from 'lucide-react';
import { BrandMark } from '@/components/marketing/BrandMark';
import { getAppUrl } from '@/config/appUrl';
import { LanguageSwitcher } from './LanguageSwitcher';
import './header-navigation.css';

const groups = [
  {id:'web', label:'Web & Comunicazione', note:'Dall’idea alle persone giuste.', items:[
    {href:'/idee-realta',label:'Idee → realtà',description:'Diamo una direzione al tuo progetto.',icon:Lightbulb},
    {href:'/siti-web',label:'Siti web',description:'Il tuo spazio online, fatto su misura.',icon:Globe2},
    {href:'/marketing',label:'Marketing',description:'Contenuti e campagne che ti raccontano.',icon:Megaphone},
  ]},
  {id:'software', label:'Software', note:'Strumenti per il lavoro di ogni giorno.', items:[
    {href:'/software',label:'RE: Showroom',description:'Vendite, clienti e magazzino collegati.',icon:PanelsTopLeft},
    {href:'/fabbriche',label:'RE: Fabbriche',description:'Reparti, commesse e produzione.',icon:Factory},
    {href:'/rebites',label:'REBITES',description:'Il menù e gli ordini del tuo locale.',icon:UtensilsCrossed},
  ]},
] as const;

export function Header() {
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState<string|null>(null);
  const location=useLocation();
  const root=useRef<HTMLElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  const hoverOpened=useRef<string|null>(null);
  useEffect(()=>{setOpen(false);setActive(null);},[location.pathname,location.hash]);
  useEffect(()=>{
    const outside=(event:PointerEvent)=>{if(root.current && !root.current.contains(event.target as Node)){setActive(null);setOpen(false);}};
    const escape=(event:KeyboardEvent)=>{if(event.key!=='Escape')return;if(active){const button=root.current?.querySelector<HTMLButtonElement>('[data-nav-group="'+active+'"]');setActive(null);button?.focus();}else if(open){setOpen(false);toggle.current?.focus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[active,open]);
  function groupNavigation(mobile=false) {return groups.map(group=>{
    const id=(mobile?'mobile-':'desktop-')+group.id,expanded=active===id;
    const selected=group.items.some(item=>location.pathname===item.href||location.pathname.startsWith(item.href+'/'));
    return <div key={id} className={'rf-nav-group'+(expanded?' is-open':'')+(selected?' is-current':'')} onPointerEnter={event=>{if(!mobile&&event.pointerType==='mouse'){hoverOpened.current=id;setActive(id);}}} onPointerLeave={event=>{if(!mobile&&event.pointerType==='mouse'&&!event.currentTarget.contains(document.activeElement))setActive(null);}} onBlur={event=>{if(!mobile&&!event.currentTarget.contains(event.relatedTarget as Node))setActive(current=>current===id?null:current);}}>
      <button type="button" className="rf-nav-group-toggle" data-nav-group={id} aria-expanded={expanded} aria-controls={'nav-'+id} onClick={()=>{if(hoverOpened.current===id){hoverOpened.current=null;setActive(id);}else setActive(expanded?null:id);}}>{tr(group.label)}<ChevronDown size={16} aria-hidden="true"/></button>
      <div id={'nav-'+id} className="rf-nav-panel" hidden={!expanded}><p>{tr(group.note)}</p>{group.items.map(item=>{const content=<><span className={'rf-nav-item-icon'+(item.href==='/rebites'?' is-rebites':'')}><item.icon size={22} aria-hidden="true"/></span><span><strong>{tr(item.label)}</strong><small>{tr(item.description)}</small></span></>;return item.href==='/rebites'?<a key={item.href} href="/rebites" aria-current={location.pathname.startsWith('/rebites')?'page':undefined}>{content}</a>:<NavLink key={item.href} to={item.href}>{content}</NavLink>;})}</div>
    </div>;
  });}
  return <header className="rf-header" ref={root}><div className="rf-header-inner">
    <Link to="/" className="rf-home-link" aria-label={tr('RE: Flaxel — Home')}><BrandMark/></Link>
    <nav className="rf-desktop-nav rf-grouped-nav" aria-label={tr('Navigazione principale')}>{groupNavigation()}<NavLink to="/partners">Growth Hub</NavLink><NavLink to="/chi-siamo">{tr('Chi siamo')}</NavLink></nav>
    <div className="rf-header-actions"><LanguageSwitcher/><a className="rf-area" href={localizeHref(getAppUrl())}>{tr('Area clienti')}</a><Link className="rf-button rf-button-dark rf-header-cta" to="/#contatti">{tr('Parliamone')}</Link></div>
    <button ref={toggle} type="button" className="rf-menu-toggle" aria-expanded={open} aria-controls="rf-mobile-menu" aria-label={open?tr('Chiudi menu'):tr('Apri menu')} onClick={()=>{setOpen(!open);setActive(null);}}>{open?<X/>:<Menu/>}</button>
  </div>{open&&<nav id="rf-mobile-menu" className="rf-mobile-nav rf-grouped-mobile" aria-label={tr('Menu mobile')}>{groupNavigation(true)}<NavLink to="/partners">Growth Hub</NavLink><NavLink to="/chi-siamo">{tr('Chi siamo')}</NavLink><a href={localizeHref(getAppUrl())}>{tr('Area clienti')}</a><div className="rf-mobile-language"><LanguageSwitcher/></div><Link className="rf-button rf-button-dark" to="/#contatti">{tr('Raccontaci il tuo progetto')}</Link></nav>}</header>;
}
