import React, { useMemo, useState } from 'react';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';
import {
  LayoutDashboard, ShoppingCart, ScanLine, Users, LayoutGrid,
  Mail, ListTodo, CreditCard, Package, QrCode,
  Printer, Truck, Bell, Settings, Calculator, LogOut, User, X, Briefcase,
  ImagePlus, Sparkles,
} from 'lucide-react';
import { ROLE_LABELS } from '../auth';
import { isWorkerRole } from '../permissions';
import { filterDemoNavGroups, filterDemoNavItems, collapseDemoNavGroupsIfEssential } from '@cms/demo/demoNavFilter';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { DemoPlanIndicator } from '@cms/components/demo/DemoPlanIndicator';
import { useOrganization } from '@cms/contexts/OrganizationContext';

const PRIMARY_TABS = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'mobile-orders', label: 'Ordini', icon: ShoppingCart },
  { id: 'warehouse', label: 'Scanner', icon: ScanLine },
  { id: 'logistics', label: 'Logistica', icon: Truck },
] as const;

type MoreNavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badgeKey?: 'notifications';
};

const MORE_SECTIONS: { title: string; items: MoreNavItem[] }[] = [
  {
    title: 'Ufficio',
    items: [
      { id: 'inbox', label: 'Email', icon: Mail },
      { id: 'email-tasks', label: 'Task', icon: ListTodo },
      { id: 'clients', label: 'Clienti', icon: Users },
      { id: 'notifications', label: 'Notifiche', icon: Bell, badgeKey: 'notifications' as const },
    ],
  },
  {
    title: 'Magazzino/Catalogo',
    items: [
      { id: 'inventory', label: 'Inventario', icon: Package },
      { id: 'catalog-admin', label: 'Curatore', icon: ImagePlus },
      { id: 'catalog-showroom', label: 'Vetrina', icon: Sparkles },
      { id: 'suppliers', label: 'Fornitori', icon: Briefcase },
      { id: 'supplierinvoices', label: 'Scadenze', icon: CreditCard },
    ],
  },
  {
    title: 'Magazzino',
    items: [
      { id: 'warehouse-map', label: 'Mappa', icon: LayoutGrid },
      { id: 'pallets', label: 'Bancali', icon: QrCode },
      { id: 'qr-creator', label: 'QR Studio', icon: Printer },
    ],
  },
  {
    title: 'Strumenti',
    items: [
      { id: '__calculator__', label: 'Calcolatore', icon: Calculator },
      { id: 'settings', label: 'Impostazioni', icon: Settings },
    ],
  },
];

const WORKER_PRIMARY_TABS = [
  { id: 'worker-dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'mobile-orders', label: 'Ordini', icon: ShoppingCart },
  { id: 'warehouse', label: 'Scanner', icon: ScanLine },
  { id: 'logistics', label: 'Logistica', icon: Truck },
] as const;

const WORKER_MORE_SECTIONS: { title: string; items: MoreNavItem[] }[] = [
  {
    title: 'Operativo',
    items: [
      { id: 'clients', label: 'Clienti', icon: Users },
      { id: 'inventory', label: 'Inventario', icon: Package },
      { id: 'catalog-showroom', label: 'Vetrina', icon: Sparkles },
      { id: 'catalog-admin', label: 'Curatore', icon: ImagePlus },
      { id: 'warehouse-map', label: 'Mappa', icon: LayoutGrid },
      { id: 'pallets', label: 'Bancali', icon: QrCode },
    ],
  },
  {
    title: 'Strumenti',
    items: [
      { id: '__calculator__', label: 'Calcolatore', icon: Calculator },
    ],
  },
];

interface MobileBottomNavProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  notificationCount?: number;
  onOpenCalculator?: () => void;
  currentUser?: { name: string; role: string } | null;
  onLogout?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onNavigate,
  notificationCount = 0,
  onOpenCalculator,
  currentUser,
  onLogout,
}) => {
  const { features } = useOrganization();
  const [moreOpen, setMoreOpen] = useState(false);
  const isWorker = isWorkerRole(currentUser?.role);

  const primaryTabs = useMemo(() => {
    const base = isWorker ? WORKER_PRIMARY_TABS : PRIMARY_TABS;
    return filterDemoNavItems([...base]);
  }, [isWorker, features]);

  const moreSections = useMemo(() => {
    if (isWorker) return collapseDemoNavGroupsIfEssential(filterDemoNavGroups(WORKER_MORE_SECTIONS));

    const officeItems = filterDemoNavItems([
      ...(features.emailInbox
        ? [
            { id: 'inbox', label: 'Email', icon: Mail },
            { id: 'email-tasks', label: 'Task', icon: ListTodo },
          ]
        : []),
      { id: 'clients', label: 'Clienti', icon: Users },
      { id: 'notifications', label: 'Notifiche', icon: Bell, badgeKey: 'notifications' as const },
    ]);
    const catalogItems = filterDemoNavItems([
      { id: 'inventory', label: 'Inventario', icon: Package },
      { id: 'catalog-admin', label: 'Curatore', icon: ImagePlus },
      { id: 'catalog-showroom', label: 'Vetrina', icon: Sparkles },
      { id: 'suppliers', label: 'Fornitori', icon: Briefcase },
      ...(features.supplierInvoices
        ? [{ id: 'supplierinvoices', label: 'Scadenze', icon: CreditCard }]
        : []),
    ]);
    return collapseDemoNavGroupsIfEssential(filterDemoNavGroups([
      { title: 'Ufficio', items: officeItems },
      { title: 'Magazzino/Catalogo', items: catalogItems },
      MORE_SECTIONS[2],
      {
        title: 'Strumenti',
        items: MORE_SECTIONS[3].items.filter(
          (item) => !(IS_WEBSITE_DEMO && item.id === 'settings'),
        ),
      },
    ]));
  }, [features, isWorker]);

  const moreTabIds = useMemo(
    () =>
      new Set(
        moreSections.flatMap((s) => s.items.map((i) => i.id)).filter((id) => !id.startsWith('__'))
      ),
    [moreSections]
  );

  useBodyScrollLock(moreOpen);
  const tabBase = activeTab.split('?')[0];
  const isMoreActive = moreTabIds.has(tabBase);

  const navigate = (tab: string) => {
    if (tab === '__calculator__') {
      onOpenCalculator?.();
      setMoreOpen(false);
      return;
    }
    onNavigate(tab);
    setMoreOpen(false);
  };

  return (
    <>
      <nav
        className="mobile-bottom-nav md:hidden"
        style={{
          bottom: 'var(--mobile-keyboard-inset, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        aria-label="Navigazione principale"
      >
        <div className="flex items-stretch h-14 max-w-lg mx-auto">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`mobile-bottom-nav__btn ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span className="mobile-bottom-nav__label">{tab.label}</span>
                {isActive && <span className="mobile-bottom-nav__indicator" />}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`mobile-bottom-nav__btn ${isMoreActive || moreOpen ? 'is-active' : ''}`}
          >
            <LayoutGrid size={22} strokeWidth={isMoreActive || moreOpen ? 2.5 : 2} />
            <span className="mobile-bottom-nav__label">Altro</span>
            {notificationCount > 0 && (
              <span className="absolute top-2 right-[calc(50%-18px)] min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-[60] flex flex-col justify-end">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setMoreOpen(false)}
            aria-label="Chiudi menu"
          />
          <div
            className="mobile-sheet"
            style={{
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="mobile-sheet__handle" />
            </div>

            <div className="px-5 pb-3 flex items-center justify-between shrink-0 border-b border-[var(--border-color)]">
              <h2 className="mobile-sheet__title">Menu</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="mobile-icon-btn"
              >
                <X size={22} />
              </button>
            </div>

            {currentUser && (
              <div className="px-5 py-3 flex items-center gap-3 border-b border-[var(--border-color)] shrink-0">
                <div className="mobile-user-chip">
                  <User size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{currentUser.name}</p>
                  <p className="text-xs settings-muted">{ROLE_LABELS[currentUser.role] || currentUser.role}</p>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => { onLogout(); setMoreOpen(false); }}
                    className="p-2.5 rounded-xl text-red-500 bg-red-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    aria-label="Esci"
                  >
                    <LogOut size={18} />
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
              {IS_WEBSITE_DEMO && (
                <div>
                  <p className="mobile-sheet__section-label">Piano demo</p>
                  <DemoPlanIndicator variant="mobile-menu" />
                </div>
              )}
              {moreSections.map((section) => (
                <div key={section.title}>
                  <p className="mobile-sheet__section-label">{section.title}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = tabBase === item.id;
                      const showBadge = item.badgeKey === 'notifications' && notificationCount > 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate(item.id)}
                          className={`mobile-menu-tile ${isActive ? 'is-active' : ''}`}
                        >
                          <Icon size={22} />
                          <span className="mobile-menu-tile__label">{item.label}</span>
                          {showBadge && (
                            <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                              {notificationCount > 9 ? '9+' : notificationCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
