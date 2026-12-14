// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, Facebook } from 'lucide-react';
import { BrandMark } from '@/components/marketing/BrandMark';
import { company } from '@/data/company';
import './footer-layout.css';

const groups = [
  { title: 'Servizi', links: [
    { href: '/idee-realta', label: 'Idee & strategia' },
    { href: '/siti-web', label: 'Siti web' },
    { href: '/marketing', label: 'Marketing' },
    { href: '/#percorso', label: 'Il nostro percorso' },
  ] },
  { title: 'Software', links: [
    { href: '/software', label: 'RE: Showroom' },
    { href: '/fabbriche', label: 'RE: Fabbriche' },
    { href: '/rebites', label: 'REBITES' },
    { href: '/demo', label: 'Demo RE: Showroom' },
    { href: '/features', label: 'Funzionalità' },
    { href: '/pricing', label: 'Piani e prezzi' },
  ] },
  { title: 'Growth Hub', links: [
    { href: '/partners', label: 'I programmi' },
    { href: '/partners#referral', label: 'Referral clienti' },
    { href: '/partners#affiliate', label: 'Affiliati' },
    { href: '/partners#solution', label: 'Solution partner' },
    { href: '/partners#supplier', label: 'Fornitori' },
  ] },
  { title: 'RE: Flaxel', links: [
    { href: '/chi-siamo', label: 'Chi siamo' },
    { href: '/#progetti', label: 'Progetti' },
    { href: '/#contatti', label: 'Contatti' },
  ] },
];

export function Footer() {
  return (
    <footer className="rf-footer">
      <div className="rf-wrap">
        <div className="rf-footer-lead">
          <div className="rf-footer-identity">
            <Link to="/" aria-label={tr('RE: Flaxel — Home')}><BrandMark light /></Link>
            <div className="rf-footer-contact-links">
              <a href={'mailto:' + company.contact.email}>{company.contact.email}</a>
              <a href={'tel:+39' + company.contact.phone}>+39 {company.contact.phoneDisplay}</a>
            </div>
          </div>
          <div className="rf-footer-lead-actions">
            <Link className="rf-button rf-button-cream" to="/#contatti">
              {tr('Raccontaci il tuo progetto')} <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <div className="rf-footer-social">
              <a href={company.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram RE: Flaxel"><Instagram size={18} aria-hidden="true" /></a>
              <a href={company.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook RE: Flaxel"><Facebook size={18} aria-hidden="true" /></a>
            </div>
          </div>
        </div>

        <nav className="rf-footer-nav-grid" aria-label={tr('Collegamenti del sito')}>
          {groups.map(group => (
            <div key={group.title}>
              <h2>{tr(group.title)}</h2>
              <ul>
                {group.links.map(link => (
                  <li key={link.href}>{link.href === '/rebites'
                    ? <a href={link.href}>{link.label}</a>
                    : <Link to={link.href}>{tr(link.label)}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="rf-footer-legal">
          <span>© {new Date().getFullYear()} RE: Flaxel · EDO Industries</span>
          <ul>
            <li><Link to="/privacy">{tr('Privacy')}</Link></li>
            <li><Link to="/cookie">{tr('Cookie')}</Link></li>
            <li><Link to="/terms">{tr('Termini')}</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
