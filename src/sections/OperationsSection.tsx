import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/ui/Section';
import { HeroDashboardPreview } from '@/components/marketing/HeroDashboardPreview';
import { OrderDocumentsPreview } from '@/components/marketing/OrderDocumentsPreview';
import { EmailDdtFlowPreview } from '@/components/marketing/EmailDdtFlowPreview';
import { SystemScreenshotPreview } from '@/components/marketing/SystemScreenshotPreview';
import { useContent } from '@/hooks/useContent';

export function OperationsSection() {
  const t = useContent();

  return (
    <Section id="operazioni" tone="white" size="lg" className="sx-operations">
      <ScrollReveal>
        <SectionHeading
          eyebrow={t.operations.eyebrow}
          title={t.operations.title}
          subtitle={t.operations.subtitle}
          align="center"
        />
      </ScrollReveal>

      <div className="space-y-16 lg:space-y-20 max-w-6xl mx-auto">
        {t.operations.items.map((item, i) => {
          const reversed = i % 2 === 1;
          const preview = item.preview ?? 'default';
          const isSystemPreview =
            preview === 'order-documents' ||
            preview === 'email-ddt-flow' ||
            preview === 'system-screenshot';

          return (
            <ScrollReveal key={item.title} delay={i * 0.05}>
              <article className="sx-operation rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 lg:p-10 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                <div
                  className={`grid gap-8 lg:gap-12 items-center lg:grid-cols-2 ${
                    reversed ? 'lg:[&>*:first-child]:order-2' : ''
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700 mb-3">
                      {item.step}
                    </p>
                    {item.tagline && (
                      <p className="text-sm font-medium text-slate-500 mb-2">{item.tagline}</p>
                    )}
                    <h3 className="text-2xl sm:text-[1.65rem] font-bold text-slate-900 tracking-tight mb-4">
                      {item.title}
                    </h3>
                    <p className={`text-base text-slate-600 leading-relaxed ${item.textExtra ? 'mb-3' : 'mb-5'}`}>
                      {item.text}
                    </p>
                    {item.textExtra && (
                      <p className="text-sm text-slate-600 leading-relaxed mb-5">{item.textExtra}</p>
                    )}
                    <ul className="space-y-2 mb-6">
                      {item.points.map((p) => (
                        <li key={p} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                          {p}
                        </li>
                      ))}
                    </ul>
                    <Link to="/demo">
                      <Button variant="outline" size="md">
                        {item.cta}
                        <ArrowRight size={16} />
                      </Button>
                    </Link>
                  </div>

                  <div className="min-w-0">
                    {preview === 'email-ddt-flow' && item.screens && item.flowSteps && (
                      <EmailDdtFlowPreview
                        screens={item.screens}
                        flowSteps={item.flowSteps}
                        documents={item.documents}
                      />
                    )}
                    {preview === 'order-documents' && <OrderDocumentsPreview />}
                    {preview === 'system-screenshot' && item.screen && (
                      <SystemScreenshotPreview
                        src={item.screen.src}
                        alt={item.screen.alt}
                        label={item.screen.label}
                        document={item.documents?.[0]}
                      />
                    )}
                    {preview === 'default' && !isSystemPreview && (
                      <HeroDashboardPreview variant="teaser" />
                    )}
                  </div>
                </div>
              </article>
            </ScrollReveal>
          );
        })}
      </div>
    </Section>
  );
}
