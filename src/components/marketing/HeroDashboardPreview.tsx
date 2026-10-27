// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { Link } from 'react-router-dom';
import {
  Clock,
  LayoutDashboard,
  Mail,
  Package,
  PlusCircle,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { company } from '@/data/company';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { HERO_PREVIEW_ACTION_ITEMS, HERO_PREVIEW_STATS } from './hero-preview/heroPreviewData';
import { HeroPreviewActionQueue } from './hero-preview/HeroPreviewActionQueue';
import { HeroPreviewKpiRow } from './hero-preview/HeroPreviewKpiRow';
import { HeroPreviewOrderPipeline } from './hero-preview/HeroPreviewOrderPipeline';
import { HeroPreviewSalesChart } from './hero-preview/HeroPreviewSalesChart';
import { formatUpdatedAt } from './hero-preview/heroPreviewUtils';
import './hero-dashboard-preview.css';

const PREVIEW_BRAND = 'RE: Flaxel';
const PREVIEW_APP_SHORT = tr("Gestionale showroom");

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: tr("Dashboard"), icon: LayoutDashboard, active: true },
  { id: 'orders', label: tr("Ordini"), icon: ShoppingCart, active: false },
  { id: 'clients', label: tr("Clienti"), icon: Users, active: false },
  { id: 'inbox', label: 'Email', icon: Mail, active: false },
  { id: 'inventory', label: tr("Inventario"), icon: Package, active: false },
  { id: 'logistics', label: tr("Logistica"), icon: Truck, active: false },
] as const;

function PreviewSidebarNav({ compact = false }: { compact?: boolean }) {
  return (
    <nav
      className={
        compact
          ? 'flex items-center justify-center gap-0.5 w-full overflow-x-auto no-scrollbar py-0.5'
          : 'flex-1 py-2 px-1.5 space-y-0.5 overflow-hidden'
      }
    >
      {SIDEBAR_ITEMS.map(({ id, label, icon: Icon, active }) => (
        <div
          key={id}
          title={label}
          className={
            compact
              ? `flex shrink-0 items-center justify-center w-8 h-8 rounded-lg ${
                  active ? 'bg-indigo-500/20 text-white' : 'text-slate-600'
                }`
              : `flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] font-semibold ${
                  active
                    ? 'bg-indigo-500/15 text-white shadow-[inset_3px_0_0_#6366f1]'
                    : 'text-slate-500'
                }`
          }
        >
          <Icon size={compact ? 14 : 13} className={active ? 'text-blue-400' : undefined} />
          {!compact && <span className="truncate">{label}</span>}
        </div>
      ))}
    </nav>
  );
}

function PreviewLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <OptimizedImage
        src={company.logos.flexiusDark}
        alt={company.name}
        width={959}
        height={661}
        className="hero-preview-logo w-[92%] max-w-[140px] h-auto object-contain mx-auto"
        loading="lazy"
        decoding="async"
      />
      <p className="text-[8px] sm:text-[9px] text-slate-500 mt-1 leading-tight">{PREVIEW_APP_SHORT}</p>
    </div>
  );
}

export function HeroDashboardPreview({
  variant = 'default',
}: {
  variant?: 'default' | 'hero' | 'teaser';
}) {
  const stats = HERO_PREVIEW_STATS;
  const isHero = variant === 'hero';
  const isTeaser = variant === 'teaser';
  const isProminent = isHero || isTeaser;

  const todayLabel = new Date().toLocaleDateString(getIntlLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const shortDate = new Date().toLocaleDateString(getIntlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Link
      to="/demo"
      className={`cms-hero-preview group block rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200/80 shadow-lg sm:shadow-xl bg-white transition-all duration-300 hover:shadow-2xl sm:hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 ${
        isHero ? 'cms-hero-preview--hero md:rounded-[1.15rem] lg:rounded-[1.25rem]' : ''
      } ${isTeaser ? 'cms-hero-preview--teaser lg:rounded-[1.25rem]' : ''}`}
      aria-label={tr("Apri la demo interattiva del gestionale RE: Flaxel")}
    >
      <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-[#0c0f14] border-b border-white/5">
        <div className="flex gap-1 sm:gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-500/80" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500/80" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500/80" />
        </div>
        <span className="text-[9px] sm:text-[10px] text-slate-400 ml-0.5 truncate min-w-0">
          <span className="hidden sm:inline">{PREVIEW_BRAND} {PREVIEW_APP_SHORT} — </span>
           {tr("Panoramica")} </span>
      </div>

      <div className="sm:hidden bg-[#0c0f14] border-b border-white/5 px-3 py-2.5 space-y-2">
        <PreviewLogo />
        <PreviewSidebarNav compact />
      </div>

      <div className="flex items-stretch">
        <aside className="hero-preview-sidebar hidden sm:flex shrink-0 flex-col self-stretch bg-[#0c0f14] border-r border-white/5">
          <div className="px-2 md:px-2.5 py-2.5 md:py-3 border-b border-white/5">
            <PreviewLogo />
          </div>
          <PreviewSidebarNav />
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <div
            className={`hero-preview-body flex-1 ${
              isProminent
                ? 'min-h-[320px] sm:min-h-[380px] lg:min-h-[400px] max-h-[360px] sm:max-h-[440px] lg:max-h-none'
                : 'min-h-[300px] sm:min-h-[360px] lg:min-h-[380px] max-h-[340px] sm:max-h-[400px] lg:max-h-[420px]'
            }`}
          >
            <div className="h-full min-w-0 bg-[#f4f6f8] overflow-hidden relative">
              <div className="absolute inset-x-0 bottom-0 h-8 sm:h-10 bg-gradient-to-t from-[#f4f6f8] to-transparent pointer-events-none z-10" />

              <div className="hero-preview-main h-full overflow-hidden p-2.5 sm:p-3 md:p-4 space-y-2 sm:space-y-3 pointer-events-none select-none">
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base md:text-lg font-extrabold text-slate-900 tracking-tight">
                       {tr("Panoramica")} </h2>
                    <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium flex items-center gap-1 flex-wrap">
                      <span className="capitalize sm:hidden">{shortDate}</span>
                      <span className="capitalize hidden sm:inline">{todayLabel}</span>
                      <span className="inline-flex items-center gap-0.5 text-slate-300">
                        <Clock size={10} />
                         {tr("agg.")} {formatUpdatedAt(stats.updatedAt)}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-1 sm:gap-1.5 shrink-0 flex-wrap">
                    <span className="btn-primary">
                      <PlusCircle size={12} />
                      <span className="hidden min-[400px]:inline">{tr("Nuova Vendita")}</span>
                      <span className="min-[400px]:hidden">{tr("Nuova")}</span>
                    </span>
                    <span className="btn-secondary">
                      <Truck size={12} />
                      <span className="hidden md:inline">{tr("Carico DDT")}</span>
                      <span className="md:hidden">{tr("DDT")}</span>
                    </span>
                  </div>
                </div>

                <div className="hero-preview-kpi-grid">
                  <HeroPreviewKpiRow stats={stats} />
                </div>

                <div className="hero-preview-actions hidden md:block">
                  <HeroPreviewActionQueue items={HERO_PREVIEW_ACTION_ITEMS} />
                </div>

                <div
                  className={`hero-preview-charts grid grid-cols-1 ${
                    isProminent ? 'lg:grid-cols-5' : 'md:grid-cols-5'
                  } gap-2`}
                >
                  <div className={`${isProminent ? 'lg:col-span-3' : 'md:col-span-3'} hero-preview-chart`}>
                    <HeroPreviewSalesChart sales={stats.sales} />
                  </div>
                  <div
                    className={`${
                      isProminent ? 'lg:col-span-2' : 'md:col-span-2'
                    } hero-preview-pipeline hidden sm:block`}
                  >
                    <HeroPreviewOrderPipeline pipeline={stats.orders.pipeline} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-2.5 sm:px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[9px] sm:text-[10px] text-slate-500 text-center group-hover:text-cyan-700 transition-colors">
            <span className="hidden sm:inline">{tr("Clicca per provare la demo interattiva →")}</span>
            <span className="sm:hidden">{tr("Tocca per aprire la demo →")}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
