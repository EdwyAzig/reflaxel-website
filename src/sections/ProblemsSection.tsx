import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Badge } from '@/components/ui/Badge';
import { useContent } from '@/hooks/useContent';
import { problems } from '@/data/problems';

export function ProblemsSection() {
  const t = useContent();

  return (
    <section id="soluzioni" className="section-dark py-24 lg:py-32 relative">
      <div className="absolute inset-0 grid-pattern opacity-20" aria-hidden="true" />
      <Container className="relative">
        <ScrollReveal>
          <SectionHeading title={t.problems.title} subtitle={t.problems.subtitle} dark />
        </ScrollReveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {problems.map((p, i) => (
            <ScrollReveal key={p.id} delay={i * 0.05}>
              <div
                className="card-dark card-glow p-5 h-full group hover:-translate-y-0.5 transition-all duration-300"
                data-lexy-watch="problem-card"
              >
                <Badge variant="danger" className="mb-3 bg-red-500/10 text-red-400 border-red-500/20">{t.problems.badge}</Badge>
                <p className="text-sm text-slate-300 mb-4 leading-relaxed">{p.problem}</p>
                <div className="flex items-start gap-2 pt-3 border-t border-white/5">
                  <ArrowRight size={14} className="text-flexius-cyan mt-0.5 shrink-0 group-hover:translate-x-1 transition-transform" />
                  <div>
                    <p className="text-sm font-medium text-white">{p.solution}</p>
                    <p className="text-xs text-flexius-green mt-1">{p.feature}</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
