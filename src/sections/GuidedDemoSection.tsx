import { Link } from 'react-router-dom';
import { Clock, Play } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useContent } from '@/hooks/useContent';

export function GuidedDemoSection() {
  const t = useContent();

  return (
    <section id="demo-guidata" className="landing-section-lazy section-muted py-24 lg:py-32">
      <Container>
        <ScrollReveal>
          <SectionHeading
            eyebrow={t.guidedDemo.eyebrow}
            title={t.guidedDemo.title}
            subtitle={t.guidedDemo.subtitle}
          />
        </ScrollReveal>

        <div className="grid md:grid-cols-3 gap-5 lg:gap-6 max-w-6xl mx-auto">
          {t.guidedDemo.scenarios.map((s, i) => (
            <ScrollReveal key={s.id} delay={i * 0.06}>
              <article className="card-premium h-full p-6 flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <Badge variant="primary">{s.tag}</Badge>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                    <Clock size={14} />
                    {s.duration}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-6">{s.text}</p>
                <Link to={`/demo?scenario=${s.id}`}>
                  <Button size="sm" variant={i === 1 ? 'primary' : 'outline'} className="w-full">
                    <Play size={14} />
                    {s.cta}
                  </Button>
                </Link>
              </article>
            </ScrollReveal>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link to="/demo">
            <Button size="lg">
              {t.guidedDemo.ctaAll}
              <Play size={16} />
            </Button>
          </Link>
          <p className="text-sm text-slate-500 mt-3">{t.guidedDemo.note}</p>
        </div>
      </Container>
    </section>
  );
}
