import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, Mail, TrendingUp, Users, Link2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { ProgramCardStatic } from '@/components/ui/ProgramCard';
import { Seo } from '@/components/Seo';
import { company } from '@/data/company';
import { getAppUrl } from '@/config/appUrl';
import { partnerPrograms, partnerOnboardingSteps, supplierFlywheel } from '@/data/partners';
import { useContent } from '@/hooks/useContent';

function PartnerHeroPreview() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">Portale partner</span>
        <span className="text-[10px] uppercase tracking-wider text-emerald-600 font-semibold">Live</span>
      </div>
      <div className="p-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <Link2 size={16} className="text-cyan-600 mb-2" />
          <p className="text-lg font-black text-slate-900">3</p>
          <p className="text-[10px] text-slate-500">referral attivi</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <TrendingUp size={16} className="text-emerald-600 mb-2" />
          <p className="text-lg font-black text-slate-900">€500</p>
          <p className="text-[10px] text-slate-500">credito maturato</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <Users size={16} className="text-violet-600 mb-2" />
          <p className="text-lg font-black text-slate-900">2</p>
          <p className="text-[10px] text-slate-500">lead in pipeline</p>
        </div>
      </div>
      <div className="px-5 pb-5">
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500" />
        </div>
        <p className="text-[10px] text-slate-400 mt-2">Obiettivo trimestrale partner — 67%</p>
      </div>
    </div>
  );
}

export function PartnersPage() {
  const t = useContent();
  const appUrl = getAppUrl();

  return (
    <div className="min-h-screen">
      <Seo
        title="Partner & Growth — Flexius Industries"
        description="Quattro programmi distinti: referral clienti, affiliati su invito, solution partner e supplier partner. Scopri come crescere con Flexius."
        path="/partners"
      />

      <section className="relative pt-28 pb-20 lg:pt-32 lg:pb-28 overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 70% 0%, rgba(6,182,212,0.12), transparent 55%), linear-gradient(180deg, #f8fafc 0%, #ffffff 55%, #f1f5f9 100%)',
          }}
        />
        <Container>
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <ScrollReveal>
              <p className="text-sm font-semibold tracking-widest uppercase text-cyan-700 mb-4">
                Flexius Growth Hub
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-black tracking-tight text-slate-900 max-w-3xl leading-[1.1]">
                Non un solo “programma referral”.
                <span className="block mt-2 text-slate-600 font-bold text-2xl sm:text-3xl lg:text-4xl">
                  Quattro strade per crescere insieme.
                </span>
              </h1>
              <p className="mt-6 text-lg text-slate-600 max-w-2xl leading-relaxed">
                Referral clienti, affiliati, solution partner e fornitori: regole chiare, portale dedicato,
                niente muro di login prima di capire cosa c’è.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <a href="#programmi">
                  <Button size="lg">
                    Scopri i programmi
                    <ArrowRight size={18} />
                  </Button>
                </a>
                <Link to="/#contatti">
                  <Button size="lg" variant="outline">
                    <Mail size={18} />
                    Richiedi di entrare
                  </Button>
                </Link>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <PartnerHeroPreview />
            </ScrollReveal>
          </div>
        </Container>
      </section>

      <section className="py-16 lg:py-20 bg-white border-y border-slate-100">
        <Container>
          <ScrollReveal>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t.partnersPage.stepsTitle}
            </h2>
            <p className="mt-3 text-slate-600 max-w-2xl">{t.partnersPage.stepsSubtitle}</p>
          </ScrollReveal>
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {partnerOnboardingSteps.map((step, i) => (
              <ScrollReveal key={step.step} delay={i * 0.05}>
                <div className="card-premium p-6 h-full">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 font-black text-lg">
                    {step.step}
                  </span>
                  <h3 className="mt-4 font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </Container>
      </section>

      <section id="programmi" className="py-16 lg:py-24 bg-slate-50">
        <Container>
          <ScrollReveal>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              I quattro programmi
            </h2>
            <p className="mt-3 text-slate-600 max-w-2xl">
              Ognuno ha regole e benefici diversi. Nessuna commissione “a vita”, nessun signup pubblico
              per gli affiliati: solo percorsi ordinati.
            </p>
          </ScrollReveal>

          <div className="mt-14 space-y-8 max-w-5xl mx-auto">
            {partnerPrograms.map((p, i) => (
              <ScrollReveal key={p.id} delay={i * 0.04}>
                <ProgramCardStatic program={p} />
              </ScrollReveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 lg:py-24 bg-white border-t border-slate-100">
        <Container>
          <ScrollReveal>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t.partnersPage.flywheelTitle}
            </h2>
            <p className="mt-3 text-slate-600 max-w-2xl">{t.partnersPage.flywheelSubtitle}</p>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <div className="mt-12 flex flex-col sm:flex-row items-stretch justify-center gap-3 sm:gap-0 max-w-4xl mx-auto">
              {supplierFlywheel.map((node, i) => (
                <div key={node.id} className="flex sm:flex-1 items-center gap-3">
                  <div className="card-premium p-4 flex-1 text-center">
                    <p className="font-bold text-slate-900">{node.label}</p>
                    <p className="text-xs text-slate-500 mt-1">{node.desc}</p>
                  </div>
                  {i < supplierFlywheel.length - 1 && (
                    <ArrowRight size={20} className="text-cyan-500 shrink-0 hidden sm:block" />
                  )}
                </div>
              ))}
            </div>
          </ScrollReveal>
        </Container>
      </section>

      <section className="py-16 lg:py-24 bg-slate-950 text-white">
        <Container>
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <ScrollReveal>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {t.partnersPage.portalTitle}
              </h2>
              <p className="mt-4 text-slate-400 leading-relaxed">
                Link tracciati, segnalazioni, crediti, commissioni, documenti fiscali e materiali:
                sono nell’area riservata. Qui pubblichiamo le regole così partner e clienti sanno
                cosa aspettarsi — senza entrare a vuoto su un form di login.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-slate-300">
                <li>· Referral: link, stati, credito maturato e usato</li>
                <li>· Affiliati: profilo fiscale, storico compensi, fatture</li>
                <li>· Solution & Supplier: livelli, diritti catalogo, co-marketing</li>
              </ul>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
                <p className="text-sm text-slate-400 mb-4">Sei già partner o cliente Flexius?</p>
                <a href={appUrl} className="block">
                  <Button size="lg" className="w-full bg-white text-slate-900 hover:bg-slate-100">
                    <LogIn size={18} />
                    Accedi all’area riservata
                  </Button>
                </a>
                <p className="mt-4 text-xs text-slate-500 text-center">
                  Ancora fuori? Scrivici — ti invitiamo noi.
                </p>
                <div className="mt-3 text-center">
                  <Link
                    to="/#contatti"
                    className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    Vai ai contatti →
                  </Link>
                </div>
                {company.contact.email && (
                  <a
                    href={`mailto:${company.contact.email}?subject=Richiesta%20programma%20partner%20Flexius`}
                    className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <Mail size={14} />
                    {company.contact.email}
                  </a>
                )}
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>
    </div>
  );
}
