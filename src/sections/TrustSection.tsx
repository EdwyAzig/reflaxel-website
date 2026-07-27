import {
  Database,
  Download,
  FileKey2,
  HardDrive,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

const ICONS = [ShieldCheck, Users, HardDrive, Download, FileKey2, Database] as const;

export function TrustSection() {
  const t = useContent();

  return (
    <section id="sicurezza" className="landing-section-lazy section-dark py-24 lg:py-32 relative overflow-hidden">
      <div className="absolute inset-0 mesh-bg opacity-40" aria-hidden="true" />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.35) 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <Container className="relative">
        <ScrollReveal>
          <SectionHeading
            eyebrow={t.trust.eyebrow}
            title={t.trust.title}
            subtitle={t.trust.subtitle}
            dark
          />
        </ScrollReveal>

        <div className="grid sm:grid-cols-2 gap-4 lg:gap-5 max-w-5xl mx-auto">
          {t.trust.items.map((item, i) => {
            const Icon = ICONS[i] ?? ShieldCheck;
            return (
              <ScrollReveal key={item.title} delay={i * 0.05}>
                <div className="card-premium-dark h-full p-6 lg:p-7 group">
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/15 transition-colors">
                      <Icon size={20} className="text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white mb-2">{item.title}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{item.text}</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal delay={0.15}>
          <p className="text-center text-xs text-slate-500 mt-8 max-w-2xl mx-auto">
            {t.trust.footnote}
          </p>
        </ScrollReveal>
      </Container>
    </section>
  );
}
