
import React, { useState, useMemo } from 'react';
import {
  ChevronDown, ChevronRight, Mail, Printer, LogOut, User, ListTodo, Calculator, Briefcase, Map, Euro,
  QrCode, Settings as SettingsIcon, CreditCard, Inbox,
  LayoutDashboard, Package, Users, ShoppingCart, Truck, ScanLine, Bell,
} from 'lucide-react';
import { ROLE_LABELS } from './auth';
import { isCustomerRole, isWorkerRole } from './permissions';
import { filterDemoNavGroups, collapseDemoNavGroupsIfEssential } from '../demo/demoNavFilter';
import { filterProductionNavGroups } from '../utils/productionNavFilter';
import { useOrganization } from '../contexts/OrganizationContext';
import { scrollAppToTop } from './mobile/mobileAppShell';
import logoWhite from '../Logo_White.png';
import { IS_WEBSITE_DEMO } from '../demo/demoConfig';
import { DemoPlanIndicator } from './demo/DemoPlanIndicator';
import {
  DEMO_APP_NAME,
  DEMO_APP_SHORT,
  DEMO_APP_TAGLINE,
  DEMO_BRAND_NAME,
  DEMO_COMPANY,
  DEMO_LOGO_MARK,
  DEMO_LOGO_LIGHT,
} from '../demo/demoBranding';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notificationCount: number;
  onOpenCalculator?: () => void;
  currentUser?: { name: string; role: string } | null;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  notificationCount,
  onOpenCalculator,
  currentUser,
  onLogout,
}) => {
  const { features } = useOrganization();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Vendite: true,
    'Magazzino/Catalogo': true,
    Magazzino: true,
  });

  const toggleGroup = (title: string) => {
    setOpenGroups(prev => ({ ...prev, [title]: !prev[title] }));
  };

  const isWorker = isWorkerRole(currentUser?.role);
  const isCustomer = isCustomerRole(currentUser?.role);

  const menuGroups = useMemo(() => {
    if (isCustomer) {
      return collapseDemoNavGroupsIfEssential(filterDemoNavGroups([
        {
          title: 'Showroom',
          items: [
            { id: 'catalog-showroom', label: 'Catalogo', icon: Package, color: 'text-teal-400' },
          ],
        },
      ]));
    }

    if (isWorker) {
      return collapseDemoNavGroupsIfEssential(filterDemoNavGroups([
        {
          title: 'Operativo',
          items: [
            { id: 'worker-dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-blue-400' },
            { id: 'orders', label: 'Ordini', icon: ShoppingCart, color: 'text-violet-400' },
            { id: 'clients', label: 'Clienti', icon: Users, color: 'text-sky-400' },
          ],
        },
        {
          title: 'Magazzino',
          items: [
            { id: 'inventory', label: 'Inventario', icon: Package, color: 'text-teal-400' },
            { id: 'warehouse', label: 'Scanner', icon: ScanLine, color: 'text-orange-400' },
            { id: 'warehouse-map', label: 'Mappa', icon: Map, color: 'text-cyan-400' },
            { id: 'pallets', label: 'Bancali', icon: QrCode, color: 'text-amber-400' },
            { id: 'logistics', label: 'Logistica', icon: Truck, color: 'text-rose-400' },
          ],
        },
      ]));
    }

    const groups = [
      {
        title: 'Vendite',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-blue-400' },
          { id: 'leads', label: 'Contatti', icon: Inbox, color: 'text-cyan-400' },
          { id: 'orders', label: 'Ordini', icon: ShoppingCart, color: 'text-violet-400' },
          { id: 'clients', label: 'Clienti', icon: Users, color: 'text-sky-400' },
          ...(features.emailInbox
            ? [
                { id: 'inbox', label: 'Email', icon: Mail, color: 'text-indigo-400' },
                { id: 'email-tasks', label: 'Task', icon: ListTodo, color: 'text-violet-400' },
              ]
            : []),
        ],
      },
      {
        title: 'Magazzino/Catalogo',
        items: [
          { id: 'inventory', label: 'Inventario', icon: Package, color: 'text-teal-400' },
          { id: 'supplier-pricing', label: 'Prezzi fornitori', icon: Euro, color: 'text-emerald-400' },
          { id: 'suppliers', label: 'Fornitori', icon: Briefcase, color: 'text-blue-400' },
          ...(features.supplierInvoices
            ? [{ id: 'supplierinvoices', label: 'Scadenze', icon: CreditCard, color: 'text-rose-400' }]
            : []),
        ],
      },
      {
        title: 'Magazzino',
        items: [
          { id: 'warehouse', label: 'Scanner', icon: ScanLine, color: 'text-orange-400' },
          { id: 'warehouse-map', label: 'Mappa Magazzino', icon: Map, color: 'text-cyan-400' },
          { id: 'logistics', label: 'Logistica', icon: Truck, color: 'text-rose-400' },
          { id: 'pallets', label: 'Bancali', icon: QrCode, color: 'text-amber-400' },
          { id: 'qr-creator', label: 'QR Studio', icon: Printer, color: 'text-fuchsia-500' },
        ],
      },
    ];
    return collapseDemoNavGroupsIfEssential(filterProductionNavGroups(filterDemoNavGroups(groups)));
  }, [features, isWorker, isCustomer]);

  const handleSelectTab = (tab: string) => {
    setActiveTab(tab);
    window.setTimeout(() => scrollAppToTop('auto'), 50);
  };

  const NavItem = ({
    item,
    accentClass,
  }: {
    item: { id: string; label: string; icon: React.ElementType; color: string; matchPrefix?: string };
    accentClass: string;
  }) => {
    const Icon = item.icon;
    const tabBase = activeTab.split('?')[0];
    const isActive = item.matchPrefix
      ? tabBase.startsWith(item.matchPrefix)
      : tabBase === item.id;
    return (
      <button
        key={item.id}
        onClick={() => handleSelectTab(item.id)}
        className={`
          w-full flex items-center gap-3 px-4 py-2.5 rounded-xl
          transition-all duration-200 group relative
          ${isActive
            ? `${accentClass} text-white font-semibold`
            : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
          }
        `}
      >
        {isActive && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full"
            style={{ background: 'var(--brand-primary)', boxShadow: '0 0 10px 2px var(--brand-primary-ring)' }}
          />
        )}
        <Icon
          size={18}
          className={`flex-shrink-0 transition-all duration-200
            ${isActive ? 'text-white' : item.color + ' group-hover:text-white'}
          `}
        />
        <span className="text-sm truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <div
      className={`hidden md:flex md:flex-col md:w-64 md:shrink-0 md:h-screen md:static${IS_WEBSITE_DEMO ? ' flexius-demo-sidebar' : ''}`}
      style={
        IS_WEBSITE_DEMO
          ? undefined
          : {
              background: 'linear-gradient(180deg, #0d1424 0%, #0f1a2e 50%, #0d1424 100%)',
              borderRight: '1px solid rgba(255,255,255,0.06)',
            }
      }
    >
      <div
        className={`${IS_WEBSITE_DEMO ? 'flexius-sidebar-logo-wrap' : 'px-5 py-5 flex items-center gap-3 border-b border-white/[0.06]'}`}
      >
        {IS_WEBSITE_DEMO ? (
          <>
            <div className="flexius-sidebar-logo-plate shrink-0">
              <img
                src={DEMO_LOGO_MARK}
                alt={DEMO_APP_NAME}
                className="flexius-sidebar-logo-img"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-none tracking-tight flexius-sidebar-title truncate">
                {DEMO_BRAND_NAME}
              </h1>
              <p className="text-[10px] text-slate-500 mt-0.5 font-medium tracking-wide uppercase truncate">
                {DEMO_APP_SHORT}
              </p>
            </div>
          </>
        ) : (
        <>
        <img
          src={logoWhite}
          alt="Aldem CMS"
          className="w-9 h-9 object-contain flex-shrink-0"
        />
        <div>
          <h1 className="text-base font-extrabold text-white leading-none tracking-tight"
            style={{ background: 'linear-gradient(90deg,#93c5fd,#a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Aldem CMS
          </h1>
          <p className="text-[10px] text-slate-500 mt-0.5 font-medium tracking-wide uppercase">Showroom Manager</p>
        </div>
        </>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx}>
            <button
              onClick={() => toggleGroup(group.title)}
              className="w-full px-4 pb-2 flex justify-between items-center text-[10px] font-bold text-slate-500 hover:text-slate-300 uppercase tracking-widest transition-colors"
            >
              <span>{group.title}</span>
              {openGroups[group.title] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {openGroups[group.title] !== false && (
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItem
                    key={item.id}
                    item={item}
                    accentClass={IS_WEBSITE_DEMO ? 'flexius-nav-active' : 'bg-white/[0.1]'}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      <div className="px-3 pb-4 space-y-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
        {currentUser && (
          <div className="px-4 py-2 mb-1 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
              <User size={14} className="text-blue-300" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{currentUser.name}</p>
              <p className="text-[10px] text-slate-500">{ROLE_LABELS[currentUser.role] || currentUser.role}</p>
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                title="Esci"
              >
                <LogOut size={14} />
              </button>
            )}
          </div>
        )}

        {!isCustomer && (
        <button
          onClick={() => onOpenCalculator?.()}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all duration-200"
        >
          <Calculator size={17} className={IS_WEBSITE_DEMO ? 'text-indigo-400' : 'text-emerald-400'} />
          <span className="text-sm font-semibold">Calcolatore</span>
        </button>
        )}

        {!isWorker && !isCustomer && (
          <>
        <button
          onClick={() => handleSelectTab('notifications')}
          className={`
            w-full flex items-center justify-between px-4 py-2.5 rounded-xl
            transition-all duration-200
            ${activeTab === 'notifications'
              ? 'bg-white/[0.1] text-white'
              : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
            }
          `}
        >
          <div className="flex items-center gap-3">
            <Bell size={17} className={notificationCount > 0 ? 'text-amber-400' : ''} />
            <span className="text-sm font-semibold">Notifiche</span>
          </div>
          {notificationCount > 0 && (
            <span className="animate-bounce-in bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.6)]">
              {notificationCount}
            </span>
          )}
        </button>

        {IS_WEBSITE_DEMO ? (
          <DemoPlanIndicator variant="nav" />
        ) : (
        <button
          onClick={() => handleSelectTab('settings')}
          className={`
            w-full flex items-center gap-3 px-4 py-2.5 rounded-xl
            transition-all duration-200
            ${activeTab === 'settings'
              ? 'bg-white/[0.1] text-white'
              : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
            }
          `}
        >
          <SettingsIcon size={17} className={activeTab === 'settings' ? 'animate-spin-slow text-blue-400' : ''} />
          <span className="text-sm font-semibold">Impostazioni</span>
        </button>
        )}
          </>
        )}

        {IS_WEBSITE_DEMO && <a href="/software" className="block px-4 pt-3 pb-1 text-xs text-slate-400 hover:text-white">← Torna al sito</a>}
        <p className="text-[10px] text-slate-700 text-center pt-2 font-medium">
          {IS_WEBSITE_DEMO ? `© ${new Date().getFullYear()} ${DEMO_COMPANY}` : <>© 2026 AldemCMS &middot; v2.2</>}
        </p>
      </div>
    </div>
  );
};
