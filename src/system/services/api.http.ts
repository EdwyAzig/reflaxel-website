// Simple API client for the TileShowroom CMS.
// Frontend talks to the Express + Prisma backend.

import type { Client, MaterialCategory, Order, Product, Shipment, Pallet } from '../types';
import { normalizeBackendUrl, shouldUseSameOriginApi } from '../utils/backendUrl';

function resolveApiBase(): string {
  // Same-origin: integrated local dev (:4000) or Netlify /api proxy
  if (shouldUseSameOriginApi()) return '';
  return normalizeBackendUrl(import.meta.env.VITE_API_URL);
}

/** Absolute URL for an API path (respects VITE_API_URL on Netlify / split deploy). */
export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${resolveApiBase()}${normalized}`;
}

/** Append ?since= for incremental list sync (reduces DB egress). */
function withSince(path: string, since?: string): string {
  if (!since) return path;
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}since=${encodeURIComponent(since)}`;
}

let API_BASE: string = resolveApiBase();
let authToken: string | null = typeof localStorage !== 'undefined'
  ? localStorage.getItem('wmsToken') || localStorage.getItem('aldem_jwt')
  : null;
let serverInfoCache: any = { url: '', discoveredAt: new Date().toISOString() };
const SERVER_INFO_CACHE_KEY = 'aldem-cms-server-info';

async function discoverServerInfo() {
  const fromEnv = resolveApiBase();
  if (fromEnv) {
    API_BASE = fromEnv;
  }
  return { url: API_BASE };
}

function getAuthHeaders(includeJsonContentType = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

const RETRYABLE_STATUSES = new Set([400, 502, 503, 504]);
const MAX_GET_RETRIES = 3;

function isRetryableProxyError(status: number, textBody: string): boolean {
  if (!RETRYABLE_STATUSES.has(status)) return false;
  const body = textBody.toLowerCase();
  return status >= 502 || body.includes('upstream error') || body.includes('bad gateway');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request<T>(path: string, options: RequestInit = {}, attempt = 0): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isBodyless = method === 'GET' || method === 'HEAD';
  const finalHeaders: Record<string, string> = {
    ...getAuthHeaders(!isBodyless && !(options.body instanceof FormData)),
  };

  if (options.headers) {
    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        finalHeaders[key] = value;
      });
    } else if (Array.isArray(options.headers)) {
      options.headers.forEach(([key, value]) => {
        finalHeaders[key] = value;
      });
    } else {
      Object.assign(finalHeaders, options.headers);
    }
  }

  if (options.body instanceof FormData) {
    delete finalHeaders['Content-Type'];
    delete finalHeaders['content-type'];
  }

  const { headers: _optionsHeaders, ...restOptions } = options;

  const res = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers: finalHeaders,
  });

  if (!res.ok) {
    let details: any = null;
    let textBody = '';
    try {
      textBody = await res.text();
      // Only try to parse JSON if it looks like JSON
      if (textBody && textBody.trim().startsWith('{')) {
        details = JSON.parse(textBody);
      }
    } catch {
      // ignore
    }

    if (isBodyless && attempt < MAX_GET_RETRIES && isRetryableProxyError(res.status, textBody)) {
      await sleep(250 * (attempt + 1));
      return request<T>(path, options, attempt + 1);
    }

    const isHtml = textBody.trim().startsWith('<!DOCTYPE') || textBody.trim().startsWith('<html');
    const msg = isHtml
      ? 'Backend non raggiungibile. Su Netlify imposta VITE_API_URL con l\'URL pubblico del server API e rifai il deploy.'
      : details?.error || `API error ${res.status}: ${textBody.slice(0, 100)}`;
    throw new Error(msg);
  }

  // Handle successful responses that are not JSON
  const text = await res.text();
  try {
    if (!text || text.trim() === '') return {} as T;
    return JSON.parse(text) as T;
  } catch (e) {
    console.error(`API Error on ${path}: Expected JSON but received:`, text.slice(0, 150));
    throw new Error(`Invalid JSON response from ${path} (Status 200). Starts with: ${text.slice(0, 20)}`);
  }
}

// --- Products ---
let emailCache: Record<string, { lastSync: string; data: any[] }> = {};

export function clearEmailCache() {
  emailCache = {};
}

function assertSyncOk(result: any) {
  if (result?.error && !result?.skipped) throw new Error(result.error);
  return result;
}

export const api = {
  health: () => request<{ ok: boolean; time: string }>('/api/health'),

  // --- Auth ---
  login: (email: string, password: string) =>
    request<{ token: string; user: { id: string; name: string; email?: string; role: string } }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }).then(res => {
      authToken = res.token;
      localStorage.setItem('wmsToken', res.token);
      return res;
    }),

  getCurrentUser: () =>
    request<{ id: string; name: string; email?: string; role: string; isActive: boolean }>('/api/me'),

  getPreferences: () =>
    request<import('../types/userPreferences').UserPreferences>('/api/me/preferences'),

  updatePreferences: (payload: import('../types/userPreferences').UserPreferencesUpdate) =>
    request<import('../types/userPreferences').UserPreferences>('/api/me/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getEffectiveSettings: () =>
    request<import('../types/organizationSettings').EffectiveSettings>('/api/me/effective-settings'),

  getOrganization: () =>
    request<import('../types/organizationSettings').OrganizationProfile>('/api/settings/organization'),

  updateOrganization: (payload: {
    profile?: import('../types/organizationSettings').OrganizationProfileUpdate;
    settings?: import('../types/organizationSettings').OrganizationSettingsUpdate;
  }) =>
    request<
      import('../types/organizationSettings').OrganizationProfile & {
        autoDdt?: {
          processed: number;
          created: number;
          linked: number;
          skipped: number;
          errors: Array<{ attachmentId?: string; filename?: string; error?: string } | string>;
        };
      }
    >('/api/settings/organization', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  uploadOrganizationLogo: (file: File) => {
    const form = new FormData();
    form.append('logo', file);
    return request<import('../types/organizationSettings').OrganizationProfile>(
      '/api/settings/organization/logo',
      { method: 'POST', body: form }
    );
  },

  getIntegrations: () =>
    request<import('../types/organizationSettings').OrganizationIntegrations>(
      '/api/settings/integrations'
    ),

  updateIntegrations: (payload: import('../types/organizationSettings').IntegrationsUpdate) =>
    request<import('../types/organizationSettings').OrganizationIntegrations>(
      '/api/settings/integrations',
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),

  testIntegrations: () =>
    request<{ smtp: boolean; imap: boolean; errors: Record<string, string> }>(
      '/api/settings/integrations/test-email',
      { method: 'POST' }
    ),

  getFeatures: () =>
    request<import('../types/organizationSettings').OrganizationFeatures>('/api/settings/features'),

  updateFeatures: (payload: Partial<import('../types/organizationSettings').OrganizationFeatures>) =>
    request<import('../types/organizationSettings').OrganizationFeatures>('/api/settings/features', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateProfile: (payload: { name: string }) =>
    request<{ id: string; name: string; email?: string; role: string; isActive: boolean }>(
      '/api/me',
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/me/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listUsers: () =>
    request<import('../types/userPreferences').AdminUser[]>('/api/users'),

  createUser: (payload: { name: string; email: string; role: string; password: string }) =>
    request<import('../types/userPreferences').AdminUser>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (
    id: string,
    payload: Partial<{ name: string; role: string; isActive: boolean }>
  ) =>
    request<import('../types/userPreferences').AdminUser>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  resetUserPassword: (id: string) =>
    request<{ ok: boolean; tempPassword: string }>(`/api/users/${id}/reset-password`, {
      method: 'POST',
    }),

  setAuthToken: (token: string) => {
    authToken = token;
    localStorage.setItem('wmsToken', token);
  },

  logout: () => {
    authToken = null;
    localStorage.removeItem('wmsToken');
    localStorage.removeItem('aldem_jwt');
  },

  getAuthToken: () => authToken || localStorage.getItem('wmsToken'),

  // --- Warehouse Locations ---
  getLocations: () => request<import('../types').WarehouseLocation[]>('/api/locations'),
  createLocation: (payload: { code: string; aisle?: string; rack?: string; slot?: string; label?: string }) =>
    request<import('../types').WarehouseLocation>('/api/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLocation: (id: string, payload: Partial<import('../types').WarehouseLocation>) =>
    request<import('../types').WarehouseLocation>(`/api/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLocation: (id: string) =>
    request<{ ok: boolean }>(`/api/locations/${id}`, { method: 'DELETE' }),

  // --- Warehouse Map ---
  getWarehouseMap: () =>
    request<import('../types/warehouseMap').WarehouseMapPayload>('/api/warehouse/map'),

  getWarehouseFloors: () =>
    request<import('../types/warehouseMap').WarehouseFloor[]>('/api/warehouse/floors'),

  createWarehouseFloor: (payload: { name: string; sortOrder?: number; widthUnits?: number; heightUnits?: number; gridSize?: number; isDraft?: boolean }) =>
    request<import('../types/warehouseMap').WarehouseFloor>('/api/warehouse/floors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWarehouseFloor: (id: string, payload: Partial<import('../types/warehouseMap').WarehouseFloor>) =>
    request<import('../types/warehouseMap').WarehouseFloor>(`/api/warehouse/floors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteWarehouseFloor: (id: string) =>
    request<{ ok: boolean }>(`/api/warehouse/floors/${id}`, { method: 'DELETE' }),

  uploadWarehouseFloorBackground: async (floorId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const token = authToken || localStorage.getItem('wmsToken');
    const res = await fetch(apiUrl(`/api/warehouse/floors/${floorId}/background`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json() as Promise<import('../types/warehouseMap').WarehouseFloor>;
  },

  getWarehouseZones: (floorId?: string) =>
    request<import('../types/warehouseMap').WarehouseZone[]>(
      floorId ? `/api/warehouse/zones?floorId=${encodeURIComponent(floorId)}` : '/api/warehouse/zones',
    ),

  createWarehouseZone: (payload: Omit<import('../types/warehouseMap').WarehouseZone, 'id'>) =>
    request<import('../types/warehouseMap').WarehouseZone>('/api/warehouse/zones', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWarehouseZone: (id: string, payload: Partial<import('../types/warehouseMap').WarehouseZone>) =>
    request<import('../types/warehouseMap').WarehouseZone>(`/api/warehouse/zones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteWarehouseZone: (id: string) =>
    request<{ ok: boolean }>(`/api/warehouse/zones/${id}`, { method: 'DELETE' }),

  patchLocationGeometry: (
    id: string,
    payload: Partial<Pick<import('../types').WarehouseLocation, 'floorId' | 'zoneId' | 'x' | 'y' | 'width' | 'height' | 'rotation' | 'mapLabel'>>,
  ) =>
    request<import('../types').WarehouseLocation>(`/api/locations/${id}/geometry`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  bulkLocationGeometry: (updates: Array<{ id: string; floorId?: string | null; zoneId?: string | null; x?: number; y?: number; width?: number; height?: number; rotation?: number | null }>) =>
    request<{ ok: boolean; count: number }>('/api/warehouse/locations/bulk-geometry', {
      method: 'PATCH',
      body: JSON.stringify({ updates }),
    }),

  searchWarehouseMap: (q: string) =>
    request<{ results: import('../types/warehouseMap').MapSearchResult[] }>(
      `/api/warehouse/map/search?q=${encodeURIComponent(q)}`,
    ),

  generateWarehouseRack: (payload: import('../types/warehouseMap').RackGeneratePayload) =>
    request<{ ok: boolean; count: number; locations?: import('../types/warehouseMap').MapLocation[] }>(
      '/api/warehouse/racks/generate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  publishWarehouseFloor: (floorId: string) =>
    request<import('../types/warehouseMap').WarehouseFloor>(`/api/warehouse/floors/${floorId}/publish`, {
      method: 'POST',
    }),

  getLocationOccupancy: (code: string) =>
    request<{ code: string; location: import('../types').WarehouseLocation | null; occupancy: import('../types/warehouseMap').SlotOccupancy }>(
      `/api/locations/${encodeURIComponent(code)}/occupancy`,
    ),

  // --- Pallets (WMS) ---
  getPallets: (since?: string) => request<Pallet[]>(withSince('/api/pallets', since)),

  getPalletByQrCode: (qrCode: string) =>
    request(`/api/pallets/by-qr/${encodeURIComponent(qrCode)}`),

  createPallet: (qrCode: string) =>
    request<any>('/api/pallets', {
      method: 'POST',
      body: JSON.stringify({ qrCode }),
    }),

  updatePallet: (palletId: string, payload: { productId?: string; boxesQty?: number; sqmQty?: number; pieceQty?: number; batchCode?: string; note?: string; location?: string }) =>
    request<any>(`/api/pallets/${palletId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deletePallet: (palletId: string) =>
    request(`/api/pallets/${palletId}`, {
      method: 'DELETE',
    }),

  createPalletLoad: (palletId: string, payload: any) =>
    request<any>(`/api/pallets/${palletId}/new-load`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  closePalletLoad: (palletId: string, reason: 'SOLD' | 'EMPTY') =>
    request(`/api/pallets/${palletId}/close-load`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  updatePalletLoadQty: (loadId: string, boxesQty?: number, sqmQty?: number, pieceQty?: number) =>
    request(`/api/pallet-loads/${loadId}/qty`, {
      method: 'PUT',
      body: JSON.stringify({ boxesQty, sqmQty, pieceQty }),
    }),

  getNextPalletCode: () => request<{ code: string }>('/api/pallets/next-code'),

  receivePallet: (payload: {
    mode: 'WITH_DDT' | 'FREE';
    shipmentId?: string;
    shipmentLineIndex?: number;
    productId: string;
    boxesQty: number;
    sqmQty?: number;
    pieceQty?: number;
    location?: string;
    palletCode?: string;
    note?: string;
  }) =>
    request<Pallet>('/api/pallets/receive', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  movePallet: (palletId: string, location: string) =>
    request<Pallet>(`/api/pallets/${palletId}/move`, {
      method: 'POST',
      body: JSON.stringify({ location }),
    }),

  pickFromPallet: (palletId: string, payload: {
    boxesQty?: number;
    sqmQty?: number;
    pieceQty?: number;
    orderId?: string;
    note?: string;
  }) =>
    request<Pallet>(`/api/pallets/${palletId}/pick`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adjustPallet: (palletId: string, payload: {
    boxesQty: number;
    sqmQty?: number;
    pieceQty?: number;
    note?: string;
  }) =>
    request<Pallet>(`/api/pallets/${palletId}/adjust`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reportPalletIssue: (palletId: string, payload: {
    issueType: string;
    notes?: string;
    photoUrl?: string;
  }) =>
    request(`/api/pallets/${palletId}/issues`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPalletIssues: (palletId: string) =>
    request<import('../types').PalletIssue[]>(`/api/pallets/${palletId}/issues`),

  getShipmentAllocation: (shipmentId: string) =>
    request<{ shipment: Shipment; lines: import('../types').ShipmentAllocationLine[]; totals: Record<string, number> }>(
      `/api/shipments/${shipmentId}/pallet-allocation`
    ),

  getPalletLabelData: (params: {
    ids?: string[];
    codes?: string[];
    showSupplier?: boolean;
    showDdt?: boolean;
    showPrice?: boolean;
    showToneCaliber?: boolean;
    showNotes?: boolean;
    layout?: 'compact' | 'large';
  }) => {
    const q = new URLSearchParams();
    if (params.ids?.length) q.set('ids', params.ids.join(','));
    if (params.codes?.length) q.set('codes', params.codes.join(','));
    if (params.showSupplier === false) q.set('showSupplier', 'false');
    if (params.showDdt === false) q.set('showDdt', 'false');
    if (params.showPrice) q.set('showPrice', 'true');
    if (params.showToneCaliber === false) q.set('showToneCaliber', 'false');
    if (params.showNotes) q.set('showNotes', 'true');
    if (params.layout) q.set('layout', params.layout);
    return request<import('../types').PalletLabelData[]>(`/api/pallets/label-data?${q.toString()}`);
  },

  listLabelPdfs: () =>
    request<Array<{ filename: string; url: string; size: number; createdAt: string }>>('/api/labels/pdf'),

  saveLabelPdf: (payload: {
    data: string;
    filename?: string;
    labelType?: string;
    itemCount?: number;
    format?: string;
  }) =>
    request<{ filename: string; url: string; size: number; createdAt: string }>('/api/labels/pdf', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createQuickProduct: (payload: {
    name: string;
    supplier?: string;
    format?: string;
    unitType?: import('../types').UnitType;
    quantity: number;
    location?: string;
    imageUrl?: string;
    m2PerBox?: number;
  }) =>
    request<Product>('/api/products/quick', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // --- Quick Orders (WMS) ---
  createQuickOrder: (payload: {
    clientName?: string;
    productId: string;
    batchCode?: string;
    sqmRequested: number;
    note?: string;
  }) =>
    request('/api/quick-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createProvisionalOrder: (payload: {
    clientName: string;
    note?: string;
    items: Array<{
      productId: string;
      quantitySqm?: number;
      quantityBoxes?: number;
    }>;
  }) =>
    request('/api/provisional-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getQuickOrders: (status?: string, since?: string) => {
    const base = `/api/quick-orders${status ? `?status=${status}` : ''}`;
    return request(withSince(base, since));
  },

  markQuickOrderSeen: (id: string) =>
    request(`/api/quick-orders/${id}/mark-seen`, {
      method: 'PUT',
      body: JSON.stringify({}),
    }),

  convertQuickOrder: (id: string) =>
    request(`/api/quick-orders/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  // --- Deliveries (WMS) ---
  getDeliveries: (from?: string, to?: string, status?: string) => {
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    if (status) params.append('status', status);
    return request(`/api/deliveries${params.toString() ? `?${params.toString()}` : ''}`);
  },

  createDelivery: (orderId: string, payload: any) =>
    request(`/api/orders/${orderId}/delivery`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateDelivery: (id: string, payload: any) =>
    request(`/api/deliveries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  markDeliveryDelivered: (id: string) =>
    request(`/api/deliveries/${id}/mark-delivered`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  getProducts: (since?: string) => request<Product[]>(withSince('/api/products', since)),
  createProduct: (payload: Partial<Product>) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  getProductSets: () => request<Product[]>('/api/product-sets'),
  getProductSet: (id: string) => request<Product & { availableQty?: number }>(`/api/product-sets/${id}`),
  createProductSet: (payload: import('../types').ProductSetInput) =>
    request<Product>('/api/product-sets', { method: 'POST', body: JSON.stringify(payload) }),
  updateProductSet: (id: string, payload: Partial<import('../types').ProductSetInput>) =>
    request<Product>(`/api/product-sets/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProductSet: (id: string) =>
    request<{ ok: boolean; products?: Product[] }>(`/api/product-sets/${id}`, { method: 'DELETE' }),
  updateProduct: (id: string, payload: Partial<Product>) =>
    request<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id: string, options?: { force?: boolean }) =>
    request<{ ok: boolean; products?: Product[] }>(
      `/api/products/${id}${options?.force ? '?force=true' : ''}`,
      { method: 'DELETE' },
    ),
  zeroProductStock: (id: string, note?: string) =>
    request<{ product: Product }>(`/api/products/${id}/zero-stock`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  // --- Inventory Adjustments ---
  inventoryApi: {
    adjustment: (payload: {
      productId: string;
      actualBoxes: number;
      actualSqm?: number;
      note?: string;
      minStock?: number;
      location?: string;
    }) =>
      request<Product>('/api/inventory/adjustment', { method: 'POST', body: JSON.stringify(payload) }),

    setMinStock: (productId: string, minStock: number | null, location?: string) =>
      request<Product>(`/api/products/${productId}/min-stock`, {
        method: 'PATCH',
        body: JSON.stringify({ minStock, location }),
      }),
  },

  // --- Clients ---
  getClients: (since?: string) => request<Client[]>(withSince('/api/clients', since)),
  createClient: (payload: Partial<Client>) =>
    request<Client>('/api/clients', { method: 'POST', body: JSON.stringify(payload) }),
  updateClient: (id: string, payload: Partial<Client>) =>
    request<Client>(`/api/clients/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteClient: (id: string) => request<{ ok: boolean }>(`/api/clients/${id}`, { method: 'DELETE' }),
  getClientPriceHistory: (clientId: string) =>
    request<import('../utils/clientPriceHistory').ClientPriceHistoryIndex>(
      `/api/clients/${clientId}/price-history`,
    ),

  // --- Leads (Contatti) ---
  getLeads: (status?: string) =>
    request<import('../types').Lead[]>(`/api/leads${status ? `?status=${encodeURIComponent(status)}` : ''}`),

  getLead: (id: string) =>
    request<import('../types').Lead>(`/api/leads/${id}`),

  updateLead: (id: string, payload: { status?: import('../types').LeadStatus; note?: string }) =>
    request<import('../types').Lead>(`/api/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  convertLead: (id: string) =>
    request<{ ok: boolean; client: Client; lead: import('../types').Lead }>(
      `/api/leads/${id}/convert`,
      { method: 'POST', body: JSON.stringify({}) },
    ),

  // --- Material Categories ---
  getMaterialCategories: () => request<MaterialCategory[]>('/api/material-categories'),
  createMaterialCategory: (payload: { label: string; shortLabel?: string; usesSqm?: boolean }) =>
    request<MaterialCategory>('/api/material-categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateMaterialCategory: (id: string, payload: Partial<Pick<MaterialCategory, 'label' | 'shortLabel' | 'sortOrder' | 'usesSqm'>>) =>
    request<MaterialCategory>(`/api/material-categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMaterialCategory: (id: string) =>
    request<{ ok: boolean }>(`/api/material-categories/${id}`, { method: 'DELETE' }),

  // --- Shipments (Inbound / DDT) ---
  getShipments: (since?: string) => request<Shipment[]>(withSince('/api/shipments', since)),
  createShipment: (payload: {
    date: string;
    documentNumber: string;
    supplier: string;
    purchaseRequestId?: string;
    items: Array<{
      productCode: string;
      description: string;
      format?: string;
      category?: Product['category'];
      quantityBoxes: number;
      quantitySqm: number;
      m2PerBox?: number;
    }>;
  }) =>
    request<{ shipment: Shipment; products: Product[] }>('/api/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteShipment: (id: string) =>
    request<{ ok: boolean; products?: Product[] }>(`/api/shipments/${id}`, { method: 'DELETE' }),
  getStockMovements: (productId: string, limit = 50) =>
    request<import('../types').StockMovement[]>(`/api/products/${productId}/stock-movements?limit=${limit}`),
  cancelShipment: (id: string) =>
    request<{ shipment: Shipment; products: Product[] }>(`/api/shipments/${id}/cancel`, { method: 'POST' }),
  updateShipment: (id: string, payload: Partial<Shipment>) =>
    request<{ shipment: Shipment; products: Product[] }>(`/api/shipments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // --- Orders (Outbound) ---
  getOrders: (since?: string) => request<Order[]>(withSince('/api/orders', since)),
  getSupplierPricingConfig: () =>
    request<import('../types/supplierPricing').SupplierPricingConfigResponse>('/api/supplier-pricing/config'),
  updateSupplierPricingSuppliers: (supplierIds: string[]) =>
    request<import('../types/supplierPricing').SupplierPricingConfigResponse>('/api/supplier-pricing/suppliers', {
      method: 'PUT',
      body: JSON.stringify({ supplierIds }),
    }),
  getSupplierPricingSummary: (params?: Record<string, string>) => {
    const q =
      params && Object.keys(params).length > 0
        ? `?${new URLSearchParams(params).toString()}`
        : '';
    return request<import('../types/supplierPricing').SupplierPricingSummaryResponse>(
      `/api/supplier-pricing/summary${q}`,
    );
  },
  getSupplierPurchasePricingBreakdown: (purchaseRequestId: string) =>
    request<
      import('../types/supplierPricing').SupplierPricingBreakdown & {
        commercial: { defaultMarkup: number; defaultVat: number };
      }
    >(`/api/supplier-pricing/purchase-requests/${purchaseRequestId}/breakdown`),
  getSupplierInvoicePricingBreakdown: (invoiceId: string) =>
    request<
      import('../types/supplierPricing').SupplierPricingBreakdown & {
        commercial: { defaultMarkup: number; defaultVat: number };
      }
    >(`/api/supplier-pricing/invoices/${invoiceId}/breakdown`),
  getSupplierShipmentPricingBreakdown: (shipmentId: string) =>
    request<
      import('../types/supplierPricing').SupplierPricingBreakdown & {
        commercial: { defaultMarkup: number; defaultVat: number };
      }
    >(`/api/supplier-pricing/shipments/${shipmentId}/breakdown`),
  updateSupplierPricingPurchaseItem: (
    purchaseRequestId: string,
    itemId: string,
    confirmedNetPrice: number | null,
  ) =>
    request<
      import('../types/supplierPricing').SupplierPricingBreakdown & {
        commercial: { defaultMarkup: number; defaultVat: number };
      }
    >(`/api/supplier-pricing/purchase-requests/${purchaseRequestId}/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ confirmedNetPrice }),
    }),
  getSupplierPricingVaultIngestPreview: (params?: Record<string, string>) => {
    const q =
      params && Object.keys(params).length > 0
        ? `?${new URLSearchParams(params).toString()}`
        : '';
    return request<import('../types/supplierPricing').VaultCatalogIngestPreviewResponse>(
      `/api/supplier-pricing/vault-ingest/preview${q}`,
    );
  },
  confirmSupplierPricingVaultIngest: (payload: {
    documents: import('../types/supplierPricing').VaultCatalogIngestDocument[];
    linkDuplicates?: boolean;
    skipDuplicateDocs?: boolean;
  }) =>
    request<import('../types/supplierPricing').VaultCatalogIngestConfirmResponse>(
      '/api/supplier-pricing/vault-ingest/confirm',
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  linkSupplierPricingVaultDuplicate: (payload: {
    sourceId: string;
    source: 'EMAIL' | 'UPLOAD';
    duplicateOfId: string;
    duplicateOfSource: 'EMAIL' | 'UPLOAD';
  }) =>
    request<{ ok: boolean }>('/api/supplier-pricing/vault-ingest/link-duplicate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forceSupplierPricingVaultIngest: (document: import('../types/supplierPricing').VaultCatalogIngestDocument) =>
    request<import('../types/supplierPricing').VaultCatalogIngestConfirmResponse>(
      '/api/supplier-pricing/vault-ingest/force',
      { method: 'POST', body: JSON.stringify({ document }) },
    ),
  prepareSupplierPricingVaultIngest: (payload: {
    id: string;
    source: 'EMAIL' | 'UPLOAD';
    supplierId?: string;
    supplierIds?: string[];
    forceAi?: boolean;
    reprocess?: boolean;
    divideByQuantity?: boolean;
  }) =>
    request<{ document: import('../types/supplierPricing').VaultCatalogIngestDocument }>(
      '/api/supplier-pricing/vault-ingest/prepare',
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  extractVaultListinoPrices: (payload: {
    id: string;
    source: 'EMAIL' | 'UPLOAD';
    allowAi?: boolean;
    divideByQuantity?: boolean;
  }) =>
    request<{
      lines: import('../types/supplierPricing').VaultListinoPriceRow[];
      priced: number;
      total: number;
      unpriced: number;
      method: string;
      ok: boolean;
      error?: string | null;
    }>('/api/supplier-pricing/vault-ingest/extract-prices', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getDashboardStats: (refresh = false) =>
    request<import('../types/dashboard').DashboardStats>(
      `/api/dashboard/stats${refresh ? '?refresh=1' : ''}`,
    ),
  getDashboardExtras: (refresh = false) =>
    request<import('../types/dashboard').DashboardExtras>(
      `/api/dashboard/stats/extras${refresh ? '?refresh=1' : ''}`,
    ),
  createOrder: (payload: Omit<Order, 'id'> & { id?: string }) =>
    request<{ order: Order; products: Product[] }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrder: (id: string, payload: Partial<Order>) =>
    request<{ order: Order; products: Product[] }>(`/api/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  confirmOrder: (id: string, forceConfirm: boolean | string = false) =>
    request<{ order: Order; products: Product[] }>(`/api/orders/${id}/confirm`, { method: 'POST', body: JSON.stringify({ forceConfirm }) }),
  cancelOrder: (id: string, reason?: string) =>
    request<{ order: Order; products: Product[]; message: string }>(`/api/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Annullamento standard' }),
    }),
  deleteOrder: (id: string) => request<{ ok: boolean }>(`/api/orders/${id}`, { method: 'DELETE' }),
  
  // --- Purchase/Catalogo Acquisti ---
  getSuppliers: () => request<Supplier[]>('/api/suppliers'),
  getSupplierContacts: () => request<Supplier[]>('/api/suppliers/contacts'),
  getSupplier: (id: string) => request<Supplier & { usage?: Record<string, number> }>(`/api/suppliers/${id}`),
  createSupplier: (payload: Partial<Supplier>) => request<Supplier>('/api/suppliers', { method: 'POST', body: JSON.stringify(payload) }),
  updateSupplier: (id: string, payload: Partial<Supplier>) =>
    request<Supplier>(`/api/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSupplier: (id: string) =>
    request<{ ok: boolean; unlinkedEmails?: number }>(`/api/suppliers/${id}`, { method: 'DELETE' }),
  addSupplierEmail: (supplierId: string, email: string, label?: string) =>
    request<{ added: boolean; duplicate: boolean; email: string; emails: import('../inbox/supplierContacts').SupplierEmailEntry[] }>(
      `/api/suppliers/${supplierId}/emails`,
      { method: 'POST', body: JSON.stringify({ email, label }) },
    ),
  getSupplierEmails: (supplierId: string) =>
    request<import('../inbox/supplierContacts').SupplierEmailEntry[]>(`/api/suppliers/${supplierId}/emails`),
  deleteSupplierEmail: (supplierId: string, emailId: string) =>
    request<{ ok: boolean }>(`/api/suppliers/${supplierId}/emails/${emailId}`, { method: 'DELETE' }),
  
  getCatalogProducts: (params?: Record<string, string>) => {
    const q = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<import('../types/catalog').CatalogProduct[]>(`/api/catalog-products${q}`);
  },
  getCatalogProduct: (id: string) =>
    request<import('../types/catalog').CatalogProduct>(`/api/catalog-products/${id}`),
  createCatalogProduct: (payload: Partial<import('../types/catalog').CatalogProduct>) =>
    request<import('../types/catalog').CatalogProduct>('/api/catalog-products', { method: 'POST', body: JSON.stringify(payload) }),
  updateCatalogProduct: (id: string, payload: Partial<import('../types/catalog').CatalogProduct>) =>
    request<import('../types/catalog').CatalogProduct>(`/api/catalog-products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateCatalogProductImages: (id: string, images: import('../types/catalog').CatalogProductImage[]) =>
    request<import('../types/catalog').CatalogProduct>(`/api/catalog-products/${id}/images`, {
      method: 'PUT',
      body: JSON.stringify({ images }),
    }),
  bulkUpdateCatalogProductCategory: (payload: {
    productIds: string[];
    category: import('../types/catalog').CollectionType;
  }) =>
    request<{ updated: number; category: string }>('/api/catalog-products/bulk-category', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bulkDeleteCatalogProducts: async (payload: { productIds: string[] }) => {
    try {
      return await request<{ deleted: number }>('/api/catalog-products/bulk-delete', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (!msg.includes('route not found') && !msg.includes('bulk-delete')) throw e;
      let deleted = 0;
      for (const id of payload.productIds) {
        await request<{ success: boolean }>(`/api/catalog-products/${id}`, { method: 'DELETE' });
        deleted++;
      }
      return { deleted };
    }
  },
  deleteCatalogProduct: (id: string) =>
    request<{ success: boolean }>(`/api/catalog-products/${id}`, { method: 'DELETE' }),
  linkCatalogToInventory: (id: string, inventoryProductId: string | null) =>
    request<import('../types/catalog').CatalogProduct>(`/api/catalog-products/${id}/link-inventory`, {
      method: 'POST',
      body: JSON.stringify({ inventoryProductId }),
    }),
  createInventoryFromCatalog: (id: string) =>
    request<import('../types/catalog').CatalogProduct>(`/api/catalog-products/${id}/create-inventory`, { method: 'POST', body: JSON.stringify({}) }),
  getCatalogProductPricing: (id: string) =>
    request<import('../types/catalog').CatalogProductPricing | null>(`/api/catalog-products/${id}/pricing`),
  updateCatalogProductPricing: (id: string, payload: Partial<import('../types/catalog').CatalogProductPricing>) =>
    request<import('../types/catalog').CatalogProductPricing>(`/api/catalog-products/${id}/pricing`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getSupplierCatalogs: (supplierId?: string) => {
    const q = supplierId ? `?supplierId=${supplierId}` : '';
    return request<import('../types/catalog').SupplierCatalog[]>(`/api/supplier-catalogs${q}`);
  },
  createSupplierCatalog: (payload: Partial<import('../types/catalog').SupplierCatalog>) =>
    request<import('../types/catalog').SupplierCatalog>('/api/supplier-catalogs', { method: 'POST', body: JSON.stringify(payload) }),
  updateSupplierCatalog: (id: string, payload: Partial<import('../types/catalog').SupplierCatalog>) =>
    request<import('../types/catalog').SupplierCatalog>(`/api/supplier-catalogs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSupplierCatalog: (id: string) =>
    request<{ success: boolean }>(`/api/supplier-catalogs/${id}`, { method: 'DELETE' }),
  getCollections: (params?: Record<string, string>) => {
    const q = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<import('../types/catalog').Collection[]>(`/api/collections${q}`);
  },
  getCollection: (id: string) =>
    request<import('../types/catalog').Collection>(`/api/collections/${id}`),
  createCollection: (payload: Partial<import('../types/catalog').Collection>) =>
    request<import('../types/catalog').Collection>('/api/collections', { method: 'POST', body: JSON.stringify(payload) }),
  updateCollection: (id: string, payload: Partial<import('../types/catalog').Collection>) =>
    request<import('../types/catalog').Collection>(`/api/collections/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCollection: (id: string, deleteProducts = true) =>
    request<{ success: boolean }>(`/api/collections/${id}?deleteProducts=${deleteProducts}`, { method: 'DELETE' }),
  createCollectionPairing: (collectionId: string, payload: Partial<import('../types/catalog').CollectionPairing>) =>
    request<import('../types/catalog').CollectionPairing>(`/api/collections/${collectionId}/pairings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCollectionPairing: (id: string) =>
    request<{ success: boolean }>(`/api/collection-pairings/${id}`, { method: 'DELETE' }),
  confirmCatalogImport: (payload: Record<string, unknown>) =>
    request<{ success: boolean; inserted: number; updated: number; skipped?: number; supplierCatalogId: string }>('/api/catalog-import/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  previewCatalogImport: (payload: Record<string, unknown>) =>
    request<{ preview: import('../types/catalog').CatalogImportPreview; rows?: import('../types/catalog').CatalogImportReviewRow[]; total: number }>('/api/catalog-import/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  parseMetelCatalog: (content: string, priceField?: 'wholesale' | 'retail') =>
    request<{ rows: Array<Record<string, unknown>>; count: number }>('/api/catalog-import/parse-metel', {
      method: 'POST',
      body: JSON.stringify({ content, priceField }),
    }),
  getPublicCatalogProduct: (id: string) =>
    request<import('../types/catalog').PublicCatalogProduct>(`/api/catalog/public/products/${id}`),
  getCustomerCatalogProduct: (id: string) =>
    request<import('../types/catalog').PublicCatalogProduct>(`/api/catalog/customer/products/${id}`),
  getShowroomContext: (catalogProductId: string) =>
    request<{
      catalogProduct: {
        id: string;
        name: string;
        format?: string;
        color?: string;
        imageUrl?: string;
        supplierCode?: string;
        collection?: { id: string; name: string } | null;
      };
      linked: boolean;
      inventoryProduct: { id: string; code: string; boxesInStock: number; totalSqm: number } | null;
      pallets: Array<{
        id: string;
        palletCode: string;
        location: string | null;
        status: string;
        boxesQty: number;
        sqmQty: number;
      }>;
      totals: { sqm: number; boxes: number; palletCount: number };
    }>(`/api/catalog-products/${catalogProductId}/showroom-context`),
  getClientShowroomAccess: (clientId: string) =>
    request<{ hasAccess: boolean; user?: { id: string; email: string; name: string } }>(
      `/api/clients/${clientId}/showroom-access`,
    ),
  enableClientShowroomAccess: (clientId: string, payload: { email: string; password: string }) =>
    request<{ user: { id: string; email: string; name: string; role: string } }>(
      `/api/clients/${clientId}/showroom-access`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getPublicCollection: (id: string) =>
    request<import('../types/catalog').Collection>(`/api/catalog/public/collections/${id}`),
  getPublicCollections: () =>
    request<import('../types/catalog').Collection[]>('/api/catalog/public/collections'),
  searchInventoryProducts: (q: string) =>
    request<Array<{ id: string; code: string; description: string; boxesInStock: number; totalSqm?: number }>>(
      `/api/catalog/inventory-search?q=${encodeURIComponent(q)}`,
    ),
  getCatalogInventoryContext: (catalogProductId: string) =>
    request<any>(`/api/catalog-products/${catalogProductId}/inventory-context`),
  getUnlinkedInventoryForCatalog: (q?: string) => {
    const params = q ? `?q=${encodeURIComponent(q)}` : '';
    return request<Array<{
      id: string;
      code: string;
      description: string;
      format?: string;
      category?: string;
      boxesInStock: number;
      totalSqm?: number;
      imageUrl?: string | null;
      supplier?: string | null;
    }>>(`/api/catalog/unlinked-inventory${params}`);
  },
  ensureShowroomSupplier: () =>
    request<{ id: string; name: string }>('/api/catalog/ensure-showroom-supplier', { method: 'POST', body: '{}' }),
  createCatalogFromInventory: (inventoryProductId: string, visibility?: string) =>
    request<import('../types/catalog').CatalogProduct>('/api/catalog-products/from-inventory', {
      method: 'POST',
      body: JSON.stringify({ inventoryProductId, visibility: visibility || 'SHOWROOM' }),
    }),
  uploadCatalogAsset: async (file: File, _kind?: string) => {
    const fd = new FormData();
    fd.append('file', file);
    const { url } = await request<{ url: string }>('/api/catalog/upload', { method: 'POST', body: fd });
    const resolved = url.startsWith('http') ? url : apiUrl(url);
    return { url: resolved };
  },
  importCatalogPdf: (payload: { pdfUrl: string; supplierId?: string; catalogName?: string }) =>
    request<any>('/api/catalog-import', { method: 'POST', body: JSON.stringify(payload) }),

  parseExcelCatalogWithAI: (jsonData: any) => request<any>('/api/parse-catalog', { method: 'POST', body: JSON.stringify({ jsonData }) }),

  // --- Emails ---
  syncEmails: async (limit = 20, folder = 'INBOX', options?: { wait?: boolean; offset?: number }) => {
    return assertSyncOk(
      await request<any>('/api/emails/sync', {
        method: 'POST',
        body: JSON.stringify({
          limit,
          folder,
          wait: options?.wait === true,
          offset: options?.offset ?? 0,
        }),
      })
    );
  },
  getEmailSyncStatus: () =>
    request<{
      imapConfigured: boolean;
      totalEmails: number;
      latestEmail: { id: string; subject: string; date: string; from: string } | null;
      syncInProgress: boolean;
      lastSyncCompletedAt: string | null;
      lastSyncResult: {
        synced?: number;
        total?: number;
        folder?: string;
        autoDdt?: {
          processed: number;
          created: number;
          linked: number;
          skipped: number;
          errors: Array<{ attachmentId?: string; filename?: string; error?: string } | string>;
        };
      } | null;
    }>('/api/emails/sync-status'),
  resyncAttachments: (id: string) => request<any>(`/api/emails/${id}/resync-attachments`, { method: 'POST', body: JSON.stringify({}) }),
  resyncAllAttachments: () => request<any>('/api/emails/resync-all-attachments', { method: 'POST', body: JSON.stringify({}) }),
  getEmails: async (
    category?: string,
    searchTerm?: string,
    options?: {
      view?: string;
      forceFull?: boolean;
      limit?: number;
      offset?: number;
      paginated?: boolean;
    }
  ): Promise<any[] | { emails: any[]; total: number; hasMore: boolean }> => {
    const paginated = options?.paginated === true || options?.offset !== undefined;
    const cacheKey = `${options?.view || category || 'Tutte'}-${searchTerm || ''}`;
    if (options?.forceFull) {
      delete emailCache[cacheKey];
    }
    const cached = options?.forceFull ? undefined : emailCache[cacheKey];
    const params: Record<string, string> = {};
    if (options?.view) params.view = options.view;
    else if (category) params.category = category;
    if (searchTerm) params.q = searchTerm;
    if (paginated) {
      params.limit = String(options?.limit ?? 80);
      params.offset = String(options?.offset ?? 0);
    } else {
      params.limit = '100';
      params.offset = '0';
    }
    if (cached && (options?.offset ?? 0) === 0 && !paginated) params.lastSync = cached.lastSync;

    const res = await request<any>(`/api/emails?${new URLSearchParams(params)}`);

    if (res && res.emails && Array.isArray(res.emails)) {
      if (res.partial && cached && (options?.offset ?? 0) === 0) {
        let newData = [...cached.data];
        const deletedIds = res.deletedIds || [];

        for (const msg of res.emails) {
          if (!msg) continue;
          const idx = newData.findIndex((e) => e && e.id === msg.id);
          if (idx >= 0) newData[idx] = msg;
          else newData.push(msg);
        }
        newData = newData.filter((e) => e && e.id && !deletedIds.includes(e.id));
        newData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        emailCache[cacheKey] = { lastSync: res.lastSync, data: newData };
        if (paginated) {
          return { emails: newData, total: res.total ?? newData.length, hasMore: res.hasMore ?? false };
        }
        return newData;
      }

      if ((options?.offset ?? 0) === 0) {
        emailCache[cacheKey] = { lastSync: res.lastSync, data: res.emails };
      }

      if (paginated) {
        return {
          emails: res.emails,
          total: res.total ?? res.emails.length,
          hasMore: res.hasMore ?? false,
        };
      }
      return res.emails;
    }
    if (Array.isArray(res)) return paginated ? { emails: res, total: res.length, hasMore: false } : res;
    return paginated ? { emails: [], total: 0, hasMore: false } : [];
  },
  getEmailFolders: (includeHidden = false) =>
    request<Array<{
      id: string;
      slug: string;
      label: string;
      icon: string;
      sortOrder: number;
      isSystem: boolean;
      isHidden: boolean;
      autoRuleHint?: string | null;
    }>>(`/api/email-folders${includeHidden ? '?includeHidden=true' : ''}`),
  createEmailFolder: (payload: { label: string; icon?: string }) =>
    request<any>('/api/email-folders', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmailFolder: (id: string, payload: Partial<{ label: string; icon: string; sortOrder: number; isHidden: boolean }>) =>
    request<any>(`/api/email-folders/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEmailFolder: (id: string) =>
    request<any>(`/api/email-folders/${id}`, { method: 'DELETE' }),
  reorderEmailFolders: (order: Array<{ id: string }>) =>
    request<any[]>('/api/email-folders/reorder', { method: 'PUT', body: JSON.stringify({ order }) }),
  reclassifyEmails: (limit = 200) =>
    request<{ updated: number; scanned: number }>('/api/emails/reclassify', {
      method: 'POST',
      body: JSON.stringify({ limit }),
    }),
  getEmailThread: (id: string) => request<any>(`/api/emails/${id}/thread`),
  updateEmail: (id: string, payload: any) =>
    request<any>(`/api/emails/${id}`, { method: 'PUT', body: JSON.stringify(payload) }).then((res) => {
      clearEmailCache();
      return res;
    }),
  replyEmail: (id: string, text: string, attachments?: File[], options?: { cc?: string; bcc?: string }) => {
    const formData = new FormData();
    formData.append('text', text);
    if (options?.cc) formData.append('cc', options.cc);
    if (options?.bcc) formData.append('bcc', options.bcc);
    if (attachments) {
      attachments.forEach((file) => {
        formData.append('attachments', file);
      });
    }
    return request<any>(`/api/emails/${id}/reply`, { 
      method: 'POST', 
      body: formData,
      headers: {} // Let browser set Content-Type for FormData
    });
  },
  sendEmail: (
    to: string,
    subject: string,
    text: string,
    attachments?: File[],
    options?: { cc?: string; bcc?: string; orderId?: string; clientId?: string; supplierId?: string },
  ) => {
    const formData = new FormData();
    formData.append('to', to);
    formData.append('subject', subject);
    formData.append('text', text);
    if (options?.cc) formData.append('cc', options.cc);
    if (options?.bcc) formData.append('bcc', options.bcc);
    if (options?.orderId) formData.append('orderId', options.orderId);
    if (options?.clientId) formData.append('clientId', options.clientId);
    if (options?.supplierId) formData.append('supplierId', options.supplierId);
    if (attachments) {
      attachments.forEach((file) => {
        formData.append('attachments', file);
      });
    }
    return request<any>('/api/emails/send', { 
      method: 'POST', 
      body: formData,
      headers: {} // Let browser set Content-Type for FormData
    });
  },
  getEmailAttachments: (id: string) => request<any[]>(`/api/emails/${id}/attachments`),
  getEmailSuggestions: (id: string) =>
    request<import('../types').EmailSuggestion[]>(`/api/emails/${id}/suggestions`),
  getEmailOperationalStats: () =>
    request<{ toWork: number; documents: number; supplierFollowUps: number; unclassified: number }>(
      '/api/emails/stats/operational'
    ),
  getSupplierFollowUps: () =>
    request<{ daysThreshold: number; requests: import('../types').PurchaseRequest[] }>(
      '/api/emails/supplier-follow-ups'
    ),
  markSupplierReply: (emailId: string, purchaseRequestId: string) =>
    request<any>(`/api/emails/${emailId}/mark-supplier-reply`, {
      method: 'POST',
      body: JSON.stringify({ purchaseRequestId }),
    }),
  getEmailDocuments: (options?: { status?: string; scope?: 'received' | 'sent' | 'all'; limit?: number; offset?: number }) => {
    const params = new URLSearchParams();
    if (options?.status) params.set('status', options.status);
    if (options?.scope) params.set('scope', options.scope);
    else params.set('scope', 'received');
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));
    const q = params.toString();
    return request<{
      documents: import('../types').EmailDocument[];
      total: number;
      hasMore: boolean;
    }>(`/api/email-documents${q ? `?${q}` : ''}`);
  },
  createDdtDraftFromDocument: (attachmentId: string) =>
    request<any>(`/api/email-documents/${attachmentId}/create-ddt-draft`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  importDdtFromDocument: (attachmentId: string) =>
    request<{ shipment: import('../types').Shipment; created: boolean; linked: boolean }>(
      `/api/email-documents/${attachmentId}/import-ddt`,
      { method: 'POST', body: JSON.stringify({}) },
    ),
  resetDdtDocumentLink: (attachmentId: string) =>
    request<{ ok: boolean }>(`/api/email-documents/${attachmentId}/reset-ddt-link`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  createInvoiceDraftFromDocument: (attachmentId: string) =>
    request<any>(`/api/email-documents/${attachmentId}/create-invoice-draft`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  linkEmailDocument: (attachmentId: string, entityType: string, entityId: string) =>
    request<any>(`/api/email-documents/${attachmentId}/link`, {
      method: 'POST',
      body: JSON.stringify({ entityType, entityId }),
    }),

  // --- Inventory document vault ---
  getInventoryDocuments: (options?: {
    filter?: string;
    source?: 'UPLOAD' | 'EMAIL';
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const params = new URLSearchParams();
    if (options?.filter && options.filter !== 'ALL') params.set('filter', options.filter);
    if (options?.source) params.set('source', options.source);
    if (options?.search) params.set('search', options.search);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));
    const q = params.toString();
    return request<import('../types').VaultDocumentsResponse>(
      `/api/supplier-invoices/vault-documents${q ? `?${q}` : ''}`
    );
  },
  getShipmentDocuments: (shipmentId: string) =>
    request<{ items: import('../types').VaultDocument[] }>(
      `/api/inventory/documents/shipment/${shipmentId}`
    ),
  getInvoiceDocuments: (invoiceId: string) =>
    request<{ items: import('../types').VaultDocument[] }>(
      `/api/supplier-invoices/${invoiceId}/documents`
    ),
  uploadInventoryDocuments: async (files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(apiUrl('/api/inventory/documents/upload'), {
      method: 'POST',
      headers,
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Upload failed (${res.status})`);
    }
    return res.json() as Promise<{ items: import('../types').VaultDocument[]; count: number }>;
  },
  processInventoryDocument: (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    options?: {
      supplierId?: string;
      paymentTerms?: string;
      autoClassifyUnknown?: string;
      forceAi?: boolean;
      reprocess?: boolean;
      confirmedLines?: import('../types').ParsedDocumentLine[];
      applyMode?: 'DDT' | 'FATTURA' | 'BOTH';
      manualDdtNumber?: string;
    }
  ) =>
    request<{
      ok: boolean;
      vaultStatus?: string;
      processingLog?: import('../types').DocumentProcessingLog;
      linkedShipmentId?: string;
      linkedInvoiceId?: string;
      error?: string;
      needsSupplier?: boolean;
    }>(`/api/inventory/documents/${id}/process?source=${source}`, {
      method: 'POST',
      body: JSON.stringify(options || {}),
    }),
  batchProcessInventoryDocuments: (payload?: {
    limit?: number;
    documents?: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>;
    supplierId?: string;
    paymentTerms?: string;
    autoClassifyUnknown?: string;
    includeEmail?: boolean;
    includeUpload?: boolean;
  }) =>
    request<{
      processed: number;
      succeeded: number;
      failed: number;
      results: Array<{ id: string; source: string; filename: string; ok: boolean; error?: string }>;
    }>('/api/inventory/documents/batch-process', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
  batchArchiveInventoryDocuments: (documents: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>) =>
    request<{ archived: number; failed: number; results: Array<{ id: string; source: string; ok: boolean; error?: string }> }>(
      '/api/inventory/documents/batch-archive',
      { method: 'POST', body: JSON.stringify({ documents }) },
    ),
  batchSetInventoryDocumentType: (
    documents: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>,
    detectedType: string,
  ) =>
    request<{ updated: number; failed: number }>('/api/inventory/documents/batch-type', {
      method: 'POST',
      body: JSON.stringify({ documents, detectedType }),
    }),
  archiveInventoryDocument: (id: string, source: 'EMAIL' | 'UPLOAD') =>
    request<{ ok: boolean }>(`/api/inventory/documents/${id}/archive?source=${source}`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  inventoryDocumentPreviewUrl: (id: string, source: 'EMAIL' | 'UPLOAD') =>
    apiUrl(`/api/inventory/documents/${id}/preview?source=${source}`),
  fetchInventoryDocumentBlob: async (id: string, source: 'EMAIL' | 'UPLOAD') => {
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(apiUrl(`/api/inventory/documents/${id}/preview?source=${source}`), { headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Preview failed (${res.status})`);
    }
    return res.blob();
  },
  setInventoryDocumentType: (id: string, source: 'EMAIL' | 'UPLOAD', detectedType: string) =>
    request<{ ok: boolean }>(`/api/inventory/documents/${id}/type?source=${source}`, {
      method: 'PATCH',
      body: JSON.stringify({ detectedType }),
    }),
  setInventoryDocumentSupplier: (id: string, source: 'EMAIL' | 'UPLOAD', supplierId: string) =>
    request<{ ok: boolean; supplier?: { id: string; name: string } }>(
      `/api/inventory/documents/${id}/supplier?source=${source}`,
      { method: 'PATCH', body: JSON.stringify({ supplierId }) },
    ),
  linkInventoryDocumentToInvoice: (id: string, source: 'EMAIL' | 'UPLOAD', invoiceId: string) =>
    request<{ ok: boolean }>(`/api/inventory/documents/${id}/invoice?source=${source}`, {
      method: 'PATCH',
      body: JSON.stringify({ invoiceId }),
    }),
  markInventoryDocumentVerified: (id: string, source: 'EMAIL' | 'UPLOAD', note?: string) =>
    request<{
      ok: boolean;
      vaultStatus?: string;
      userVerified?: boolean;
      processingLog?: import('../types').DocumentProcessingLog;
    }>(`/api/inventory/documents/${id}/mark-verified?source=${source}`, {
      method: 'PATCH',
      body: JSON.stringify(note ? { note } : {}),
    }),

  previewInventoryDocumentParse: (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    options?: { supplierId?: string; forceAi?: boolean; detectedType?: string },
  ) => {
    const q = new URLSearchParams({ source });
    if (options?.supplierId) q.set('supplierId', options.supplierId);
    if (options?.forceAi) q.set('forceAi', 'true');
    if (options?.detectedType) q.set('detectedType', options.detectedType);
    return request<{
      ok: boolean;
      ddtParsed?: Record<string, unknown>;
      invParsed?: Record<string, unknown>;
      parser?: import('../types').DocumentParseIdentityPreview;
      ai?: import('../types').DocumentParseIdentityPreview;
      parseMeta?: import('../types').DocumentParseMeta;
      itemDetails?: import('../types').ParsedDocumentLine[];
      reconciliation?: import('../types').DocumentReconciliationReport;
    }>(`/api/inventory/documents/${id}/parse-preview?${q.toString()}`);
  },

  confirmInventoryDocumentLines: (
    id: string,
    source: 'EMAIL' | 'UPLOAD',
    payload: {
      lines: import('../types').ParsedDocumentLine[];
      supplierId?: string;
      applyDocument?: boolean;
      applyMode?: 'DDT' | 'FATTURA' | 'BOTH';
      manualDdtNumber?: string;
      chosenSource?: 'parser' | 'ai' | 'human' | 'manual';
      parserLines?: import('../types').ParsedDocumentLine[];
      aiLines?: import('../types').ParsedDocumentLine[];
      detectedType?: string;
    },
  ) =>
    request<{
      ok: boolean;
      memoryItems: number;
      learnSummary?: import('../types').ParserLearnSummary;
      processResult?: {
        ok?: boolean;
        vaultStatus?: string;
        processingLog?: import('../types').DocumentProcessingLog;
        linkedShipmentId?: string;
        linkedInvoiceId?: string;
        error?: string;
      };
    }>(
      `/api/inventory/documents/${id}/confirm-lines?source=${source}`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  getSupplierParseProfile: (supplierId: string) =>
    request<{
      profile: import('../types').SupplierParseProfile | null;
      parserTrusted: boolean;
      templateCount: number;
      templates: import('../types').SupplierDocumentTemplate[];
      lineMemoryCount: number;
      hasLineMemory: boolean;
    }>(`/api/suppliers/${supplierId}/parse-profile`),

  getSupplierParseFeedback: (supplierId: string, limit = 50) =>
    request<{ items: import('../types').DocumentParseFeedback[] }>(
      `/api/suppliers/${supplierId}/parse-feedback?limit=${limit}`,
    ),

  getSupplierDocumentTemplates: (supplierId: string) =>
    request<{ items: import('../types').SupplierDocumentTemplate[] }>(
      `/api/suppliers/${supplierId}/document-templates`,
    ),

  createSupplierDocumentTemplate: (supplierId: string, payload: Partial<import('../types').SupplierDocumentTemplate>) =>
    request<{ item: import('../types').SupplierDocumentTemplate }>(
      `/api/suppliers/${supplierId}/document-templates`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  bootstrapSupplierDocumentTemplate: (
    supplierId: string,
    payload: { docType?: string; name?: string; sampleLine?: string },
  ) =>
    request<{ item: import('../types').SupplierDocumentTemplate }>(
      `/api/suppliers/${supplierId}/document-templates/bootstrap`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  updateSupplierDocumentTemplate: (templateId: string, payload: Partial<import('../types').SupplierDocumentTemplate>) =>
    request<{ item: import('../types').SupplierDocumentTemplate }>(
      `/api/suppliers/document-templates/${templateId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
    ),

  deleteSupplierDocumentTemplate: (templateId: string) =>
    request<{ ok: boolean }>(`/api/suppliers/document-templates/${templateId}`, { method: 'DELETE' }),

  getSupplierLineMemory: (supplierId: string, limit?: number) =>
    request<{ items: import('../types').DocumentLineMemory[] }>(
      `/api/suppliers/${supplierId}/line-memory${limit ? `?limit=${limit}` : ''}`,
    ),

  confirmDocumentLineMemory: (payload: {
    supplierId?: string;
    lines: import('../types').ParsedDocumentLine[];
  }) =>
    request<{ items: unknown[]; count: number }>('/api/document-line-memory/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEmailUnreadStats: () => request<Record<string, number>>('/api/emails/stats/unread-by-category'),
  createEmailTask: (id: string, payload: any) => request<any>(`/api/emails/${id}/tasks`, { method: 'POST', body: JSON.stringify(payload) }),
  getEmailTasks: (completed?: boolean) =>
    request<import('../types').EmailTask[]>(
      `/api/email-tasks${completed !== undefined ? `?completed=${completed}` : ''}`
    ),
  updateEmailTask: (id: string, payload: Partial<{ title: string; description: string; dueDate: string | null; isCompleted: boolean; assignedTo: string }>) =>
    request<import('../types').EmailTask>(`/api/email-tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getPurchaseRequests: () => request<PurchaseRequest[]>('/api/purchase-requests'),
  createPurchaseRequest: (payload: any) => request<PurchaseRequest>('/api/purchase-requests', { method: 'POST', body: JSON.stringify(payload) }),
  updatePurchaseRequest: (id: string, payload: any) => request<PurchaseRequest>(`/api/purchase-requests/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  generatePurchaseEmail: (id: string) => request<any>(`/api/purchase-requests/${id}/generate-email`, { method: 'POST' }),
  sendPurchaseEmail: (id: string) => request<any>(`/api/purchase-requests/${id}/send-email`, { method: 'POST' }),
  
  // --- Supplier Invoices ---
  getSupplierInvoices: (params?: {
    status?: 'UNPAID' | 'PAID' | 'OVERDUE' | 'DUE_SOON';
    search?: string;
    supplierId?: string;
    dueFrom?: string;
    dueTo?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    if (params?.supplierId) q.set('supplierId', params.supplierId);
    if (params?.dueFrom) q.set('dueFrom', params.dueFrom);
    if (params?.dueTo) q.set('dueTo', params.dueTo);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request<SupplierInvoice[]>(`/api/supplier-invoices${suffix}`);
  },
  getSupplierInvoicesSummary: () => request<SupplierInvoicesSummary>('/api/supplier-invoices/summary'),
  createSupplierInvoice: (
    payload: Omit<Partial<SupplierInvoice>, 'payments'> & {
      payments?: Partial<SupplierInvoicePayment>[];
      linkedDocuments?: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>;
    },
  ) => request<SupplierInvoice>('/api/supplier-invoices', { method: 'POST', body: JSON.stringify(payload) }),
  updateSupplierInvoice: (
    id: string,
    payload: Omit<Partial<SupplierInvoice>, 'payments'> & {
      payments?: Partial<SupplierInvoicePayment>[];
      linkedDocuments?: Array<{ id: string; source: 'EMAIL' | 'UPLOAD' }>;
    },
  ) => request<SupplierInvoice>(`/api/supplier-invoices/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateSupplierInvoicePayment: (id: string, payload: { isPaid: boolean }) =>
    request<SupplierInvoice>(`/api/supplier-invoice-payments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSupplierInvoice: (id: string) => request<{ ok: boolean }>(`/api/supplier-invoices/${id}`, { method: 'DELETE' }),
};

export interface SupplierInvoicesSummary {
  totalUnpaid: number;
  unpaidCount: number;
  totalPaid: number;
  overdueCount: number;
  dueSoonCount: number;
  dueSoonAmount: number;
  thisMonthCount: number;
  thisMonthAmount: number;
}

export interface SupplierInvoicePayment {
  id: string;
  invoiceId: string;
  label?: string;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  sortOrder: number;
}

export interface SupplierInvoice {
  id: string;
  supplierId: string;
  invoiceNumber: string;
  amount: number;
  dueDate: string;
  invoiceDate?: string;
  isPaid: boolean;
  notes?: string;
  supplier?: Supplier;
  payments?: SupplierInvoicePayment[];
}

export interface Supplier {
  id: string;
  name: string;
  category?: string;
  orderEmail?: string;
  agentEmail?: string;
  phone?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  notes?: string;
  photoUrl?: string;
  preferredCategory?: string;
  emails?: import('../inbox/supplierContacts').SupplierEmailEntry[];
  _count?: {
    catalogProducts?: number;
    supplierCatalogs?: number;
    collections?: number;
    purchaseRequests?: number;
    supplierInvoices?: number;
    emailMessages?: number;
    emails?: number;
  };
}

export interface CatalogProduct {
  id: string;
  internalId: string;
  supplierCode: string;
  name: string;
  categoryId?: string;
  supplierId: string;
  collectionId?: string | null;
  supplierCatalogId?: string | null;
  inventoryProductId?: string | null;
  supplier?: Supplier;
  unit: string;
  unitsPerBox?: number;
  description?: string;
  status?: string;
  visibility?: import('../types/catalog').CatalogVisibility;
  catalog?: string;
  collection?: string;
  color?: string;
  material?: string;
  format?: string;
  thickness?: string;
  surface?: string;
  typeAttributes?: Record<string, unknown>;
  baseNetPrice?: number;
  markupPercent?: number;
  vatPercent?: number;
  showSalePrice?: boolean;
  imageUrl?: string;
  internalNotes?: string;
  notes?: string;
  collectionRef?: import('../types/catalog').Collection;
  supplierCatalog?: import('../types/catalog').SupplierCatalog;
  inventoryProduct?: { id: string; code: string; description: string; boxesInStock: number; totalSqm: number };
  pricing?: import('../types/catalog').CatalogProductPricing;
  prices?: import('../types/catalog').ProductPriceHistory[];
}

export interface PurchaseRequest {
  id: string;
  internalId: string;
  supplierId: string;
  supplier?: Supplier;
  status: 'DRAFT' | 'EMAIL_CREATED' | 'SENT' | 'WAITING_REPLY' | 'REPLY_RECEIVED' | 'CONFIRMED' | 'DELIVERY_SCHEDULED' | 'RECEIVED' | 'CANCELLED';
  createdAt: string;
  items: Array<{
    id: string;
    catalogProductId: string;
    quantity: number;
    unit: string;
    expectedNetPrice?: number;
    catalogProduct?: CatalogProduct;
  }>;
}

// Utility functions for server discovery and configuration
export const serverUtils = {
  // Get the current backend URL
  getServerUrl: () => API_BASE,
  
  // Get cached server info
  getServerInfo: () => serverInfoCache,
  
  // Force rediscovery of server info (useful if network changes)
  resetServerCache: () => {
    serverInfoCache = null;
    localStorage.removeItem(SERVER_INFO_CACHE_KEY);
    return discoverServerInfo();
  },
  
  // Manually set server URL (for advanced configuration)
  setServerUrl: (url: string) => {
    API_BASE = url;
    serverInfoCache = null;
    localStorage.removeItem(SERVER_INFO_CACHE_KEY);
    console.log('✅ Server URL manually set to:', url);
  },
  
  // Get absolute URL for attachment files (uses /api proxy on Netlify)
  getAttachmentUrl: (fileUrl: string) => {
    if (!fileUrl) return '';
    if (fileUrl.startsWith('http')) return fileUrl;
    return apiUrl(fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`);
  },
};
