import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogIn, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { company } from '@/data/company';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getAppUrl } from '@/config/appUrl';

import type { Content } from '@/data/content/it';

type NavGroup = {
  id: string;
  labelKey: 'productGroup' | 'ecosystemGroup';
  items: Array<{
    href: string;
    labelKey?: keyof Content['nav'];
    label?: string;
    isRoute: boolean;
    matchPath?: string;
    matchHash?: string;
  }>;
};

const navGroups: NavGroup[] = [
  {
    id: 'product',
    labelKey: 'productGroup',
    items: [
      { href: '/#operazioni', labelKey: 'what', isRoute: false, matchHash: 'operazioni' },
      { href: '/features', labelKey: 'features', isRoute: true, matchPath: '/features' },
      { href: '/#workflow', labelKey: 'how', isRoute: false, matchHash: 'workflow' },
    ],
  },
  {
    id: 'ecosystem',
    labelKey: 'ecosystemGroup',
    items: [
      { href: '/#ecosistema', label: 'Growth Hub', isRoute: false, matchHash: 'ecosistema' },
      { href: '/partners', labelKey: 'partners', isRoute: true, matchPath: '/partners' },
      { href: '/#integrazioni', labelKey: 'integrations', isRoute: false, matchHash: 'integrazioni' },
    ],
  },
];

const topLinks = [
  { href: '/pricing', labelKey: 'pricing' as const, isRoute: true, matchPath: '/pricing' },
  { href: '/demo', labelKey: 'demo' as const, isRoute: true, matchPath: '/demo' },
];

function isItemActive(
  item: { isRoute: boolean; matchPath?: string; matchHash?: string },
  pathname: string,
  hash: string,
): boolean {
  if (item.isRoute && item.matchPath) return pathname === item.matchPath;
  if (item.matchHash) return pathname === '/' && hash === `#${item.matchHash}`;
  return false;
}

function isGroupActive(
  group: NavGroup,
  pathname: string,
  hash: string,
): boolean {
  return group.items.some((item) => isItemActive(item, pathname, hash));
}

function NavDropdown({
  group,
  pathname,
  hash,
  t,
}: {
  group: NavGroup;
  pathname: string;
  hash: string;
  t: ReturnType<typeof useContent>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = isGroupActive(group, pathname, hash);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const navClass = (itemActive: boolean) =>
    itemActive
      ? 'block px-3 py-2 text-sm text-slate-900 font-medium rounded-lg bg-slate-100'
      : 'block px-3 py-2 text-sm text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-50';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1 px-4 py-2 text-sm rounded-lg transition-all duration-200 ${
          active
            ? 'text-slate-900 font-medium bg-slate-100'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
        aria-expanded={open}
      >
        {t.nav[group.labelKey]}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-1 min-w-[200px] py-1.5 bg-white rounded-xl border border-slate-200 shadow-lg z-50"
          >
            {group.items.map((item) => {
              const itemActive = isItemActive(item, pathname, hash);
              const label = item.label ?? (item.labelKey ? t.nav[item.labelKey] : '');
              return item.isRoute ? (
                <Link
                  key={item.href}
                  to={item.href}
                  className={navClass(itemActive)}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className={navClass(itemActive)}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </a>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Header() {
  const t = useContent();
  const location = useLocation();
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState(location.hash);
  const appUrl = getAppUrl();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    setCurrentHash(location.hash);
    const onHashChange = () => setCurrentHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [location.hash]);

  const navClass = (active: boolean) =>
    active
      ? 'px-4 py-2 text-sm text-slate-900 font-medium rounded-lg bg-slate-100'
      : 'px-4 py-2 text-sm text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-all duration-200';

  const mobileNavClass = (active: boolean) =>
    active
      ? 'px-3 py-2.5 rounded-lg text-slate-900 font-medium bg-slate-100'
      : 'px-3 py-2.5 rounded-lg text-slate-700 hover:bg-slate-50';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? 'glass-header' : 'bg-white/80 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src={company.logos.flexius}
              alt={company.name}
              width={959}
              height={661}
              fetchPriority="high"
              decoding="async"
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigazione principale">
            {navGroups.map((group) => (
              <NavDropdown
                key={group.id}
                group={group}
                pathname={location.pathname}
                hash={currentHash}
                t={t}
              />
            ))}
            {topLinks.map((link) => {
              const active = isItemActive(link, location.pathname, currentHash);
              return (
                <Link key={link.href} to={link.href} className={navClass(active)}>
                  {t.nav[link.labelKey]}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link to="/demo">
              <Button variant="ghost" size="sm">
                {t.nav.tryDemo}
              </Button>
            </Link>
            <a href={appUrl}>
              <Button size="sm" className="pl-3.5 pr-4 shadow-md shadow-cyan-500/20">
                <LogIn size={15} strokeWidth={2.25} />
                {t.nav.reservedArea}
              </Button>
            </a>
          </div>

          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            aria-label={mobileOpen ? 'Chiudi menu' : 'Apri menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-t border-slate-200 overflow-hidden max-h-[85vh] overflow-y-auto"
          >
            <nav className="px-4 py-4 flex flex-col gap-1" aria-label="Menu mobile">
              {navGroups.map((group) => (
                <div key={group.id} className="mb-2">
                  <p className="px-3 py-1 text-xs font-semibold uppercase tracking-widest text-slate-400">
                    {t.nav[group.labelKey]}
                  </p>
                  {group.items.map((item) => {
                    const active = isItemActive(item, location.pathname, currentHash);
                    const label = item.label ?? (item.labelKey ? t.nav[item.labelKey] : '');
                    return item.isRoute ? (
                      <Link key={item.href} to={item.href} className={mobileNavClass(active)}>
                        {label}
                      </Link>
                    ) : (
                      <a key={item.href} href={item.href} className={mobileNavClass(active)}>
                        {label}
                      </a>
                    );
                  })}
                </div>
              ))}
              {topLinks.map((link) => {
                const active = isItemActive(link, location.pathname, currentHash);
                return (
                  <Link key={link.href} to={link.href} className={mobileNavClass(active)}>
                    {t.nav[link.labelKey]}
                  </Link>
                );
              })}
              <div className="pt-3 flex flex-col gap-2 border-t border-slate-200 mt-2">
                <Link to="/demo">
                  <Button variant="outline" size="md" className="w-full">
                    {t.nav.tryDemo}
                  </Button>
                </Link>
                <a href={appUrl} className="block">
                  <Button size="md" className="w-full shadow-md shadow-cyan-500/20">
                    <LogIn size={16} strokeWidth={2.25} />
                    {t.nav.reservedArea}
                  </Button>
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
