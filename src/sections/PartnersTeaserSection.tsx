// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

/** Landing teaser — one job: point people to /partners before the login wall. */
export function PartnersTeaserSection() {
  return (
    <section className="py-16 lg:py-20 bg-slate-50 border-y border-slate-100">
      <Container>
        <ScrollReveal>
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-700 mb-3">
              Growth Hub
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
               {tr("Referral, affiliati, partner e fornitori")} </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
               {tr("Quattro programmi distinti, regole pubbliche, portale per chi è già dentro. Non ti chiediamo di loggarti prima di capire cosa offriamo.")} </p>
            <div className="mt-8">
              <Link to="/partners">
                <Button size="md">
                   {tr("Scopri i programmi partner")} <ArrowRight size={16} />
                </Button>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
