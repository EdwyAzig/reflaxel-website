import {
  Cloud,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageCircle,
  Printer,
  QrCode,
  Database,
  type LucideIcon,
} from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Badge } from '@/components/ui/Badge';
import { Section } from '@/components/ui/Section';
import { useContent } from '@/hooks/useContent';
import { integrations, integrationCategoryLabels, type Integration } from '@/data/integrations';

const integrationIcons: Record<string, LucideIcon> = {
  sdi: FileText,
  aruba: Cloud,
  pec: Mail,
  whatsapp: MessageCircle,
  qr: QrCode,
  phomemo: Printer,
  pdf: FileText,
  excel: FileSpreadsheet,
  supabase: Database,
};

function IntegrationTile({ item }: { item: Integration }) {
  const Icon = integrationIcons[item.id] ?? Cloud;

  return (
    <div className="group h-full flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 transition-all duration-300 hover:border-cyan-200 hover:shadow-[0_8px_30px_rgba(6,182,212,0.08)]">
      <div className="flex items-start gap-3 mb-3">
        <div className="shrink-0 w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-cyan-700 group-hover:bg-cyan-50 group-hover:border-cyan-100 transition-colors">
          <Icon size={18} strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <Badge variant="outline" className="text-[10px] mb-2">
            {integrationCategoryLabels[item.category]}
          </Badge>
          <h3 className="font-semibold text-slate-900 text-sm leading-snug">{item.name}</h3>
        </div>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mt-auto">{item.description}</p>
    </div>
  );
}

export function IntegrationsSection() {
  const t = useContent();

  return (
    <Section id="integrazioni" tone="muted" size="md">
      <ScrollReveal>
        <SectionHeading
          eyebrow={t.integrationsSection.eyebrow}
          title={t.integrationsSection.title}
          subtitle={t.integrationsSection.subtitle}
          align="center"
        />
      </ScrollReveal>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
        {integrations.map((item, i) => (
          <ScrollReveal key={item.id} delay={i * 0.03}>
            <IntegrationTile item={item} />
          </ScrollReveal>
        ))}
      </div>
    </Section>
  );
}
