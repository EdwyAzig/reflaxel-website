// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandMark } from '@/components/marketing/BrandMark';
import { getAppUrl } from '@/config/appUrl';
import { LanguageSwitcher } from './LanguageSwitcher';
const links = [
  { href: '/idee-realta', label: tr("Idee → realtà") }, { href: '/siti-web', label: tr("Siti web") },
  { href: '/marketing', label: 'Marketing' }, { href: '/software', label: 'Software' },
  { href: '/fabbriche', label: tr('Fabbriche') },
  { href: '/partners', label: 'Growth Hub ↗' },
  { href: '/chi-siamo', label: tr('Chi siamo') },
];
export function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open]);
  return <header className="rf-header">
    <div className="rf-header-inner">
      <Link to="/" className="rf-home-link" aria-label={tr("RE: Flaxel — Home")}><BrandMark /></Link>
      <nav className="rf-desktop-nav" aria-label={tr("Navigazione principale")}>{links.map(link => <NavLink key={link.href} to={link.href} className={({ isActive }) => isActive ? 'is-active' : ''}>{link.label}</NavLink>)}</nav>
      <div className="rf-header-actions"><LanguageSwitcher/><a className="rf-area" href={localizeHref(getAppUrl())}>{tr("Area clienti")} <ArrowUpRight size={14} /></a><Link className="rf-button rf-button-dark rf-header-cta" to="/#contatti">{tr("Parliamone")} <ArrowUpRight size={16} /></Link></div>
      <button ref={toggle} type="button" className="rf-menu-toggle" aria-expanded={open} aria-controls="rf-mobile-menu" aria-label={open ? tr("Chiudi menu") : tr("Apri menu")} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div>
    {open && <nav id="rf-mobile-menu" className="rf-mobile-nav" aria-label={tr("Menu mobile")}><NavLink to="/">{tr("Home")}</NavLink>{links.map(link => <NavLink key={link.href} to={link.href}>{link.label}<ArrowUpRight size={18} /></NavLink>)}<Link to="/demo">{tr("Prova il gestionale")} <ArrowUpRight size={18} /></Link><a href={localizeHref(getAppUrl())}>{tr("Area clienti")} <ArrowUpRight size={18} /></a><Link className="rf-button rf-button-dark" to="/#contatti">{tr("Raccontaci il tuo progetto")}</Link></nav>}
  </header>;
}
