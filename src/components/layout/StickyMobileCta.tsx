// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { rebitesDemoPath, rebitesManagementUrl } from '@/config/rebites';
import { ArrowUpRight } from 'lucide-react';

const pageActions: Record<string, { primary: string; label: string; contact: string }> = {
  '/software': { primary: '/demo', label: 'Prova la demo', contact: '/?service=software#contatti' },
  '/fabbriche': { primary: '/fabbriche#prova-reparti', label: 'Il flusso', contact: '/?service=factory#contatti' },
  '/partners': { primary: '/partners#programmi', label: 'I programmi', contact: '/partners#candidatura' },
  '/idee-realta': { primary: '/idee-realta#idea-lab-title', label: 'Guarda l’esempio', contact: '/#contatti' },
  '/siti-web': { primary: '/siti-web#prezzi-siti', label: 'Scegli il tuo sito', contact: '/?service=sites#contatti' },
  '/marketing': { primary: '/marketing#simula-investimento', label: 'Simula il tuo piano', contact: '/?service=marketing#contatti' },
};

export function StickyMobileCta() {
  const { pathname, search } = useLocation();
  const [revealedPath, setRevealedPath] = useState<string | null>(null);
  const actions = pageActions[pathname];
  const isRebites = pathname === '/rebites';
  const waitsForHero = Boolean(actions || isRebites);

  useEffect(() => {
    if (!waitsForHero) return;
    const main = document.getElementById('main-content');
    const header = document.querySelector('.rf-header');
    if (!main) return;

    let wasBelowHero: boolean | undefined;
    function update() {
      const trigger = main?.querySelector('[data-mobile-cta-trigger]');
      const belowHero = Boolean(trigger && trigger.getBoundingClientRect().bottom <= (header?.getBoundingClientRect().bottom ?? 0));
      if (belowHero === wasBelowHero) return;
      wasBelowHero = belowHero;
      setRevealedPath(belowHero ? pathname : null);
    }

    const observer = new ResizeObserver(update);
    observer.observe(main);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname, waitsForHero]);

  if (['/', '/privacy', '/cookie', '/terms'].includes(pathname)) return null;
  const hidden = waitsForHero && revealedPath !== pathname;
  if (isRebites) {
    const invitation = new URLSearchParams(search).get('invito');
    return <div className="rf-mobile-cta" aria-label={tr('Azioni rapide')} hidden={hidden}>
      <a href={rebitesDemoPath(invitation)}>{tr('Prova la demo')}</a>
      <a href={rebitesManagementUrl}>{tr('Accedi al gestionale')}</a>
    </div>;
  }

  const software = pathname === '/features' || pathname === '/pricing';
  const primary = actions?.primary ?? (software ? '/demo' : '/#servizi');
  const label = actions?.label ?? (software ? 'Prova la demo' : 'Esplora i servizi');
  return <div className="rf-mobile-cta" aria-label={tr('Azioni rapide')} hidden={hidden}>
    <Link to={primary}>{tr(label)}<ArrowUpRight size={16} aria-hidden="true"/></Link>
    <Link to={actions?.contact ?? '/#contatti'}>{pathname === '/partners' ? tr('Candidati') : tr('Parliamone')}<ArrowUpRight size={16} aria-hidden="true"/></Link>
  </div>;
}
