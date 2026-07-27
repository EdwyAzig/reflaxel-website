import { Users, Link2, Zap } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

const ICONS = [Users, Link2, Zap];

export function HowSection() {
  const t = useContent();

  return (
    <section className="section-light py-24 lg:py-32">
      <Container>
        <ScrollReveal>
          <SectionHeading title={t.how.title} subtitle={t.how.subtitle} dark={false} />
        </ScrollReveal>
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {t.how.items.map((item, i) => {
            const Icon = ICONS[i] ?? Link2;
            return (
              <ScrollReveal key={item.title} delay={i * 0.08}>
                <div className="text-center p-6">
                  <div className="w-12 h-12 rounded-full border-2 border-slate-200 flex items-center justify-center mx-auto mb-4">
                    <Icon size={22} className="text-cyan-600" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.text}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
