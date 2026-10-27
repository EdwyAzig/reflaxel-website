// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Globe, Megaphone, Code2, ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const services = [
  {
    icon: Globe,
    title: tr("Siti Web"),
    description: tr("Progettazione e sviluppo di siti web moderni, veloci e orientati alla conversione."),
    href: '/siti-web',
    color: 'from-[#6d5da8]',
  },
  {
    icon: Megaphone,
    title: 'Marketing',
    description: tr("Strategie integrate: SEO, social, content e advertising. Dal posizionamento alla crescita."),
    href: '/marketing',
    color: 'from-[#928bc9]',
  },
  {
    icon: Code2,
    title: 'Software',
    description: tr("Gestionale e sistemi operativi per il tuo business. Ordini, clienti, operazioni in un flusso."),
    href: '/software',
    color: 'from-[#b2abea]',
  },
];

export function ServicesCardsSection() {
  return (
    <section className="py-24 lg:py-32 bg-[#f2f0e6]">
      <Container>
        <ScrollReveal>
          <div className="mb-12">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#928bc9] mb-3">
               {tr("✦ Tre pilastri interconnessi")} </p>
            <h2 className="text-4xl sm:text-5xl lg:text-[3.2rem] font-bold text-[#2c2e33] max-w-3xl leading-tight mb-4">
               {tr("Software, Siti Web e Marketing")} </h2>
            <p className="text-lg text-[#6b6a72] max-w-2xl">
               {tr("Non separati. Coordinati. Un'idea diventa realtà quando sito, marketing e gestione lavorano insieme.")} </p>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-3 gap-6">
          {services.map((service, i) => {
            const Icon = service.icon;
            return (
              <ScrollReveal key={service.title} delay={i * 0.1}>
                <Link to={service.href}>
                  <motion.div
                    className="group h-full rounded-2xl border border-[#e5e1d8] bg-white p-8 hover:shadow-xl transition-shadow duration-300 cursor-pointer"
                    whileHover={{ y: -4 }}
                  >
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${service.color} to-[#928bc9] flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
                      <Icon size={24} className="text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-[#2c2e33] mb-3">{service.title}</h3>
                    <p className="text-[#6b6a72] mb-5 leading-relaxed">{service.description}</p>
                    <div className="flex items-center gap-2 text-[#928bc9] font-semibold group-hover:gap-3 transition-all">
                       {tr("Scopri di più")} <ArrowRight size={18} />
                    </div>
                  </motion.div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal delay={0.3}>
          <div className="mt-16 p-8 rounded-2xl border border-[#928bc9]/30 bg-white/50 backdrop-blur-sm">
            <p className="text-center text-lg text-[#2c2e33] leading-relaxed">
              <span className="font-bold">{tr("Come funziona:")}</span>  {tr("Un'idea ti arriva.")} <span className="text-[#928bc9]">  {tr("Noi la trasformiamo")}</span>  {tr("— partendo dal sito, passando per marketing, fino al software che gestisce il tuo business. Tutto interconnesso.")} </p>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
