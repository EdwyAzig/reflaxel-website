import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Sparkles, X } from 'lucide-react';
import type { PackageTier } from '@/data/types';
import { useOrganization } from '../../contexts/OrganizationContext';
import {
  buildDemoPlanModules,
  getDemoActivePlan,
  getDemoPricingPlans,
} from '../../demo/demoPlan';
import {
  DEMO_PLAN_CHANGED_EVENT,
  getDemoSelectedPlanId,
} from '../../demo/demoPlanSession';
import { setDemoPlan } from '../../services/api';

function formatPlanPrice(plan: ReturnType<typeof getDemoActivePlan>) {
  if (plan.priceMonthly != null) return `€${plan.priceMonthly}/mese`;
  return plan.priceLabel ?? 'Su progetto';
}

export type DemoPlanIndicatorVariant = 'nav' | 'mobile-menu';

interface DemoPlanIndicatorProps {
  variant?: DemoPlanIndicatorVariant;
}

export const DemoPlanIndicator: React.FC<DemoPlanIndicatorProps> = ({ variant = 'nav' }) => {
  const { reloadOrganization } = useOrganization();
  const [open, setOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<PackageTier>(getDemoSelectedPlanId());
  const [switching, setSwitching] = useState<PackageTier | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const activePlan = useMemo(
    () => getDemoPricingPlans().find((p) => p.id === selectedPlanId) ?? getDemoActivePlan(),
    [selectedPlanId],
  );
  const allPlans = getDemoPricingPlans();
  const modules = useMemo(() => buildDemoPlanModules(selectedPlanId), [selectedPlanId]);
  const active = modules.filter((m) => m.active);
  const inactive = modules.filter((m) => !m.active);

  useEffect(() => {
    const onPlanChange = (event: Event) => {
      const planId = (event as CustomEvent<{ planId: PackageTier }>).detail?.planId;
      if (planId) setSelectedPlanId(planId);
    };
    window.addEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
    return () => window.removeEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [open]);

  const handleSelectPlan = useCallback(
    async (planId: PackageTier) => {
      if (planId === selectedPlanId || planId === 'enterprise') return;
      const plan = allPlans.find((p) => p.id === planId);
      if (plan?.unavailable) return;

      setSwitching(planId);
      try {
        setDemoPlan(planId);
        await reloadOrganization();
        setSelectedPlanId(planId);
        setOpen(false);
      } finally {
        setSwitching(null);
      }
    },
    [allPlans, reloadOrganization, selectedPlanId],
  );

  return (
    <div
      ref={rootRef}
      className={`demo-plan-indicator demo-plan-indicator--${variant}`}
    >
      <button
        type="button"
        className={`demo-plan-trigger demo-plan-trigger--${variant}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <Sparkles size={17} className="demo-plan-trigger__icon shrink-0 text-indigo-400" aria-hidden />
        <span className="demo-plan-trigger__text flex-1 min-w-0">
          <span className="demo-plan-trigger__eyebrow">Stai vedendo il piano</span>
          <span className="demo-plan-trigger__name">{activePlan.name}</span>
        </span>
        <ChevronDown size={16} className={`demo-plan-trigger__chev shrink-0 ${open ? 'is-open' : ''}`} aria-hidden />
      </button>

      {open && (
        <div className={`demo-plan-panel demo-plan-panel--${variant}`} role="dialog" aria-label="Piani e moduli demo">
          <div className="demo-plan-panel__head">
            <p className="demo-plan-panel__eyebrow">Piano attivo in questa demo</p>
            <p className="demo-plan-panel__title">{activePlan.name}</p>
            <p className="demo-plan-panel__price">{formatPlanPrice(activePlan)}</p>
            <p className="demo-plan-panel__desc">{activePlan.description}</p>
            {activePlan.badge && (
              <span className="demo-plan-panel__badge">{activePlan.badge}</span>
            )}
          </div>

          <div className="demo-plan-panel__plans">
            <p className="demo-plan-panel__plans-label">Scegli un piano da provare</p>
            <ul className="demo-plan-panel__plan-list">
              {allPlans.map((plan) => {
                const isCurrent = plan.id === selectedPlanId;
                const isUnavailable = plan.unavailable === true;
                const isLoading = switching === plan.id;
                return (
                  <li key={plan.id}>
                    <button
                      type="button"
                      disabled={isUnavailable || isLoading}
                      className={`demo-plan-panel__plan-row${isCurrent ? ' is-current' : ''}${isUnavailable ? ' is-unavailable' : ' is-selectable'}${isLoading ? ' is-loading' : ''}`}
                      onClick={() => void handleSelectPlan(plan.id)}
                    >
                      <div className="demo-plan-panel__plan-main">
                        <span className="demo-plan-panel__plan-name">{plan.name}</span>
                        {plan.badge && !isCurrent && (
                          <span className="demo-plan-panel__plan-badge">{plan.badge}</span>
                        )}
                        {isCurrent && <span className="demo-plan-panel__plan-here">Attivo ora</span>}
                        {isLoading && <span className="demo-plan-panel__plan-here">Attivazione…</span>}
                      </div>
                      <span className="demo-plan-panel__plan-price">
                        {plan.priceMonthly != null ? `€${plan.priceMonthly}/mese` : plan.priceLabel ?? '—'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="demo-plan-panel__cols">
            <section>
              <h3 className="demo-plan-panel__section">
                <Check size={13} aria-hidden />
                Attivo con {activePlan.name} ({active.length})
              </h3>
              <ul className="demo-plan-panel__list">
                {active.map((m) => (
                  <li key={m.id} className="demo-plan-panel__item demo-plan-panel__item--on">
                    <Check size={12} className="shrink-0" aria-hidden />
                    <span>
                      {m.label}
                      {m.hint && <span className="demo-plan-panel__hint">{m.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="demo-plan-panel__section demo-plan-panel__section--muted">
                <X size={13} aria-hidden />
                Non incluso ({inactive.length})
              </h3>
              <ul className="demo-plan-panel__list">
                {inactive.map((m) => (
                  <li key={m.id} className="demo-plan-panel__item demo-plan-panel__item--off">
                    <X size={12} className="shrink-0" aria-hidden />
                    <span>
                      {m.label}
                      {m.hint && <span className="demo-plan-panel__hint">{m.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <p className="demo-plan-panel__foot">
            Sandbox demo — i dati si azzerano dopo 15 minuti di inattività.
          </p>
        </div>
      )}
    </div>
  );
};
