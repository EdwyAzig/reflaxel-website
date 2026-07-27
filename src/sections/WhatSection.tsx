import { ShoppingCart, Package, Warehouse, Mail } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

const ICONS = [ShoppingCart, Package, Warehouse, Mail];

export function WhatSection() {
  const t = useContent();

  return (
    <section id="cosa-facciamo" className="section-muted py-24 lg:py-32">
      <Container>
        <ScrollReveal>
          <SectionHeading title={t.what.title} subtitle={t.what.subtitle} dark={false} />
        </ScrollReveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {t.what.items.map((item, i) => {
            const Icon = ICONS[i] ?? Package;
            return (
              <ScrollReveal key={item.title} delay={i * 0.05}>
                <div className="card-light-hover p-6 h-full">
                  <div className="w-10 h-10 rounded-xl bg-flexius-gradient flex items-center justify-center mb-4">
                    <Icon size={20} className="text-white" />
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
