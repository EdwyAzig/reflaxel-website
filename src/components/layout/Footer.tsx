import { Link } from 'react-router-dom';
import { Mail, ArrowUpRight, LogIn } from 'lucide-react';
import { useContent } from '@/hooks/useContent';
import { company } from '@/data/company';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { getAppUrl } from '@/config/appUrl';

const productLinks = [
  { href: '/#operazioni', label: 'Operazioni' },
  { href: '/features', label: 'Funzionalità', isRoute: true },
  { href: '/#workflow', label: 'Workflow' },
  { href: '/demo', label: 'Demo', isRoute: true },
] as const;

const ecosystemLinks = [
  { href: '/#ecosistema', label: 'Growth Hub' },
  { href: '/partners', label: 'Partner', isRoute: true },
  { href: '/#integrazioni', label: 'Integrazioni' },
  { href: '/pricing', label: 'Prezzi', isRoute: true },
] as const;

const siteLinks = [
  { href: '/#sicurezza', label: 'Sicurezza' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/#contatti', label: 'Contatti' },
] as const;

export function Footer() {
  const t = useContent();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80">
      <Container className="py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <img
              src={company.logos.flexiusDark}
              alt={company.name}
              width={959}
              height={661}
              loading="lazy"
              decoding="async"
              className="h-10 w-auto mb-5 brightness-0 invert"
            />
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm mb-6">{company.taglineIt}</p>
            {company.contact.email && (
              <a
                href={`mailto:${company.contact.email}`}
                className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
              >
                <Mail size={16} className="text-cyan-400" />
                {company.contact.email}
              </a>
            )}
            <div className="mt-8 flex flex-wrap gap-2">
              <a href={getAppUrl()}>
                <Button size="sm" className="bg-white text-slate-900 hover:bg-slate-100">
                  <LogIn size={14} />
                  {t.nav.reservedArea}
                </Button>
              </a>
              <Link to="/demo">
                <Button size="sm" variant="outline" className="border-slate-600 text-slate-200 hover:border-slate-400 hover:text-white bg-transparent">
                  {t.nav.tryDemo}
                  <ArrowUpRight size={14} />
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-widest">
                {t.footer.product}
              </h3>
              <ul className="space-y-2.5 text-sm">
                {productLinks.map((link) => (
                  <li key={link.href}>
                    {'isRoute' in link && link.isRoute ? (
                      <Link to={link.href} className="hover:text-white transition-colors">
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="hover:text-white transition-colors">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-widest">
                {t.footer.ecosystem}
              </h3>
              <ul className="space-y-2.5 text-sm">
                {ecosystemLinks.map((link) => (
                  <li key={link.href}>
                    {'isRoute' in link && link.isRoute ? (
                      <Link to={link.href} className="hover:text-white transition-colors">
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="hover:text-white transition-colors">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-widest">Sito</h3>
              <ul className="space-y-2.5 text-sm">
                {siteLinks.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="hover:text-white transition-colors">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-widest">
                {t.footer.legal}
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/privacy" className="hover:text-white transition-colors">
                    {t.footer.privacy}
                  </Link>
                </li>
                <li>
                  <Link to="/cookie" className="hover:text-white transition-colors">
                    {t.footer.cookie}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-white transition-colors">
                    {t.footer.terms}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-sm text-slate-500">
          <span>
            © {year} {company.name}
          </span>
          <span className="text-xs text-slate-500">{t.footer.tagline}</span>
        </div>
      </Container>
    </footer>
  );
}
