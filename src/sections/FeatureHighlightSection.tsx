import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { features } from '@/data/features';
import { categoryLabels, statusLabels } from '@/data/pricing';

const HIGHLIGHT_IDS = [
  'order-mgmt',
  'warehouse-map',
  'catalog-curator',
  'e-invoice',
  'ai-ddt-read',
  'mobile-nav',
];

export function FeatureHighlightSection() {
  const t = useContent();
  const highlighted = HIGHLIGHT_IDS.map((id) => features.find((f) => f.id === id)).filter(Boolean);

  return (
    <section className="section-elevated py-24 lg:py-32 relative">
      <div className="absolute inset-0 bg-flexius-gradient-subtle opacity-50" aria-hidden="true" />
      <Container className="relative">
        <ScrollReveal>
          <SectionHeading title={t.features.title} subtitle={t.features.subtitle} dark />
        </ScrollReveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {highlighted.map((f, i) => f && (
            <ScrollReveal key={f.id} delay={i * 0.05}>
              <div className="card-dark card-glow p-5 h-full hover:border-white/20 transition-all duration-300">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <Badge variant="primary" className="bg-blue-500/10 text-blue-400 border-blue-500/20">{categoryLabels[f.category]}</Badge>
                  {f.status !== 'available' && (
                    <Badge variant="warning" className="bg-amber-500/10 text-amber-400">{statusLabels[f.status]}</Badge>
                  )}
                </div>
                <h3 className="font-semibold text-white mb-2">{f.name}</h3>
                <p className="text-sm text-slate-400 flex-1">{f.benefit}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
        <div className="text-center">
          <Link to="/features">
            <Button variant="outline" size="lg">
              {t.features.cta}
              <ArrowRight size={18} />
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
}
