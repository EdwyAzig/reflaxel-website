// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Lightbulb, Globe2, Megaphone, PanelsTopLeft, Factory, UtensilsCrossed, Menu, X, UserRound, LayoutDashboard, Palette, ChartNoAxesCombined } from 'lucide-react';
import { BrandMark } from '@/components/marketing/BrandMark';
import { getAppUrl } from '@/config/appUrl';
import { rebitesManagementUrl } from '@/config/rebites';
import { LanguageSwitcher } from './LanguageSwitcher';
import './header-navigation.css';

const groups = [
  { id: 'web', label: 'Servizi', items: [
    { href: '/idee-realta', label: 'Idee → realtà', description: 'Diamo una direzione al tuo progetto.', icon: Lightbulb, tone: 'violet' },
    { href: '/siti-web', label: 'Siti web', description: 'Il tuo spazio online, fatto su misura.', icon: Globe2, tone: 'blue' },
    { href: '/marketing', label: 'Marketing', description: 'Contenuti e campagne che ti raccontano.', icon: Megaphone, tone: 'coral' },
  ] },
  { id: 'software', label: 'Software', items: [
    { href: '/software', label: 'RE: Showroom', description: 'Preventivi, clienti e prodotti. Tutto collegato.', icon: PanelsTopLeft, tone: 'blue' },
    { href: '/fabbriche', label: 'RE: Fabbriche', description: 'Dalla commessa ai reparti, segui ogni fase.', icon: Factory, tone: 'green' },
    { href: '/rebites', label: 'REBITES', description: 'Il cliente ordina. La cucina si mette al lavoro.', icon: UtensilsCrossed, tone: 'coral' },
  ] },
];

const workspaces = [
  { href: '/gestionale', label: 'Gestionale studio', description: 'Clienti, progetti e attività dello studio.', icon: LayoutDashboard },
  { href: '/studio', label: 'Creative Studio', description: 'Grafiche, contenuti e consegne ai clienti.', icon: Palette },
  { href: '/ads-manager', label: 'Ads Manager', description: 'Campagne, materiali e piano marketing.', icon: ChartNoAxesCombined },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const location = useLocation();
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const hoverOpened = useRef<string | null>(null);

  function closeNavigation() {
    hoverOpened.current = null;
    setOpen(false);
    setActive(null);
  }

  useEffect(closeNavigation, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) closeNavigation();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (active) {
        const button = root.current?.querySelector<HTMLButtonElement>('[data-nav-group="' + active + '"]');
        hoverOpened.current = null;
        setActive(null);
        button?.focus();
      } else if (open) {
        closeNavigation();
        toggle.current?.focus();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [active, open]);

  function groupNavigation(mobile = false) {
    return groups.map(group => {
      const id = (mobile ? 'mobile-' : 'desktop-') + group.id;
      const expanded = active === id;
      const selected = group.items.some(item => location.pathname === item.href || location.pathname.startsWith(item.href + '/'));
      return (
        <div
          key={id}
          className={'rf-nav-group rf-nav-group--' + group.id + (expanded ? ' is-open' : '') + (selected ? ' is-current' : '')}
          onPointerEnter={event => {
            if (mobile || event.pointerType !== 'mouse') return;
            hoverOpened.current = id;
            setActive(id);
          }}
          onPointerLeave={event => {
            if (mobile || event.pointerType !== 'mouse') return;
            hoverOpened.current = null;
            if (!event.currentTarget.contains(document.activeElement)) setActive(current => current === id ? null : current);
          }}
          onBlur={event => {
            if (mobile || event.currentTarget.contains(event.relatedTarget as Node)) return;
            hoverOpened.current = null;
            setActive(current => current === id ? null : current);
          }}
        >
          <button type="button" className="rf-nav-group-toggle" data-nav-group={id} aria-expanded={expanded} aria-controls={'nav-' + id} onClick={() => {
            if (hoverOpened.current === id) {
              hoverOpened.current = null;
              return;
            }
            setActive(expanded ? null : id);
          }}>
            {tr(group.label)}<ChevronDown size={16} aria-hidden="true" />
          </button>
          <div id={'nav-' + id} className="rf-nav-panel" hidden={!expanded}>
            {group.items.map(item => {
              const content = <>
                <span className="rf-nav-item-icon"><item.icon size={22} aria-hidden="true" /></span>
                <span className="rf-nav-item-copy"><strong>{tr(item.label)}</strong><small>{tr(item.description)}</small></span>
                <ArrowUpRight className="rf-nav-item-arrow" size={16} aria-hidden="true" />
              </>;
              const className = 'rf-nav-card rf-nav-card--' + item.tone;
              return item.href === '/rebites'
                ? <a className={className} key={item.href} href="/rebites" aria-current={location.pathname.startsWith('/rebites') ? 'page' : undefined}>{content}</a>
                : <NavLink className={className} key={item.href} to={item.href}>{content}</NavLink>;
            })}
            {group.id === 'web' && <Link className="rf-nav-services-index" to="/#servizi" onClick={closeNavigation}>{tr('Tutti i servizi')} <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </div>
        </div>
      );
    });
  }

  function accessLinks() {
    return <>
      <a href={localizeHref(getAppUrl())}><UserRound size={20} aria-hidden="true" /><span><strong>{tr('Area clienti')}</strong><small>{tr('Progetti e aggiornamenti con lo studio.')}</small></span></a>
      <a href={rebitesManagementUrl} className="rf-access-rebites"><UtensilsCrossed size={20} aria-hidden="true" /><span><strong>{tr('Accedi al gestionale REBITES')}</strong><small>{tr('Entra nella gestione del tuo locale.')}</small></span></a>
      <p className="rf-access-label rf-access-divider">{tr('Workspace dello studio')}</p>
      {workspaces.map(item => <Link key={item.href} to={item.href}><item.icon size={20} aria-hidden="true" /><span><strong>{tr(item.label)}</strong><small>{tr(item.description)}</small></span></Link>)}
    </>;
  }

  const accessOpen = active === 'desktop-access';

  return (
    <header className="rf-header" ref={root} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) closeNavigation();
    }}>
      <div className="rf-header-inner">
        <Link to="/" className="rf-home-link" aria-label={tr('RE: Flaxel — Home')}><BrandMark /></Link>
        <nav className="rf-desktop-nav rf-grouped-nav" aria-label={tr('Navigazione principale')}>
          {groupNavigation()}
          <NavLink to="/partners">Growth Hub</NavLink>
          <NavLink to="/chi-siamo">{tr('Chi siamo')}</NavLink>
        </nav>
        <div className="rf-header-actions">
          <LanguageSwitcher />
          <div className={'rf-nav-group rf-access-nav' + (accessOpen ? ' is-open' : '')} onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) setActive(current => current === 'desktop-access' ? null : current);
          }}>
            <button type="button" className="rf-nav-group-toggle rf-access-toggle" data-nav-group="desktop-access" aria-label={tr('Accedi')} aria-expanded={accessOpen} aria-controls="nav-desktop-access" onClick={() => {
              setOpen(false);
              hoverOpened.current = null;
              setActive(accessOpen ? null : 'desktop-access');
            }}>
              <UserRound size={18} aria-hidden="true" /><span>{tr('Accedi')}</span><ChevronDown size={15} aria-hidden="true" />
            </button>
            <div className="rf-nav-panel rf-access-panel" id="nav-desktop-access" hidden={!accessOpen}>{accessLinks()}</div>
          </div>
          <Link className="rf-button rf-button-dark rf-header-cta" to="/#contatti">{tr('Parliamone')}</Link>
        </div>
        <button ref={toggle} type="button" className="rf-menu-toggle" aria-expanded={open} aria-controls="rf-mobile-menu" aria-label={open ? tr('Chiudi menu') : tr('Apri menu')} onClick={() => {
          setOpen(!open);
          setActive(null);
          hoverOpened.current = null;
        }}>{open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</button>
      </div>
      <nav id="rf-mobile-menu" className="rf-mobile-nav rf-grouped-mobile" aria-label={tr('Menu mobile')} hidden={!open}>
        {groupNavigation(true)}
        <NavLink to="/partners">Growth Hub</NavLink>
        <NavLink to="/chi-siamo">{tr('Chi siamo')}</NavLink>
        <section className="rf-mobile-access" aria-label={tr('Accedi')}>{accessLinks()}</section>
        <Link className="rf-button rf-button-dark" to="/#contatti">{tr('Raccontaci il tuo progetto')}</Link>
      </nav>
    </header>
  );
}
