import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { LogoMarquee } from '@/components/ui/LogoMarquee';
import { Section } from '@/components/ui/Section';
import { useContent } from '@/hooks/useContent';
import { socialProofStats } from '@/data/socialProof';

export function SocialProofSection() {
  const t = useContent();

  return (
    <Section tone="muted" size="sm">
      <ScrollReveal>
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-6">
          {t.socialProof.eyebrow}
        </p>
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <LogoMarquee comingSoonLabel={t.socialProof.comingSoon} />
      </ScrollReveal>
      <ScrollReveal delay={0.08}>
        <div className="mt-8 grid grid-cols-3 gap-4 max-w-2xl mx-auto divide-x divide-slate-200/80">
          {socialProofStats.map((stat) => (
            <div key={stat.label} className="text-center px-2 first:pl-0 last:pr-0">
              <p className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">{stat.value}</p>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1 leading-snug">{stat.label}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </Section>
  );
}
