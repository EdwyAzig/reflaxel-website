// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { pricingPlans } from '@/data/pricing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';

interface Props {
  compact?: boolean;
  showBillingToggle?: boolean;
}

export function PricingCards({ compact = false, showBillingToggle = false }: Props) {
  const navigate = useNavigate();
  const t = useContent();
  const [yearly, setYearly] = useState(false);

  const handleCta = (planId: string, disabled?: boolean) => {
    if (disabled) return;
    if (compact) {
      navigate(`/pricing?plan=${planId}`);
    } else {
      navigate(`/?plan=${planId}#contatti`);
    }
  };

  const displayPrice = (monthly: number | null) => {
    if (monthly === null) return null;
    if (yearly) return Math.round(monthly * 0.85);
    return monthly;
  };

  const highlightCount = compact ? 4 : 5;

  return (
    <div className="space-y-6">
      {showBillingToggle && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              !yearly ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {t.pricingPage.billingMonthly}
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              yearly ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {t.pricingPage.billingYearly}{' '}
            <span className="text-emerald-500 text-xs">{t.pricingPage.yearlyDiscount}</span>
          </button>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
        {pricingPlans
          .filter((p) => p.id !== 'enterprise')
          .map((plan, i) => (
            <ScrollReveal key={plan.id} delay={i * 0.05}>
              <div
                className={`card-premium p-6 h-full flex flex-col relative transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${
                  plan.id === 'professional' ? 'ring-2 ring-cyan-500/40 shadow-md lg:scale-[1.02] lg:z-10' : ''
                }`}
                data-lexy-watch={plan.id === 'professional' ? 'pricing-pro' : undefined}
              >
                {plan.badge && (
                  <Badge
                    variant={plan.unavailable ? 'outline' : plan.id === 'professional' ? 'primary' : 'warning'}
                    className="absolute -top-2.5 left-4"
                  >
                    {plan.badge}
                  </Badge>
                )}
                <h3 className="text-lg font-bold mb-1 text-slate-900">{plan.name}</h3>
                <div className="mb-3">
                  {plan.priceMonthly !== null ? (
                    <div className="text-3xl font-black text-slate-900">
                      €{displayPrice(plan.priceMonthly)}
                      <span className="text-sm font-normal text-slate-500">
                        {yearly ? t.pricingPage.yearly : t.pricingPage.monthly}
                      </span>
                    </div>
                  ) : (
                    <div className="text-2xl font-bold text-slate-900">{plan.priceLabel}</div>
                  )}
                  {plan.activationFee !== null && (
                    <p className="text-xs mt-1 text-slate-500">
                       {tr("Attivazione €")}{plan.activationFee.toLocaleString(getIntlLocale())}
                    </p>
                  )}
                </div>
                <p className="text-sm mb-4 text-slate-600 leading-relaxed">{plan.description}</p>
                <ul className="space-y-2 mb-4 flex-1">
                  {plan.highlights.slice(0, highlightCount).map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs sm:text-sm text-slate-600">
                      <Check size={14} className="text-flexius-green mt-0.5 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                  {compact && plan.highlights.length > highlightCount && (
                    <li className="text-xs text-slate-400 pl-6">
                      +{plan.highlights.length - highlightCount}  {tr("funzioni in confronto completo")} </li>
                  )}
                </ul>
                {plan.disclaimer && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-3 leading-relaxed">
                    {plan.disclaimer}
                  </p>
                )}
                <Button
                  size={compact ? 'sm' : 'md'}
                  variant={plan.id === 'professional' ? 'primary' : 'outline'}
                  className="w-full mt-auto"
                  disabled={plan.disabled}
                  onClick={() => handleCta(plan.id, plan.disabled)}
                >
                  {plan.cta}
                </Button>
              </div>
            </ScrollReveal>
          ))}
      </div>

      <ScrollReveal delay={0.15}>
        <div
          className={`border border-slate-200/80 bg-white/80 backdrop-blur-sm ${
            compact ? 'rounded-xl p-5 sm:p-6' : 'card-light p-6 sm:p-8'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h3 className="text-lg font-bold text-slate-900">{tr("Enterprise Partner")}</h3>
                <Badge variant="outline">{tr("Percorso su misura")}</Badge>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed max-w-2xl">
                 {tr("Multi-sede, integrazioni, SLA dedicato e onboarding avanzato. Accesso su invito: raccogliamo richieste e definiamo un percorso personalizzato.")} </p>
              {!compact && (
                <ul className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
                  {pricingPlans
                    .find((p) => p.id === 'enterprise')
                    ?.highlights.slice(0, 4)
                    .map((h) => (
                      <li key={h} className="flex items-start gap-2 text-xs text-slate-600">
                        <Check size={12} className="text-flexius-green mt-0.5 shrink-0" />
                        {h}
                      </li>
                    ))}
                </ul>
              )}
            </div>
            <div className="shrink-0">
              <Button size={compact ? 'sm' : 'lg'} variant="outline" onClick={() => handleCta('enterprise')}>
                 {tr("Entra nella lista d’attesa")} </Button>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
