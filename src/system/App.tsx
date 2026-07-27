
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_DEMO_USER, getActiveDemoUser, IS_WEBSITE_DEMO } from './demo/demoConfig';
import { triggerDemoLogout } from './demo/demoSession';
import { DEMO_IDLE_RESET_EVENT } from './demo/demoIdleSession';
import { DEMO_PLAN_CHANGED_EVENT } from './demo/demoPlanSession';
import { isDemoTabHidden } from './demo/demoNavFilter';
import { getDemoPricingPlans } from './demo/demoPlan';
import { Sidebar } from './components/Sidebar';
import { Login } from './components/Login';
import { AuthUser } from './components/auth';
import { getDefaultTabForRole, isCustomerRole, isWorkerRole, parseCatalogScanId, redirectLegacyCatalogTab, resolveTabForRole } from './components/permissions';
import { GlobalSearchModal, SearchNavigateAction, EmailComposePrefill } from './components/GlobalSearchModal';
import { CalculatorModal } from './components/CalculatorModal';
import { MobileBottomNav } from './components/mobile/MobileBottomNav';
import { MOBILE_TAB_BAR_CSS, MOBILE_BOTTOM_BAR_CSS, scrollAppToTop } from './components/mobile/mobileAppShell';
import { ToastContainer } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageLoader } from './components/PageLoader';
import { Client, Product, Order, Shipment, Pallet, WarehouseNotification } from './types';
import { api, serverUtils } from './services/api';
import { logger } from './services/logger';
import { isMobileViewport, MOBILE_MEDIA_QUERY } from './utils/mobileBreakpoint';
import { useMobileKeyboardInset } from './hooks/useMobileKeyboardInset';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { OrganizationProvider } from './contexts/OrganizationContext';
import { AutoRefreshManager } from './components/AutoRefreshManager';
import { perfLog } from './utils/perfDebug';
import { resolveShowroomCatalogId } from './pages/ShowroomProductScan';

const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const WorkerDashboard = lazy(() => import('./pages/WorkerDashboard').then((m) => ({ default: m.WorkerDashboard })));
const Inventory = lazy(() => import('./pages/Inventory').then((m) => ({ default: m.Inventory })));
const Clients = lazy(() => import('./pages/Clients').then((m) => ({ default: m.Clients })));
const Leads = lazy(() => import('./pages/Leads').then((m) => ({ default: m.Leads })));
const Orders = lazy(() => import('./pages/Orders').then((m) => ({ default: m.Orders })));
const NewOrder = lazy(() => import('./pages/NewOrder').then((m) => ({ default: m.NewOrder })));
const OrderDetails = lazy(() => import('./pages/OrderDetails').then((m) => ({ default: m.OrderDetails })));
const MobileOrders = lazy(() => import('./pages/mobile/MobileOrders').then((m) => ({ default: m.MobileOrders })));
const MobileNewOrder = lazy(() => import('./pages/mobile/MobileNewOrder').then((m) => ({ default: m.MobileNewOrder })));
const MobileOrderDetails = lazy(() => import('./pages/mobile/MobileOrderDetails').then((m) => ({ default: m.MobileOrderDetails })));
const MobileLogistics = lazy(() => import('./pages/mobile/MobileLogistics').then((m) => ({ default: m.MobileLogistics })));
const Warehouse = lazy(() => import('./pages/Warehouse').then((m) => ({ default: m.Warehouse })));
const Logistics = lazy(() => import('./pages/Logistics').then((m) => ({ default: m.Logistics })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const SupplierInvoices = lazy(() => import('./pages/SupplierInvoices').then((m) => ({ default: m.SupplierInvoices })));
const CatalogSupplierDirectory = lazy(() => import('./pages/catalog/CatalogSupplierDirectory').then((m) => ({ default: m.CatalogSupplierDirectory })));
const Inbox = lazy(() => import('./pages/Inbox').then((m) => ({ default: m.Inbox })));
const EmailTasks = lazy(() => import('./pages/EmailTasks').then((m) => ({ default: m.EmailTasks })));
const QRCreator = lazy(() => import('./pages/QRCreator').then((m) => ({ default: m.QRCreator })));
const PalletManager = lazy(() => import('./pages/PalletManager').then((m) => ({ default: m.PalletManager })));
const WarehouseMap = lazy(() => import('./pages/WarehouseMap').then((m) => ({ default: m.WarehouseMap })));
const SupplierPricing = lazy(() => import('./pages/SupplierPricing'));
const CatalogShowroom = lazy(() => import('./pages/catalog/CatalogShowroom').then((m) => ({ default: m.CatalogShowroom })));
const CatalogAdmin = lazy(() => import('./pages/catalog/CatalogAdmin').then((m) => ({ default: m.CatalogAdmin })));
const ShowroomProductScan = lazy(() => import('./pages/ShowroomProductScan').then((m) => ({ default: m.ShowroomProductScan })));

const ORDER_TABS = new Set(['orders', 'mobile-orders']);

const CORE_DATA_KEYS = ['products', 'clients', 'orders', 'shipments', 'pallets', 'quickOrders'] as const;

/** Merge incremental API patches into existing list state (by id). */
function mergeById<T extends { id: string }>(prev: T[], patch: T[]): T[] {
  if (!patch.length) return prev;
  const map = new Map(prev.map((row) => [row.id, row]));
  for (const row of patch) map.set(row.id, row);
  return Array.from(map.values());
}

async function loadCoreAppData(options?: { since?: string }) {
  const since = options?.since;
  const bootStart = performance.now();
  const results = await Promise.allSettled([
    api.getProducts(since),
    api.getClients(since),
    api.getOrders(since),
    api.getShipments(since),
    api.getPallets(since),
    api.getQuickOrders('NEW', since),
  ]);
  const bootMs = Math.round(performance.now() - bootStart);

  const failures: string[] = [];
  const data: Record<(typeof CORE_DATA_KEYS)[number], unknown> = {
    products: null,
    clients: null,
    orders: null,
    shipments: null,
    pallets: null,
    quickOrders: null,
  };

  results.forEach((result, index) => {
    const key = CORE_DATA_KEYS[index];
    if (result.status === 'fulfilled') {
      data[key] = result.value;
      return;
    }
    failures.push(key);
    logger.warn(`Failed to load ${key}`, { error: result.reason?.message });
  });

  // #region agent log
  perfLog('App.tsx:loadCoreAppData', 'Core data load complete', {
    bootMs,
    incremental: Boolean(since),
    failures,
    counts: {
      products: Array.isArray(data.products) ? (data.products as unknown[]).length : null,
      clients: Array.isArray(data.clients) ? (data.clients as unknown[]).length : null,
      orders: Array.isArray(data.orders) ? (data.orders as unknown[]).length : null,
      shipments: Array.isArray(data.shipments) ? (data.shipments as unknown[]).length : null,
      pallets: Array.isArray(data.pallets) ? (data.pallets as unknown[]).length : null,
    },
  }, 'B');
  // #endregion

  return { data, failures };
}

function App() {
  // ✅ ALL HOOKS FIRST - before any conditional returns!

  // Navigation & View State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [view, setView] = useState<'LIST' | 'NEW_ORDER' | 'ORDER_DETAILS'>('LIST');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Data State from API
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [pallets, setPallets] = useState<Pallet[]>([]);
  const [notifications, setNotifications] = useState<WarehouseNotification[]>([]);

  // Auth State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(
    IS_WEBSITE_DEMO ? getActiveDemoUser() : null,
  );
  const [isAuthChecking, setIsAuthChecking] = useState(!IS_WEBSITE_DEMO);

  // Boot State
  const [isBootLoading, setIsBootLoading] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  type PendingEmailNavigation = {
    emailId?: string;
    compose?: EmailComposePrefill;
  };
  const [pendingEmailNav, setPendingEmailNav] = useState<PendingEmailNavigation | null>(null);

  // Temp State for transferring warehouse data to New Order
  const [newOrderInitialItems, setNewOrderInitialItems] = useState<{ productId: string, quantityBoxes: number, quantitySqm: number }[] | undefined>(undefined);
  const [orderToEdit, setOrderToEdit] = useState<Order | undefined>(undefined);
  const [isMobileLayout, setIsMobileLayout] = useState(isMobileViewport);
  useMobileKeyboardInset(isMobileLayout);

  // NEW: Loading & Toast States 🎉
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: string; title: string; message?: string; type: 'success' | 'error' | 'info' | 'warning'; duration?: number }>>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
    const coreSyncSinceRef = useRef<string | null>(null);
  const incrementalRefreshCount = useRef(0);
  const FULL_REFRESH_EVERY = 15;

  // Toast helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, title: message, type, duration: 5000 }]);
    return id;
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const quickOrderToNotification = (q: any): WarehouseNotification => {
    const items = Array.isArray(q.items) && q.items.length > 0
      ? q.items.map((item: any) => ({
          productId: item.productId,
          quantityBoxes: Number(item.quantityBoxes || 0),
          quantitySqm: Number(item.quantitySqm || 0),
        }))
      : [{
          productId: q.productId,
          quantityBoxes: Number(q.quantityBoxes || q.boxesRequested || 0),
          quantitySqm: Number(q.sqmRequested || 0),
        }];

    return {
      id: q.id,
      timestamp: new Date(q.createdAt || Date.now()).toLocaleTimeString(),
      message: q.clientName
        ? `Ordine provvisorio: ${q.clientName}`
        : `Ordine provvisorio showroom`,
      items,
    };
  };

  // ✅ ALL EFFECTS AFTER HOOKS

  const applyCoreData = useCallback((
    data: Record<(typeof CORE_DATA_KEYS)[number], unknown>,
    mode: 'replace' | 'merge',
  ) => {
    if (mode === 'merge') {
      if (data.products) setProducts((prev) => mergeById(prev, data.products as Product[]));
      if (data.clients) setClients((prev) => mergeById(prev, data.clients as Client[]));
      if (data.orders) setOrders((prev) => mergeById(prev, data.orders as Order[]));
      if (data.shipments) setShipments((prev) => mergeById(prev, data.shipments as Shipment[]));
      if (data.pallets) setPallets((prev) => mergeById(prev, (data.pallets as Pallet[]) || []));
    } else {
      if (data.products) setProducts(data.products as Product[]);
      if (data.clients) setClients(data.clients as Client[]);
      if (data.orders) setOrders(data.orders as Order[]);
      if (data.shipments) setShipments(data.shipments as Shipment[]);
      if (data.pallets) setPallets((data.pallets as Pallet[]) || []);
      incrementalRefreshCount.current = 0;
    }

    const qs = data.quickOrders;
    if (qs && Array.isArray(qs)) {
      if (mode === 'merge') {
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const fresh = (qs as any[]).map(quickOrderToNotification);
          const newOnes = fresh.filter((n) => !existingIds.has(n.id));
          return newOnes.length > 0 ? [...prev, ...newOnes] : prev;
        });
      } else {
        setNotifications((qs as any[]).map(quickOrderToNotification));
      }
    }

    coreSyncSinceRef.current = new Date().toISOString();
  }, []);

  const refreshAllData = useCallback(async (silent = false) => {
    try {
      let since: string | undefined;
      if (silent && coreSyncSinceRef.current) {
        incrementalRefreshCount.current += 1;
        if (incrementalRefreshCount.current < FULL_REFRESH_EVERY) {
          since = coreSyncSinceRef.current;
        } else {
          incrementalRefreshCount.current = 0;
        }
      }

      const { data, failures } = await loadCoreAppData(since ? { since } : undefined);
      applyCoreData(data, since ? 'merge' : 'replace');
      setLastRefresh(new Date());
      if (failures.length === CORE_DATA_KEYS.length) {
        throw new Error('Impossibile caricare i dati dal server');
      }
      setBootError(null);
      if (failures.length > 0) {
        logger.warn('Partial data refresh', { failures });
        if (!silent) showToast(`Aggiornamento parziale (${failures.join(', ')})`, 'warning');
      } else if (!silent) {
        showToast('Dati aggiornati', 'success');
      }
      logger.info('✅ Data refresh completed');
    } catch (e: any) {
      logger.error('❌ Data refresh failed', { error: e?.message });
      if (!silent) showToast('Errore aggiornamento dati', 'error');
    }
  }, [applyCoreData]);

  useEffect(() => {
    if (!IS_WEBSITE_DEMO) return;
    const onIdleReset = () => {
      showToast('Sessione demo ripristinata dopo 15 minuti di inattività', 'info');
      void refreshAllData(true);
    };
    window.addEventListener(DEMO_IDLE_RESET_EVENT, onIdleReset);
    return () => window.removeEventListener(DEMO_IDLE_RESET_EVENT, onIdleReset);
  }, [refreshAllData]);

  useEffect(() => {
    if (!IS_WEBSITE_DEMO) return;
    const onPlanChange = (event: Event) => {
      const planId = (event as CustomEvent<{ planId: string }>).detail?.planId;
      const planName = getDemoPricingPlans().find((p) => p.id === planId)?.name ?? planId;
      showToast(`Piano demo: ${planName}`, 'info');
      setActiveTab((prev) => {
        const base = prev.split('?')[0];
        if (!isDemoTabHidden(base)) return prev;
        return resolveTabForRole(prev, currentUser.role, isMobileLayout);
      });
    };
    window.addEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
    return () => window.removeEventListener(DEMO_PLAN_CHANGED_EVENT, onPlanChange);
  }, [currentUser.role, isMobileLayout]);

  // Check existing auth session on startup
  useEffect(() => {
    if (IS_WEBSITE_DEMO) {
      localStorage.setItem('wmsToken', 'demo-token');
      setIsAuthChecking(false);
      return;
    }
    (async () => {
      const token = api.getAuthToken();
      if (!token) {
        setIsAuthChecking(false);
        return;
      }
      try {
        const user = await api.getCurrentUser();
        setCurrentUser({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          clientId: (user as { clientId?: string }).clientId,
        });
      } catch {
        api.logout();
      } finally {
        setIsAuthChecking(false);
      }
    })();
  }, []);

  // Load everything from database after login
  const bootStartedForUser = useRef<string | null>(null);
  const bootGenerationRef = useRef(0);
  useEffect(() => {
    if (!currentUser?.id) return;

    if (isCustomerRole(currentUser.role)) {
      setIsBootLoading(false);
      setBootError(null);
      bootStartedForUser.current = null;
      return;
    }

    const userId = currentUser.id;
    if (bootStartedForUser.current === userId) return;
    bootStartedForUser.current = userId;

    const generation = ++bootGenerationRef.current;
    let cancelled = false;

    void (async () => {
      let failures: string[] = [];
      let caughtError: string | null = null;
      try {
        if (!IS_WEBSITE_DEMO) {
          setIsBootLoading(true);
        }
        setBootError(null);
        if (!IS_WEBSITE_DEMO) {
          console.log('🔍 Discovering server...');
          await serverUtils.resetServerCache();
        }
        const result = await loadCoreAppData();
        failures = result.failures;
        const { data } = result;
        if (cancelled || generation !== bootGenerationRef.current) return;
        applyCoreData(data, 'replace');
        if (failures.length === CORE_DATA_KEYS.length) {
          setBootError('Impossibile caricare i dati dal server');
        } else {
          setBootError(null);
          if (failures.length > 0) {
            logger.warn('Partial boot load', { failures });
          }
        }
        setLastRefresh(new Date());
      } catch (e: any) {
        if (cancelled || generation !== bootGenerationRef.current) return;
        caughtError = e?.message || 'Errore nel caricamento dati';
        setBootError(caughtError);
      } finally {
        if (generation === bootGenerationRef.current) {
          setIsBootLoading(false);
          // #region agent log
          perfLog('App.tsx:boot', 'Boot complete', {
            bootError: caughtError,
            failuresCount: failures.length,
            failures,
          }, 'B');
          // #endregion
        }
      }
    })();

    return () => {
      cancelled = true;
      bootStartedForUser.current = null;
    };
  }, [currentUser?.id, applyCoreData]);

  // ✨ WebSocket Real-time Updates (disabled in website demo copy)
  useEffect(() => {
    if (IS_WEBSITE_DEMO) return;
  }, []);

  // Auto-refresh handled by AutoRefreshManager inside PreferencesProvider

  // 🔒 Reindirizza tab non consentiti per ruolo
  useEffect(() => {
    if (!currentUser) return;
    const resolved = resolveTabForRole(activeTab, currentUser.role, isMobileLayout);
    if (resolved !== activeTab) {
      setActiveTab(resolved);
      if (!ORDER_TABS.has(resolved.split('?')[0])) setView('LIST');
    }
  }, [currentUser, activeTab, isMobileLayout]);

  // Tab iniziale dopo login
  useEffect(() => {
    if (!currentUser) return;
    setActiveTab((prev) => resolveTabForRole(prev, currentUser.role, isMobileLayout));
  }, [currentUser?.id, isMobileLayout]);

  // 📱 Sync Ordini / Ordine Cellulare tab with viewport
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const syncOrderTab = () => {
      setIsMobileLayout(mq.matches);
      setActiveTab((prev) => {
        if (mq.matches && prev === 'orders') return 'mobile-orders';
        if (!mq.matches && prev === 'mobile-orders') return 'orders';
        if (currentUser && isWorkerRole(currentUser.role)) {
          if (prev === 'dashboard') return 'worker-dashboard';
        }
        return prev;
      });
    };
    syncOrderTab();
    mq.addEventListener('change', syncOrderTab);
    return () => mq.removeEventListener('change', syncOrderTab);
  }, [currentUser?.role]);

  // Tab bar globale — altezza CSS per dock/barre pagina (iPhone safe area)
  useEffect(() => {
    const tabBaseForNav = activeTab.split('?')[0];
    const showNav =
      isMobileLayout &&
      tabBaseForNav !== 'inbox' &&
      tabBaseForNav !== 'warehouse-map' &&
      !(activeTab === 'mobile-orders' && view !== 'LIST');
    document.documentElement.style.setProperty(
      '--mobile-tab-bar-height',
      showNav ? MOBILE_TAB_BAR_CSS : '0px',
    );
    document.documentElement.style.setProperty(
      '--mobile-bottom-bar-padding',
      MOBILE_BOTTOM_BAR_CSS,
    );
  }, [isMobileLayout, activeTab, view]);

  // Scroll in alto ad ogni cambio pagina / vista ordine
  useEffect(() => {
    scrollAppToTop('auto');
  }, [activeTab, view, selectedOrder?.id]);

  // #region agent log
  useEffect(() => {
    if (!currentUser || isBootLoading) return;
    const tabBase = activeTab.split('?')[0];
    const navStart = performance.now();
    perfLog('App.tsx:pageNav', 'Page navigation', { tab: tabBase, view, isMobileLayout }, 'C');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        perfLog('App.tsx:pageNav', 'Page paint ready', {
          tab: tabBase,
          paintMs: Math.round(performance.now() - navStart),
        }, 'C');
      });
    });
  }, [activeTab, view, currentUser?.id, isBootLoading, isMobileLayout]);
  // #endregion

  // ⌨️ Keyboard Shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ctrl+N or Cmd+N: New Order
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        logger.info('⌨️ Keyboard: Ctrl+N pressed');
        setActiveTab(isMobileViewport() ? 'mobile-orders' : 'orders');
        scrollAppToTop();
        setView('NEW_ORDER');
        showToast('Nuovo ordine', 'info');
      }
      
      // Ctrl+K or Cmd+K: Open Search (non disponibile per magazziniere)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (!currentUser || (!isWorkerRole(currentUser.role) && !isCustomerRole(currentUser.role))) {
          setShowSearch(true);
        }
      }
      
      // Ctrl+R: Refresh
      if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        refreshAllData();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [refreshAllData, currentUser?.role]);

  // 💾 Persist Navigation State
  useEffect(() => {
    localStorage.setItem('aldem-cms-activeTab', activeTab);
    localStorage.setItem('aldem-cms-view', view);
    if (selectedOrder) {
      localStorage.setItem('aldem-cms-selectedOrderId', selectedOrder.id);
    }
  }, [activeTab, view, selectedOrder]);

  // 📍 Restore Navigation State
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam) {
      setActiveTab(redirectLegacyCatalogTab(tabParam));
    }
    const scan = urlParams.get('scan');
    if (scan) {
      if (scan.startsWith('PAL-')) {
        setActiveTab('warehouse');
        return;
      }
      if (scan.startsWith('LOC:') || scan.startsWith('LOC-')) {
        setActiveTab(`warehouse-map?highlight=${encodeURIComponent(scan.startsWith('LOC:') ? scan : `LOC:${scan.replace(/^LOC-/, '')}`)}`);
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
      if (scan.startsWith('PROD-') || scan.startsWith('COLL-')) {
        setActiveTab('inventory');
        return;
      }
      if (scan.toUpperCase().startsWith('CAT-')) {
        const catalogId = parseCatalogScanId(scan);
        if (catalogId) {
          setActiveTab(`showroom-scan?product=${catalogId}`);
        }
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
    }
    const receiveDdt = urlParams.get('receiveDdt');
    if (receiveDdt) {
      setActiveTab('warehouse');
      return;
    }

    const savedTab = localStorage.getItem('aldem-cms-activeTab');
    const savedView = localStorage.getItem('aldem-cms-view');
    
    if (savedTab) {
      setActiveTab(redirectLegacyCatalogTab(savedTab));
    }
    if (savedView && savedView !== view) {
      setView(savedView as 'LIST' | 'NEW_ORDER' | 'ORDER_DETAILS');
    }
  }, []);

  useEffect(() => {
    if (!currentUser || isAuthChecking) return;
    const scan = new URLSearchParams(window.location.search).get('scan');
    if (!scan?.toUpperCase().startsWith('CAT-')) return;
    const catalogId = parseCatalogScanId(scan);
    if (!catalogId) return;
    if (isCustomerRole(currentUser.role)) {
      setActiveTab(`catalog-showroom?product=${catalogId}`);
    } else {
      setActiveTab(`showroom-scan?product=${catalogId}`);
    }
    window.history.replaceState({}, '', window.location.pathname);
  }, [currentUser, isAuthChecking]);

  const handleCreateOrder = async (orderDraft: Order) => {
    setIsLoading(true);
    const isUpdate = orderToEdit !== undefined;
    logger.info(isUpdate ? '📝 Updating order...' : '📝 Creating new order...');
    try {
      const payload = { ...orderDraft } as any;

      let result: { order: Order; products?: typeof products };
      if (isUpdate) {
        result = await api.updateOrder(orderDraft.id!, payload);
        setOrders((prev) => prev.map(o => o.id === result.order.id ? result.order : o));
      } else {
        delete payload.id;
        result = await api.createOrder(payload);
        setOrders((prev) => [result.order, ...prev]);
      }
      
      if (result.products && result.products.length > 0) {
        setProducts(result.products);
      } else {
        // Rinfreschiamo l'inventario per sicurezza sia su create che su update
        api.getProducts().then(setProducts).catch(console.error);
      }

      setSelectedOrder(result.order);
      setView('ORDER_DETAILS');
      setActiveTab((prev) => (prev === 'mobile-orders' ? 'mobile-orders' : 'orders'));
      scrollAppToTop();
      setNewOrderInitialItems(undefined);
      setOrderToEdit(undefined); // Clear orderToEdit flag
      
      logger.info(`✅ Order ${isUpdate ? 'updated' : 'created'} successfully`, { orderId: result.order.id });
      showToast(`✅ Ordine ${result.order.orderNumber} ${isUpdate ? 'aggiornato' : 'creato'} con successo!`, 'success');
    } catch (e: any) {
      const message = e?.message || 'Errore salvataggio ordine';
      logger.error(`❌ Failed to ${isUpdate ? 'update' : 'create'} order`, { error: message });
      showToast(`❌ ${message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateOrder = (updatedOrder: Order) => {
    setIsLoading(true);
    logger.info('📝 Updating order...', { orderId: updatedOrder.id });
    
    api
      .updateOrder(updatedOrder.id, updatedOrder)
      .then((res) => {
        const { order: savedOrder, products: updatedProducts } = res;

        if (updatedProducts) setProducts(updatedProducts);
        setOrders((prev) => prev.map((o) => (o.id === savedOrder.id ? savedOrder : o)));
        setSelectedOrder(savedOrder);
        logger.info('✅ Order updated successfully', { orderId: savedOrder.id });
        showToast('✅ Ordine aggiornato', 'success');
      })
      .catch((e) => {
        const message = e?.message || 'Errore salvataggio ordine';
        logger.error('❌ Failed to update order', { error: message, orderId: updatedOrder.id });
        showToast(`❌ ${message}`, 'error');
      })
      .finally(() => setIsLoading(false));
  };

  const handleAddNewProduct = (newProduct: Product) => {
    setProducts((prev) => [...prev, newProduct]);
    logger.info('✅ Product added locally', { productId: newProduct.id });
  };

  const handleWarehouseNotification = (notif: WarehouseNotification) => {
    setNotifications(prev => [notif, ...prev.filter(existing => existing.id !== notif.id)]);
    logger.info('🔔 Warehouse notification queued', { message: notif.message });
  };

  const handleNotificationClick = (notif: WarehouseNotification) => {
    // #region agent log
    fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'6b83b6'},body:JSON.stringify({sessionId:'6b83b6',location:'App.tsx:handleNotificationClick',message:'Notification clicked',data:{id:notif.id,itemCount:notif.items.length,items:notif.items},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
    // #endregion

    // Mark as seen in backend
    api.markQuickOrderSeen(notif.id).catch(err => {
      logger.error('❌ Failed to mark notification as seen', { error: err.message });
    });
    
    // Remove from UI immediately
    setNotifications(prev => prev.filter(n => n.id !== notif.id));
    setNewOrderInitialItems(notif.items);
    setActiveTab(isMobileViewport() ? 'mobile-orders' : 'orders');
    scrollAppToTop();
    setView('NEW_ORDER');
    logger.info('🔔 Notification clicked, navigating to new order', { items: notif.items.length });
  };

  const resolveOrderTab = (tab: string) => {
    if (tab !== 'orders') return tab;
    return isMobileViewport() ? 'mobile-orders' : 'orders';
  };

  const normalizeTab = (tab: string) => redirectLegacyCatalogTab(tab, currentUser?.role);

  const handleNavigate = (tab: string, newView: string = 'LIST') => {
    const normalized = resolveOrderTab(normalizeTab(tab));
    const resolved = currentUser
      ? resolveTabForRole(normalized, currentUser.role, isMobileLayout)
      : normalized;
    setActiveTab(resolved);
    scrollAppToTop();
    setView(newView as any);
  };

  const handleOpenOrder = (order: Order) => {
    setSelectedOrder(order);
    setView('ORDER_DETAILS');
    setActiveTab(isMobileLayout ? 'mobile-orders' : 'orders');
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === order.id);
      if (exists) return prev.map((o) => (o.id === order.id ? order : o));
      return [order, ...prev];
    });
    scrollAppToTop();
  };

  const handleOpenEmail = (emailId: string) => {
    setPendingEmailNav({ emailId });
    setActiveTab('inbox');
    scrollAppToTop();
  };

  const handleSendOrderEmail = (compose: EmailComposePrefill) => {
    setPendingEmailNav({ compose });
    setActiveTab('inbox');
    scrollAppToTop();
  };

  const handleSearchNavigate = (action: SearchNavigateAction) => {
    setActiveTab(resolveOrderTab(action.tab));
    if (action.view) setView(action.view);
    if (action.orderId) {
      const order = orders.find(o => o.id === action.orderId);
      if (order) setSelectedOrder(order);
    }
    if (action.emailId || action.compose) {
      setPendingEmailNav({
        emailId: action.emailId,
        compose: action.compose,
      });
    }
    scrollAppToTop();
  };

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user);
    const urlParams = new URLSearchParams(window.location.search);
    const scan = urlParams.get('scan');
    if (scan?.toUpperCase().startsWith('CAT-')) {
      const catalogId = parseCatalogScanId(scan);
      if (catalogId) {
        if (isCustomerRole(user.role)) {
          setActiveTab(`catalog-showroom?product=${catalogId}`);
        } else {
          setActiveTab(`showroom-scan?product=${catalogId}`);
        }
        window.history.replaceState({}, '', window.location.pathname);
        if (!IS_WEBSITE_DEMO) setIsBootLoading(!isCustomerRole(user.role));
        setBootError(null);
        return;
      }
    }
    setActiveTab(getDefaultTabForRole(user.role, isMobileViewport()));
    if (!IS_WEBSITE_DEMO) setIsBootLoading(!isCustomerRole(user.role));
    setBootError(null);
  };

  const handleLogout = () => {
    if (IS_WEBSITE_DEMO) {
      if (triggerDemoLogout()) return;
      setCurrentUser(DEFAULT_DEMO_USER);
      return;
    }
    api.logout();
    setCurrentUser(null);
    setProducts([]);
    setClients([]);
    setOrders([]);
    setShipments([]);
    setPallets([]);
    setNotifications([]);
  };

  const renderOrderFlow = (mobile = false) => {
    const List = mobile ? MobileOrders : Orders;
    const Create = mobile ? MobileNewOrder : NewOrder;
    const Details = mobile ? MobileOrderDetails : OrderDetails;

    if (view === 'NEW_ORDER') {
      return (
        <Create
          clients={clients}
          products={products}
          existingOrders={orders}
          setClients={setClients}
          onCreateOrder={handleCreateOrder}
          onAddProduct={handleAddNewProduct}
          onCancel={() => { setView('LIST'); setNewOrderInitialItems(undefined); setOrderToEdit(undefined); scrollAppToTop(); }}
          initialItems={newOrderInitialItems}
          orderToEdit={orderToEdit}
        />
      );
    }
    if (view === 'ORDER_DETAILS' && selectedOrder) {
      return (
        <Details
          order={selectedOrder}
          orders={orders}
          clients={clients}
          products={products}
          onBack={() => { setView('LIST'); scrollAppToTop(); }}
          onEditOrder={() => {
            setOrderToEdit(selectedOrder);
            setView('NEW_ORDER');
          }}
          onUpdateOrder={handleUpdateOrder}
          onUpdateClient={async (id, payload) => {
            const saved = await api.updateClient(id, payload);
            setClients(prev => prev.map(c => c.id === id ? saved : c));
            return saved;
          }}
          onSendEmail={handleSendOrderEmail}
          onConfirmOrder={async (orderId) => {
            setIsLoading(true);
            try {
              const { order: confirmed, products: updatedProducts } = await api.confirmOrder(orderId, false);
              if (updatedProducts) setProducts(updatedProducts);
              setOrders(prev => prev.map(o => o.id === confirmed.id ? confirmed : o));
              setSelectedOrder(confirmed);
              showToast('✅ Ordine confermato — stock scalato', 'success');
            } catch (e: any) {
              if (e.message?.includes('Stock insufficiente')) {
                setIsLoading(false);
                const forceNote = window.prompt("⚠️ STOCK INSUFFICIENTE! \n\nLe quantità richieste superano lo stock disponibile. Forzare la conferma manderà le giacenze in negativo.\n\nPer procedere, inserisci una nota (obbligatoria):");
                if (forceNote !== null && forceNote.trim() !== '') {
                  setIsLoading(true);
                  try {
                    const { order: confirmed, products: updatedProducts } = await api.confirmOrder(orderId, forceNote.trim());
                    if (updatedProducts) setProducts(updatedProducts);
                    setOrders(prev => prev.map(o => o.id === confirmed.id ? confirmed : o));
                    setSelectedOrder(confirmed);
                    showToast('⚠️ Ordine confermato forzatamente con nota', 'success');
                  } catch (err: any) {
                    showToast(`❌ ${err?.message || 'Errore conferma ordine'}`, 'error');
                  }
                } else if (forceNote !== null) {
                  showToast('❌ Nota obbligatoria per forzare la conferma', 'error');
                }
              } else {
                showToast(`❌ ${e?.message || 'Errore conferma ordine'}`, 'error');
              }
            } finally {
              setIsLoading(false);
            }
          }}
          onCancelOrder={async (orderId) => {
            setIsLoading(true);
            try {
              const res = await api.cancelOrder(orderId);
              const cancelled = res.order;
              if (res.products) setProducts(res.products);
              setOrders(prev => prev.map(o => o.id === cancelled.id ? cancelled : o));
              setSelectedOrder(cancelled);
              showToast('✅ Ordine annullato — stock stornato', 'success');
            } catch (e: any) {
              showToast(`❌ ${e?.message || 'Errore annullamento ordine'}`, 'error');
            } finally {
              setIsLoading(false);
            }
          }}
        />
      );
    }
    return (
      <List
        orders={orders}
        clients={clients}
        onSelectOrder={(o) => { setSelectedOrder(o); setView('ORDER_DETAILS'); scrollAppToTop(); }}
        onNewOrder={() => setView('NEW_ORDER')}
        onDeleteOrder={async (orderId) => {
          try {
            await api.deleteOrder(orderId);
            setOrders(prev => prev.filter(o => o.id !== orderId));
            const updatedProducts = await api.getProducts();
            setProducts(updatedProducts);
          } catch {
            alert('Errore eliminazione ordine');
          }
        }}
        onUpdateOrderNumber={async (orderId, newOrderNumber) => {
          try {
            const result = await api.updateOrder(orderId, { orderNumber: newOrderNumber });
            setOrders(prev => prev.map(o => (o.id === orderId ? result.order : o)));
          } catch {
            alert('Errore aggiornamento numero documento');
          }
        }}
      />
    );
  };

  const renderContent = () => {
    if (activeTab === 'notifications') {
      return (
        <div className="page-container space-y-4 page-enter max-w-4xl mx-auto">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Ordini provvisori showroom</h2>
            <p className="text-slate-400 text-sm mt-0.5">{notifications.length} notifiche</p>
          </div>
          {notifications.length === 0 ? (
            <p className="text-slate-500 py-8 text-center">Nessuna notifica presente.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map(n => (
                <div key={n.id} className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-200 animate-in slide-in-from-right">
                  <div className="text-xs text-slate-400 font-bold mb-1">{n.timestamp}</div>
                  <h3 className="font-bold text-base md:text-lg text-slate-800">{n.message}</h3>
                  <div className="text-sm text-slate-600 mt-2">
                    Articoli: {n.items.map(i => {
                      const p = products.find(prod => prod.id === i.productId);
                      const qtyLabel = i.quantitySqm > 0
                        ? `${i.quantitySqm} mq`
                        : i.quantityBoxes > 0
                          ? `${i.quantityBoxes} colli`
                          : '—';
                      return `${p?.code || '?'} (${qtyLabel})`;
                    }).join(', ')}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className="mt-4 w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-bold shadow-sm transition-colors min-h-[48px]"
                  >
                    Crea ordine provvisorio
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    const tabBase = activeTab.split('?')[0];

    switch (tabBase) {
      case 'worker-dashboard':
        return (
          <WorkerDashboard
            onNavigate={handleNavigate}
            onOpenOrder={handleOpenOrder}
            isMobileLayout={isMobileLayout}
          />
        );

      case 'dashboard':
        return (
          <Dashboard
            onNavigate={handleNavigate}
            onOpenOrder={handleOpenOrder}
            isMobileLayout={isMobileLayout}
          />
        );

      case 'inventory':
        return <Inventory 
          products={products} 
          setProducts={setProducts} 
          shipments={shipments} 
          setShipments={setShipments}
          onRefreshData={() => refreshAllData(true)}
          onNavigateTab={setActiveTab}
          stockOnly={isWorkerRole(currentUser?.role)}
        />;

      case 'clients':
        return <Clients clients={clients} setClients={setClients} />;

      case 'leads':
        return (
          <Suspense fallback={<PageLoader />}>
            <Leads onClientCreated={() => refreshAllData(true)} />
          </Suspense>
        );

      case 'suppliers':
        return (
          <Suspense fallback={<PageLoader />}>
            <CatalogSupplierDirectory />
          </Suspense>
        );

      case 'orders':
        return renderOrderFlow(false);

      case 'supplier-pricing':
      case 'order-pricing':
        return (
          <Suspense fallback={<PageLoader />}>
            <SupplierPricing />
          </Suspense>
        );

      case 'mobile-orders':
        return renderOrderFlow(true);

      case 'pallets':
        return <PalletManager 
          pallets={pallets} 
          setPallets={setPallets} 
          products={products}
          setProducts={setProducts}
        />;

      case 'warehouse': {
        const whQuery = activeTab.includes('?') ? activeTab.split('?')[1] : '';
        const whScan = new URLSearchParams(whQuery).get('scan');
        return (
          <Warehouse
            products={products}
            pallets={pallets}
            shipments={shipments}
            setPallets={setPallets}
            setProducts={setProducts}
            initialScan={whScan}
          />
        );
      }

      case 'warehouse-map': {
        const tabQuery = activeTab.includes('?') ? activeTab.split('?')[1] : '';
        const tabParams = new URLSearchParams(tabQuery);
        const urlHighlight = new URLSearchParams(window.location.search).get('highlight');
        const highlight = tabParams.get('highlight') || urlHighlight;
        return (
          <Suspense fallback={<PageLoader />}>
            <WarehouseMap userRole={currentUser?.role} highlightParam={highlight} onNavigate={handleNavigate} />
          </Suspense>
        );
      }

      case 'showroom-scan': {
        const catalogId = resolveShowroomCatalogId(activeTab);
        if (!catalogId) {
          return (
            <div className="page-container p-8 text-center text-slate-500">
              Nessun prodotto showroom nel link di scansione.
            </div>
          );
        }
        return (
          <Suspense fallback={<PageLoader />}>
            <ShowroomProductScan
              catalogProductId={catalogId}
              products={products}
              onNavigate={handleNavigate}
            />
          </Suspense>
        );
      }

      case 'catalog-showroom': {
        const tabQuery = activeTab.includes('?') ? activeTab.split('?')[1] : '';
        const showroomParams = new URLSearchParams(tabQuery);
        const productId = showroomParams.get('product')
          || parseCatalogScanId(new URLSearchParams(window.location.search).get('scan') || '');
        const collectionId = showroomParams.get('collection') || undefined;
        return (
          <Suspense fallback={<PageLoader />}>
            <CatalogShowroom
              onNavigate={handleNavigate}
              initialCollectionId={collectionId}
              initialProductId={productId || undefined}
              isCustomerUser={isCustomerRole(currentUser?.role)}
              customerName={currentUser?.name}
            />
          </Suspense>
        );
      }

      case 'catalog-admin': {
        const tabQuery = activeTab.includes('?') ? activeTab.split('?')[1] : '';
        const adminParams = new URLSearchParams(tabQuery);
        const productId = adminParams.get('product') || undefined;
        const section = adminParams.get('section') as import('./components/catalog/ProductCatalogEditor').EditorSection | null;
        const filter = adminParams.get('filter') as
          | 'noImage' | 'noSheet' | 'noInventory' | 'incomplete' | 'draft' | 'showroom' | 'toVerify' | null;
        return (
          <Suspense fallback={<PageLoader />}>
            <CatalogAdmin
              initialProductId={productId}
              initialSection={section || undefined}
              initialFilter={filter || undefined}
              onNavigate={handleNavigate}
            />
          </Suspense>
        );
      }

      case 'qr-creator':
        return <QRCreator products={products} pallets={pallets} shipments={shipments} />;

      case 'logistics':
        return isMobileLayout
          ? <MobileLogistics orders={orders} onUpdateOrder={handleUpdateOrder} />
          : <Logistics orders={orders} onUpdateOrder={handleUpdateOrder} />;

      case 'supplierinvoices':
        return <SupplierInvoices />;

      case 'inbox':
        return (
          <Inbox
            onNavigate={handleNavigate}
            initialEmailId={pendingEmailNav?.emailId}
            initialCompose={pendingEmailNav?.compose}
            onNavigationConsumed={() => setPendingEmailNav(null)}
            onToast={(message, type) => showToast(message, type)}
          />
        );

      case 'email-tasks':
        return <EmailTasks onNavigate={handleNavigate} onOpenEmail={handleOpenEmail} />;

      case 'settings':
        return currentUser ? (
          <Settings
            currentUser={currentUser}
            onUserUpdate={setCurrentUser}
            onSettingsChange={() => { setActiveTab('dashboard'); scrollAppToTop(); }}
            onToast={(message, type) => showToast(message, type)}
          />
        ) : null;

      default:
        return isWorkerRole(currentUser?.role) ? (
          <WorkerDashboard
            onNavigate={handleNavigate}
            onOpenOrder={handleOpenOrder}
            isMobileLayout={isMobileLayout}
          />
        ) : (
          <Dashboard
            onNavigate={handleNavigate}
            onOpenOrder={handleOpenOrder}
            isMobileLayout={isMobileLayout}
          />
        );
    }
  };

  // ✅ RENDER LOGIC - After all hooks/effects!

  if (isAuthChecking) {
    return (
      <div className="fixed inset-0 bg-slate-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <ErrorBoundary>
        <Login onLogin={handleLogin} />
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </ErrorBoundary>
    );
  }

  const tabBase = activeTab.split('?')[0];
  const immersiveTab = tabBase === 'inbox' || tabBase === 'warehouse-map';
  const fullHeightTab = tabBase === 'supplier-pricing' || tabBase === 'order-pricing';
  const mobileOrdersTab = isMobileLayout && activeTab === 'mobile-orders';
  const mobileFullHeightTab =
    isMobileLayout && (activeTab === 'mobile-orders' || activeTab === 'logistics' || tabBase === 'warehouse-map');
  const constrainedHeightLayout =
    mobileFullHeightTab || (!isMobileLayout && (immersiveTab || fullHeightTab));
  const immersiveMobileFlow = mobileOrdersTab && view !== 'LIST';
  const showMobileNav =
    isMobileLayout &&
    !immersiveTab &&
    !immersiveMobileFlow;
  const needsMainSafeTop =
    isMobileLayout && !immersiveTab && activeTab !== 'mobile-orders';

  return (
    <ErrorBoundary>
      <OrganizationProvider userId={currentUser.id} userRole={currentUser.role}>
      <PreferencesProvider userId={currentUser.id}>
        <AutoRefreshManager view={view} activeTab={activeTab} refreshAllData={refreshAllData} />
      <div className="flex h-[100dvh] min-h-0 font-sans selection:bg-blue-100 selection:text-blue-900" style={{ background: 'var(--surface-bg)' }}>
        {!immersiveTab && (
          <Sidebar
            activeTab={activeTab}
            setActiveTab={(tab) => {
              setActiveTab(tab);
              scrollAppToTop();
              if (!ORDER_TABS.has(tab)) setView('LIST');
            }}
            notificationCount={notifications.length}
            onOpenCalculator={() => setShowCalculator(true)}
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        )}
        <main
          id="main-scroll-area"
          className={`flex-1 min-h-0 min-w-0 ${
            mobileFullHeightTab || (!isMobileLayout && (immersiveTab || fullHeightTab))
              ? 'overflow-hidden overflow-x-hidden flex flex-col max-w-full'
              : 'overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y max-w-[100vw]'
          } ${showMobileNav ? 'pb-[var(--mobile-tab-bar-height,0px)]' : ''} ${
            needsMainSafeTop ? 'pt-[env(safe-area-inset-top,0px)]' : ''
          } md:pt-0 md:pb-0`}
          style={{ background: 'var(--surface-bg)', WebkitOverflowScrolling: 'touch' }}
        >
          <div
            className={
              constrainedHeightLayout
                ? 'flex flex-col flex-1 min-h-0 min-w-0 w-full max-w-full overflow-hidden'
                : undefined
            }
          >
          {(isBootLoading || bootError) && !immersiveTab && (
            <div className="shrink-0 px-3 pt-3 md:px-6 md:pt-4 space-y-2">
              {isBootLoading && (
                <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800">
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-300 border-t-blue-600" />
                  Sincronizzazione dati in corso…
                </div>
              )}
              {bootError && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  <span>{bootError}</span>
                  <button type="button" onClick={() => refreshAllData()} className="btn-secondary shrink-0 text-xs py-1.5">
                    Riprova
                  </button>
                </div>
              )}
            </div>
          )}
          <Suspense
            fallback={
              <div className="flex flex-1 min-h-0 items-center justify-center">
                <PageLoader />
              </div>
            }
          >
            <div
              className={
                constrainedHeightLayout
                  ? 'flex flex-col flex-1 min-h-0 min-w-0 max-w-full w-full overflow-hidden'
                  : undefined
              }
            >
              {renderContent()}
            </div>
          </Suspense>
          </div>
        </main>
        {showMobileNav && (
          <MobileBottomNav
            activeTab={activeTab}
            onNavigate={(tab) => {
              setActiveTab(tab);
              if (!ORDER_TABS.has(tab)) setView('LIST');
              scrollAppToTop();
            }}
            notificationCount={notifications.length}
            onOpenCalculator={() => setShowCalculator(true)}
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        )}
      </div>
      <ToastContainer toasts={toasts} onClose={removeToast} />
      {showCalculator && <CalculatorModal onClose={() => setShowCalculator(false)} />}
      {!isWorkerRole(currentUser?.role) && !isCustomerRole(currentUser?.role) && (
      <GlobalSearchModal
        isOpen={showSearch}
        onClose={() => setShowSearch(false)}
        orders={orders}
        clients={clients}
        products={products}
        pallets={pallets}
        onNavigate={handleSearchNavigate}
      />
      )}
      </PreferencesProvider>
      </OrganizationProvider>
    </ErrorBoundary>
  );
}

export default App;
