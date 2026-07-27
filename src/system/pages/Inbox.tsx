import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { get, set } from 'idb-keyval';
import { Virtuoso } from 'react-virtuoso';
import {
  Mail, RefreshCw, ChevronLeft, ChevronDown, FileText, Briefcase,
  ShoppingCart, Truck, CreditCard, Users, AlertTriangle, FileArchive,
  Search, Tag, Inbox as InboxIcon, Paperclip, Download,
  Reply, Send, X, Eye, EyeOff, Plus, Upload, Trash2, CheckSquare,
  Settings, MoreVertical, ClipboardList, Archive, GripVertical,
} from 'lucide-react';
import { api, clearEmailCache, serverUtils } from '../services/api';
import type { EmailDocument, EmailSuggestion, EmailWorkflowStatus } from '../types';
import {
  MAIN_VIEWS, WORKFLOW_LABELS, HUMAN_WORKFLOW_LABELS,
  DOCUMENT_TYPE_FILTERS, PAGE_SIZE, getViewLabel, emailMatchesOperationalView,
  type OperationalView, type DocumentTypeFilter,
} from '../inbox/inboxConstants';
import { getPrimaryEmailAction, getSecondarySuggestions, getAutoApplySuggestions } from '../inbox/primaryAction';
import { filterEmailSuggestions } from '../inbox/suggestionFilters';
import { buildActivityTimeline } from '../inbox/activityTimeline';
import { getContactDisplayName, getContactTypeLabel, getContactType as resolveContactType, getLinkedEntities, getReplyTarget } from '../inbox/conversationHelpers';
import { EmailActionCard } from '../components/inbox/EmailActionCard';
import { EmailMoreMenu } from '../components/inbox/EmailMoreMenu';
import { ConversationRow } from '../components/inbox/ConversationRow';
import { ActivityTimeline } from '../components/inbox/ActivityTimeline';
import { LinkedEntities } from '../components/inbox/LinkedEntities';
import { DocumentRow } from '../components/inbox/DocumentRow';
import { DocumentActionButtons } from '../components/inbox/DocumentActionButtons';
import type { EmailComposePrefill } from '../components/GlobalSearchModal';
import { EMAIL_SNIPPETS } from '../inbox/emailSnippets';
import { appendEmailSignature, loadEmailSignature } from '../inbox/emailSignature';
import { usePreferences } from '../contexts/PreferencesContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { SettingsToggle } from '../components/settings/SettingsToggle';
import { IS_WEBSITE_DEMO } from '../demo/demoConfig';
import { attachmentCanPreview, attachmentIsPending, attachmentStatusLabel } from '../demo/demoEmailHelpers';
import { getDemoSupplierDocument, SupplierDocumentPreview } from '../demo/supplierDocuments';
import {
  buildSupplierContacts,
  filterSupplierContacts,
  findSupplierByEmail,
  getPreferredSupplierEmail,
  isEmailKnownForSupplier,
  type SupplierContact,
} from '../inbox/supplierContacts';
import { SupplierEmailPanel } from '../components/inbox/SupplierEmailPanel';
import { EmailAttachmentsPreviewPanel } from '../components/inbox/EmailAttachmentsPreviewPanel';

const FOLDER_ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Inbox: InboxIcon,
  Tag,
  Briefcase,
  Users,
  FileText,
  ShoppingCart,
  Truck,
  CreditCard,
  AlertTriangle,
  Mail,
  FileArchive,
  Send,
  ClipboardList,
  EyeOff,
};

type EmailFolder = {
  id: string;
  slug: string;
  label: string;
  icon: string;
  sortOrder: number;
  isSystem: boolean;
  isHidden: boolean;
  autoRuleHint?: string | null;
};

function getFolderIcon(iconName: string) {
  return FOLDER_ICON_MAP[iconName] || Mail;
}

const AVATAR_COLORS = [
  'bg-blue-500','bg-violet-500','bg-emerald-500','bg-amber-500',
  'bg-rose-500','bg-cyan-500','bg-indigo-500','bg-teal-500',
  'bg-orange-500','bg-pink-500',
];

function avatarColor(str: string) {
  let h = 0;
  for (const c of (str || '')) h = (h << 5) - h + c.charCodeAt(0);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function initials(from: string) {
  const name = from?.split('<')[0].trim() || '?';
  return name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function fmtDate(d: string | Date) {
  const date = new Date(d);
  const now  = new Date();
  if (date.toDateString() === now.toDateString())
    return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
}

function extractAddress(from: string) {
  const m = from?.match(/<(.+)>/);
  return m ? m[1] : from;
}

// Get display name and address based on email direction
function getDisplayName(email: any) {
  if (!email) return 'Sconosciuto';
  
  // Use contact info if available
  if (email._contactInfo?.name) {
    return email._contactInfo.name;
  }
  
  if (email.direction === 'OUT') {
    // For sent emails, show recipient
    const name = email.to?.split('<')[0].trim() || 'Destinatario sconosciuto';
    return name;
  }
  // For received emails, show sender
  const name = email.from?.split('<')[0].trim() || '?';
  return name;
}

function getDisplayAddress(email: any) {
  if (email.direction === 'OUT') {
    return extractAddress(email.to || '');
  }
  return extractAddress(email.from || '');
}

function getAvatarInitials(email: any) {
  const source = email.direction === 'OUT' ? email.to : email.from;
  return initials(source);
}

function getAvatarColor(email: any) {
  const source = email.direction === 'OUT' ? email.to : email.from;
  return avatarColor(source);
}

function getProfilePhoto(email: any) {
  // Only return photo if it's from the database (photoUrl), never Gravatar
  if (email._contactInfo?.photo && email._contactInfo.source !== 'EMAIL_FIELD') {
    return email._contactInfo.photo;
  }
  return null;
}

function sanitizeHtml(html: string): string {
  if (!html) return '';
  
  // Remove script tags and event handlers
  let sanitized = html
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Remove style attributes with dangerous content
  sanitized = sanitized.replace(/style\s*=\s*["']([^"']*(?:expression|behavior|javascript)[^"']*)["']/gi, '');
  
  // Wrap in div for safety
  return sanitized;
}

function parseEmailBody(email: any): { html: string; isHtml: boolean } {
  if (email.htmlBody) {
    return { 
      html: sanitizeHtml(email.htmlBody), 
      isHtml: true 
    };
  }
  
  if (email.textBody) {
    // Convert plain text to formatted HTML
    const escaped = (email.textBody || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n\n+/g, '</p><p>')
      .replace(/\n/g, '<br />');
    
    return {
      html: `<p>${escaped}</p>`,
      isHtml: false
    };
  }
  
  return { html: '<p style="color: #999; font-style: italic;">(Nessun contenuto)</p>', isHtml: false };
}

/** Prefer attachment rows with previewable content (fileUrl or demo HTML doc). */
function pickRicherAttachments(prev?: any[] | null, next?: any[] | null) {
  if (!prev?.length) return next ?? [];
  if (!next?.length) return prev;
  const score = (arr: any[]) => arr.filter((a) => a?.fileUrl || a?.demoDocumentId).length;
  return score(next) >= score(prev) ? next : prev;
}

/** List/sync rows omit htmlBody, attachments and relations — preserve loaded detail. */
function mergeEmailListRow(prev: any | null, next: any): any {
  if (!prev || prev.id !== next.id) return next;
  return {
    ...prev,
    ...next,
    htmlBody: next.htmlBody ?? prev.htmlBody,
    emailAttachments: pickRicherAttachments(prev.emailAttachments, next.emailAttachments),
    supplier: next.supplier ?? prev.supplier,
    client: next.client ?? prev.client,
    purchaseRequest: next.purchaseRequest ?? prev.purchaseRequest,
    order: next.order ?? prev.order,
    shipment: next.shipment ?? prev.shipment,
    invoice: next.invoice ?? prev.invoice,
    replies: next.replies ?? prev.replies,
    inReplyTo: next.inReplyTo ?? prev.inReplyTo,
    _contactInfo: next._contactInfo ?? prev._contactInfo,
  };
}

type ToastFn = (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;

interface InboxProps {
  onNavigate?: (tab: string) => void;
  initialView?: OperationalView;
  initialEmailId?: string;
  initialCompose?: EmailComposePrefill;
  onNavigationConsumed?: () => void;
  onToast?: ToastFn;
}

function notifyDdtFromEmail(
  onToast: ToastFn | undefined,
  res: { shipment?: { documentNumber?: string } },
) {
  const num = res.shipment?.documentNumber;
  onToast?.(num ? `DDT ${num} aggiunto dall'email` : 'DDT aggiunto dall\'email', 'success');
}

function notifyAutoDdtFromEmail(
  onToast: ToastFn | undefined,
  autoDdt?: { created?: number } | null,
) {
  const created = autoDdt?.created ?? 0;
  if (created <= 0 || !onToast) return;
  onToast(
    created === 1 ? 'DDT aggiunto dall\'email' : `${created} DDT aggiunti dall'email`,
    'success',
  );
}

function insertSnippetText(current: string, snippetBody: string): string {
  if (!current.trim()) return snippetBody;
  if (window.confirm('Sostituire il testo esistente con lo snippet?')) return snippetBody;
  return `${current.trim()}\n\n${snippetBody}`;
}

export function Inbox({ onNavigate, initialView, initialEmailId, initialCompose, onNavigationConsumed, onToast }: InboxProps) {
  const { preferences, updatePreferences } = usePreferences();
  const {
    organization,
    updateOrganization,
    saving: orgSaving,
    canManageSettings,
    integrations,
  } = useOrganization();
  const [emails,        setEmails]        = useState<any[]>([]);
  const [isLoading,     setIsLoading]     = useState(true);
  const [isSyncing,     setIsSyncing]     = useState(false);
  const [error,         setError]         = useState('');
  const [selectedEmail, setSelectedEmail] = useState<any | null>(null);
  const [currentThread, setCurrentThread] = useState<any | null>(null);
  const [viewMode,      setViewMode]      = useState<OperationalView>(initialView || 'ALL');
  const [documents,     setDocuments]     = useState<EmailDocument[]>([]);
  const [suggestions,     setSuggestions]     = useState<EmailSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showAdvancedEdit, setShowAdvancedEdit] = useState(false);
  const [documentTypeFilter, setDocumentTypeFilter] = useState<DocumentTypeFilter>('all');
  const [operationalStats, setOperationalStats] = useState({ toWork: 0, documents: 0, supplierFollowUps: 0 });
  const [docTotal,      setDocTotal]      = useState(0);
  const [documentScope, setDocumentScope]  = useState<'received' | 'sent'>('received');
  const [search,        setSearch]        = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [suppliers,     setSuppliers]     = useState<any[]>([]);
  const suppliersLoadedRef = useRef(false);
  const suppliersLoadingRef = useRef(false);
  const emailPrefetchKey = useRef('');
  const [unreadStats,   setUnreadStats]   = useState<Record<string, number>>({});
  const [folders,       setFolders]       = useState<EmailFolder[]>([]);
  const [allFolders,    setAllFolders]    = useState<EmailFolder[]>([]);
  const [hasMore,       setHasMore]       = useState(false);
  const [loadingMore,   setLoadingMore]   = useState(false);
  const [emailTotal,    setEmailTotal]    = useState(0);
  const [showFolderDrawer, setShowFolderDrawer] = useState(false);
  const [showFolderManager, setShowFolderManager] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [newFolderLabel, setNewFolderLabel] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderLabel, setEditingFolderLabel] = useState('');

  // Linking Modals
  const [linkModalType, setLinkModalType] = useState<'supplier' | 'client' | 'order' | 'request' | 'shipment' | 'invoice' | 'documentLink' | null>(null);
  const [saveEmailOnLink, setSaveEmailOnLink] = useState(true);
  const [linkData,      setLinkData]      = useState<any[]>([]);
  const [isLinking,     setIsLinking]     = useState(false);
  const [taskModalType, setTaskModalType] = useState<'task' | 'deadline' | null>(null);
  const [taskTitle,     setTaskTitle]     = useState('');
  const [taskDesc,      setTaskDesc]      = useState('');
  const [taskDate,      setTaskDate]      = useState('');
  const [previewAttachment, setPreviewAttachment] = useState<any | null>(null);

  // Compose Modal
  const [showCompose,    setShowCompose]    = useState(false);
  const [composeTo,      setComposeTo]      = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody,    setComposeBody]    = useState('');
  const [composeFiles,   setComposeFiles]   = useState<File[]>([]);
  const [composeCc,      setComposeCc]      = useState('');
  const [composeBcc,     setComposeBcc]     = useState('');
  const [composeOrderId, setComposeOrderId] = useState('');
  const [composeSupplierId, setComposeSupplierId] = useState('');
  const [showCcBcc,      setShowCcBcc]      = useState(false);
  const [showComposeContacts, setShowComposeContacts] = useState(false);
  const [isComposing,    setIsComposing]    = useState(false);
  const composeFileRef = useRef<HTMLInputElement>(null);
  const composeContactRef = useRef<HTMLDivElement>(null);

  // Reply with attachments support
  const [showReply,        setShowReply]        = useState(false);
  const [replyBody,        setReplyBody]        = useState('');
  const [replyCc,          setReplyCc]          = useState('');
  const [replyBcc,         setReplyBcc]         = useState('');
  const [showReplyCcBcc,   setShowReplyCcBcc]   = useState(false);
  const [replyAttachments, setReplyAttachments] = useState<File[]>([]);
  const [isSending,        setIsSending]        = useState(false);
  const replyFileRef = useRef<HTMLInputElement>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Signature & productivity
  const [emailSignature, setEmailSignature] = useState(() => loadEmailSignature());
  const [showEmailSettings, setShowEmailSettings] = useState(false);
  const autoDdtEnabled = organization?.settings?.autoDdtImportFromEmail ?? false;
  const lastAutoDdtSyncNotified = useRef<string | null>(null);

  useEffect(() => {
    setEmailSignature(preferences.emailSignature || '');
  }, [preferences.emailSignature]);

  const checkAutoDdtSyncNotification = useCallback(async () => {
    if (!autoDdtEnabled || !onToast) return;
    try {
      const status = await api.getEmailSyncStatus();
      const syncAt = status.lastSyncCompletedAt;
      if (!syncAt || syncAt === lastAutoDdtSyncNotified.current) return;
      const autoDdt = status.lastSyncResult?.autoDdt;
      if ((autoDdt?.created ?? 0) > 0) {
        notifyAutoDdtFromEmail(onToast, autoDdt);
        lastAutoDdtSyncNotified.current = syncAt;
      }
    } catch {
      // ignore polling errors
    }
  }, [autoDdtEnabled, onToast]);

  useEffect(() => {
    if (!autoDdtEnabled) return;
    checkAutoDdtSyncNotification();
    const id = setInterval(checkAutoDdtSyncNotification, 120000);
    return () => clearInterval(id);
  }, [autoDdtEnabled, checkAutoDdtSyncNotification]);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const isManualSyncRef = useRef(false);
  const followUpTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const loadRequestId = useRef(0);
  const selectRequestId = useRef(0);
  const documentsRef = useRef<EmailDocument[]>([]);
  const threadCache = useRef<Map<string, any>>(new Map());
  
  const categoryCache = useRef<Record<string, { emails: any[]; total: number; hasMore: boolean }>>({});
  const viewModeRef = useRef(viewMode);
  const debouncedSearchRef = useRef(debouncedSearch);
  viewModeRef.current = viewMode;
  debouncedSearchRef.current = debouncedSearch;
  documentsRef.current = documents;

  // IndexedDB: anteprima solo per vista Tutte (evita di sovrascrivere filtri Fornitori/Clienti)
  useEffect(() => {
    let cancelled = false;
    get('cached_emails').then((cached) => {
      if (cancelled || viewModeRef.current !== 'ALL') return;
      if (cached && cached.length > 0) {
        setEmails(cached.filter((e: any) => !e.isHidden));
      }
    }).catch(console.error);
    return () => { cancelled = true; };
  }, []);

  const saveToCache = (data: any[]) => {
    if (viewModeRef.current !== 'ALL' || debouncedSearchRef.current !== '') return;
    const visible = data.filter((e) => !e.isHidden);
    const lightweight = visible.slice(0, 500).map(e => ({
      ...e, 
      textBody: e.textBody?.slice(0, 500)
    }));
    set('cached_emails', lightweight).catch(console.error);
  };

  const loadFolders = useCallback(async () => {
    try {
      const [visible, all] = await Promise.all([
        api.getEmailFolders(false),
        api.getEmailFolders(true),
      ]);
      setFolders(visible);
      setAllFolders(all);
    } catch (e) {
      console.error('Load folders error:', e);
    }
  }, []);

  const loadEmails = useCallback(async (opts: {
    isBackgroundSync?: boolean;
    forceFull?: boolean;
    append?: boolean;
    offset?: number;
  } = {}) => {
    const { isBackgroundSync = false, forceFull = false, append = false, offset = 0 } = opts;
    const requestId = ++loadRequestId.current;
    const cacheKey = `${viewMode}-${debouncedSearch}`;

    if (!isBackgroundSync && !append) {
      const cached = !forceFull ? categoryCache.current[cacheKey] : undefined;
      if (cached) {
        setEmails(cached.emails);
        setEmailTotal(cached.total);
        setHasMore(cached.hasMore);
        setIsLoading(false);
      } else {
        setEmails([]);
        setEmailTotal(0);
        setHasMore(false);
        setIsLoading(true);
      }
    }
    if (append) setLoadingMore(true);
    if (!isBackgroundSync && !append) setError('');

    try {
      const result = await api.getEmails(
        undefined,
        debouncedSearch,
        {
          view: viewMode === 'RECEIVED_DOCUMENTS' ? undefined : viewMode,
          forceFull: forceFull && !append,
          paginated: true,
          limit: PAGE_SIZE,
          offset,
        }
      );
      if (requestId !== loadRequestId.current) return;

      const data = Array.isArray(result) ? result : result.emails;
      const total = Array.isArray(result) ? result.length : result.total;
      const more = Array.isArray(result) ? false : result.hasMore;

      if (append) {
        setEmails((prev) => {
          const merged = [...prev, ...data];
          categoryCache.current[cacheKey] = { emails: merged, total, hasMore: more };
          return merged;
        });
      } else {
        categoryCache.current[cacheKey] = { emails: data, total, hasMore: more };
        setEmails(data);
        if (viewMode === 'ALL' && debouncedSearch === '') saveToCache(data);
      }

      setEmailTotal(total);
      setHasMore(more);
      setSelectedEmail((prev) => {
        if (!prev) return prev;
        const all = append ? categoryCache.current[cacheKey]?.emails || data : data;
        const updated = all.find((e) => e.id === prev.id);
        return updated ? mergeEmailListRow(prev, updated) : prev;
      });
    } catch (e: any) {
      if (!isBackgroundSync && !append && !categoryCache.current[cacheKey]) {
        setError(e.message);
      }
    } finally {
      setIsLoading(false);
      setLoadingMore(false);
    }
  }, [viewMode, debouncedSearch]);

  const loadDocuments = useCallback(async (scope: 'received' | 'sent' = documentScope) => {
    if (documentsRef.current.length === 0) setIsLoading(true);
    setError('');
    try {
      const res = await api.getEmailDocuments({ limit: PAGE_SIZE, scope });
      setDocuments(res.documents);
      setDocTotal(res.total);
      setHasMore(res.hasMore);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }, [documentScope]);

  const loadOperationalStats = useCallback(() => {
    api.getEmailOperationalStats()
      .then(setOperationalStats)
      .catch(() => setOperationalStats({ toWork: 0, documents: 0, supplierFollowUps: 0 }));
  }, []);

  const loadMoreEmails = useCallback(() => {
    if (!hasMore || loadingMore || isLoading) return;
    loadEmails({ append: true, offset: emails.length, isBackgroundSync: true });
  }, [hasMore, loadingMore, isLoading, emails.length, loadEmails]);

  const ensureSuppliersLoaded = useCallback(async (): Promise<any[]> => {
    if (suppliersLoadedRef.current) {
      return new Promise((resolve) => {
        setSuppliers((current) => {
          resolve(current);
          return current;
        });
      });
    }
    if (suppliersLoadingRef.current) {
      await new Promise<void>((resolve) => {
        const wait = setInterval(() => {
          if (!suppliersLoadingRef.current) {
            clearInterval(wait);
            resolve();
          }
        }, 50);
      });
      return new Promise((resolve) => {
        setSuppliers((current) => {
          resolve(current);
          return current;
        });
      });
    }
    suppliersLoadingRef.current = true;
    try {
      const data = await api.getSupplierContacts();
      setSuppliers(data);
      suppliersLoadedRef.current = true;
      return data;
    } catch (e) {
      console.error('Load supplier contacts error:', e);
      return [];
    } finally {
      suppliersLoadingRef.current = false;
    }
  }, []);

  const scheduleDeepImapSync = useCallback(() => {
    const BATCH = 60;
    const ROUNDS = 10;
    for (let round = 1; round <= ROUNDS; round++) {
      setTimeout(() => {
        api.syncEmails(BATCH, 'INBOX', { offset: round * BATCH }).catch(() => {});
      }, 6000 + round * 15000);
    }
  }, []);

  const openLinkModal = async (type: 'supplier' | 'client' | 'order' | 'request' | 'shipment' | 'invoice' | 'documentLink') => {
    setLinkModalType(type);
    setLinkData([]);
    if (type === 'supplier') {
      const contactEmail = selectedEmail ? getReplyTarget(selectedEmail) : '';
      const currentSupplier = selectedEmail?.supplierId
        ? suppliers.find((s) => s.id === selectedEmail.supplierId) || selectedEmail.supplier
        : null;
      const shouldSaveEmail =
        !!contactEmail.includes('@') &&
        (!selectedEmail?.supplierId || !isEmailKnownForSupplier(currentSupplier, contactEmail));
      setSaveEmailOnLink(shouldSaveEmail);
    }
    try {
      if (type === 'supplier') setLinkData(await ensureSuppliersLoaded());
      if (type === 'client') setLinkData(await api.getClients());
      if (type === 'order') setLinkData(await api.getOrders());
      if (type === 'request') setLinkData(await api.getPurchaseRequests());
      if (type === 'shipment') setLinkData(await api.getShipments());
      if (type === 'invoice') setLinkData(await api.getSupplierInvoices());
      if (type === 'documentLink') {
        const [requests, orders, shipments, invoices] = await Promise.all([
          api.getPurchaseRequests(),
          api.getOrders(),
          api.getShipments(),
          api.getSupplierInvoices(),
        ]);
        setLinkData([...requests, ...orders, ...shipments, ...invoices]);
      }
    } catch (e) {
      console.error('Load link data error:', e);
    }
  };

  const refreshSupplierInState = useCallback((supplierId: string, emails: import('../inbox/supplierContacts').SupplierEmailEntry[]) => {
    setSuppliers((prev) => prev.map((s) => (s.id === supplierId ? { ...s, emails } : s)));
    setSelectedEmail((prev) => {
      if (!prev || prev.supplierId !== supplierId) return prev;
      return {
        ...prev,
        supplier: prev.supplier ? { ...prev.supplier, emails } : prev.supplier,
      };
    });
  }, []);

  const executeLink = async (itemId: string) => {
    if (!selectedEmail || !linkModalType) return;
    setIsLinking(true);
    try {
      const payload: any = {};
      if (linkModalType === 'supplier') {
        payload.supplierId = itemId;
        payload.saveContactEmail = saveEmailOnLink;
      }
      if (linkModalType === 'client') payload.clientId = itemId;
      if (linkModalType === 'order') payload.orderId = itemId;
      if (linkModalType === 'request') payload.purchaseRequestId = itemId;
      if (linkModalType === 'shipment') payload.shipmentId = itemId;
      if (linkModalType === 'invoice') payload.invoiceId = itemId;
      
      const updated = await api.updateEmail(selectedEmail.id, payload);
      setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
      setEmails(emails.map(e => e.id === updated.id ? updated : e));

      if (linkModalType === 'supplier' && saveEmailOnLink) {
        api.getSupplierEmails(itemId).then((emails) => refreshSupplierInState(itemId, emails)).catch(() => {});
      }
    } catch (e) {
      console.error('Linking error:', e);
      alert('Errore nel collegamento.');
    } finally {
      setIsLinking(false);
      setLinkModalType(null);
    }
  };

  const executeTask = async () => {
    if (!selectedEmail || !taskModalType || !taskTitle) return;
    setIsLinking(true);
    try {
      await api.createEmailTask(selectedEmail.id, {
        title: taskTitle,
        description: taskDesc,
        dueDate: taskDate || null
      });
      alert('Task/Scadenza creata con successo!');
      setTaskModalType(null);
      setTaskTitle('');
      setTaskDesc('');
      setTaskDate('');
      if (confirm('Vuoi segnare questa email come gestita?')) {
        await api.updateEmail(selectedEmail.id, { workflowStatus: 'HANDLED' });
        setSelectedEmail((prev) => prev ? mergeEmailListRow(prev, { ...prev, workflowStatus: 'HANDLED' }) : prev);
        loadOperationalStats();
      }
    } catch (e) {
      console.error('Task error:', e);
      alert('Errore nella creazione task.');
    } finally {
      setIsLinking(false);
    }
  };

  useEffect(() => {
    if (!selectedEmail?.id) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      return;
    }
    let cancelled = false;
    setSuggestionsLoading(true);
    api.getEmailSuggestions(selectedEmail.id)
      .then(async (sug) => {
        if (cancelled) return;
        const filtered = filterEmailSuggestions(sug, selectedEmail);
        const autoApply = getAutoApplySuggestions(filtered);
        let emailCtx = selectedEmail;
        for (const s of autoApply) {
          if (cancelled) return;
          if (s.type === 'LINK_SUPPLIER' && s.targetId && !emailCtx.supplierId) {
            const updated = await api.updateEmail(selectedEmail.id, { supplierId: s.targetId });
            emailCtx = updated;
            if (!cancelled) setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
          } else if (s.type === 'LINK_CLIENT' && s.targetId && !emailCtx.clientId) {
            const updated = await api.updateEmail(selectedEmail.id, { clientId: s.targetId });
            emailCtx = updated;
            if (!cancelled) setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
          }
        }
        const refreshed = autoApply.length
          ? await api.getEmailSuggestions(selectedEmail.id)
          : filtered;
        if (!cancelled) setSuggestions(filterEmailSuggestions(refreshed, emailCtx));
      })
      .catch(() => { if (!cancelled) setSuggestions([]); })
      .finally(() => { if (!cancelled) setSuggestionsLoading(false); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEmail?.id]);

  useEffect(() => {
    if (!selectedEmail) return;
    setSuggestions((prev) => filterEmailSuggestions(prev, selectedEmail));
  }, [selectedEmail?.supplierId, selectedEmail?.clientId, selectedEmail?.category]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (viewMode === 'RECEIVED_DOCUMENTS') {
      setEmails([]);
      loadDocuments();
      return;
    }
    const cacheKey = `${viewMode}-${debouncedSearch}`;
    const cached = categoryCache.current[cacheKey];
    if (cached) {
      setEmails(cached.emails);
      setEmailTotal(cached.total);
      setHasMore(cached.hasMore);
      loadEmails({ forceFull: true, isBackgroundSync: true });
    } else {
      setEmails([]);
      setEmailTotal(0);
      setHasMore(false);
      setIsLoading(true);
      loadEmails({ forceFull: true, isBackgroundSync: false });
    }
  }, [viewMode, debouncedSearch, documentScope, loadEmails, loadDocuments]);

  useEffect(() => {
    emailPrefetchKey.current = '';
  }, [viewMode, debouncedSearch]);

  useEffect(() => {
    if (viewMode === 'RECEIVED_DOCUMENTS' || isLoading || loadingMore || !hasMore || emails.length === 0) return;
    if (emails.length >= PAGE_SIZE * 3) {
      emailPrefetchKey.current = `${viewMode}-${debouncedSearch}`;
      return;
    }
    const key = `${viewMode}-${debouncedSearch}`;
    if (emailPrefetchKey.current === key && emails.length >= PAGE_SIZE * 2) return;
    const timer = setTimeout(() => loadMoreEmails(), 500);
    return () => clearTimeout(timer);
  }, [viewMode, debouncedSearch, isLoading, loadingMore, hasMore, emails.length, loadMoreEmails]);

  const reloadUnreadStats = useCallback(() => {
    api.getEmailUnreadStats().then(setUnreadStats).catch(console.error);
  }, []);

  useEffect(() => {
    loadFolders();
    reloadUnreadStats();
    loadOperationalStats();
  }, [loadFolders, reloadUnreadStats, loadOperationalStats]);

  const allClassifyOptions = useMemo(
    () => folders.filter((f) => f.slug !== 'Tutte'),
    [folders]
  );

  const totalUnread = useMemo(
    () => Object.values(unreadStats).reduce((sum, n) => sum + n, 0),
    [unreadStats]
  );

  const displayedEmails = useMemo(() => {
    let list = emails;
    if (viewMode === 'HIDDEN') {
      list = list.filter((e) => e.isHidden);
    } else {
      list = list.filter((e) => !e.isHidden);
    }
    if (viewMode === 'SUPPLIERS' || viewMode === 'CLIENTS' || viewMode === 'SENT') {
      list = list.filter((e) => emailMatchesOperationalView(e, viewMode));
    }
    if (!showUnreadOnly) return list;
    return list.filter((e) => !e.isRead);
  }, [emails, showUnreadOnly, viewMode]);

  const supplierContacts = useMemo(() => buildSupplierContacts(suppliers), [suppliers]);

  const filteredComposeContacts = useMemo(
    () => filterSupplierContacts(supplierContacts, composeTo),
    [supplierContacts, composeTo],
  );

  const openComposeModal = useCallback((prefill?: { to?: string; supplierId?: string; subject?: string; body?: string }) => {
    void ensureSuppliersLoaded();
    setComposeCc('');
    setComposeBcc('');
    setComposeFiles([]);
    if (prefill?.to) {
      setComposeTo(prefill.to);
      setComposeSupplierId(
        prefill.supplierId || findSupplierByEmail(suppliers, prefill.to)?.supplierId || '',
      );
    } else {
      setComposeTo('');
      setComposeSupplierId('');
      const linkedSupplier = selectedEmail?.supplier || suppliers.find((s) => s.id === selectedEmail?.supplierId);
      if (linkedSupplier) {
        const email = getPreferredSupplierEmail(linkedSupplier);
        if (email) {
          setComposeTo(email);
          setComposeSupplierId(linkedSupplier.id);
        }
      } else if (selectedEmail && resolveContactType(selectedEmail) === 'supplier') {
        const target = getReplyTarget(selectedEmail);
        if (target.includes('@')) {
          setComposeTo(target);
          setComposeSupplierId(findSupplierByEmail(suppliers, target)?.supplierId || '');
        }
      }
    }
    if (prefill?.subject !== undefined) setComposeSubject(prefill.subject);
    else if (!prefill) setComposeSubject('');
    if (prefill?.body !== undefined) setComposeBody(prefill.body);
    else if (!prefill) setComposeBody('');
    if (!prefill) setComposeOrderId('');
    setShowComposeContacts(false);
    setShowCompose(true);
  }, [selectedEmail, suppliers, ensureSuppliersLoaded]);

  const reloadFromDb = useCallback(async (forceFull = false) => {
    if (forceFull) {
      clearEmailCache();
      categoryCache.current = {};
    }
    await loadEmails({ isBackgroundSync: true, forceFull });
    reloadUnreadStats();
    loadOperationalStats();
  }, [loadEmails, reloadUnreadStats, loadOperationalStats]);

  const scheduleFollowUpReloads = useCallback(() => {
    followUpTimers.current.forEach(clearTimeout);
    followUpTimers.current = [
      setTimeout(() => { reloadFromDb(false); }, 5000),
    ];
  }, [reloadFromDb]);

  const triggerImapSync = useCallback((limit = 30, folder = 'INBOX', full = false) => {
    api.syncEmails(limit, folder).catch((err) => console.warn('IMAP sync:', err.message));
    if (full) {
      const sentFolders = ['[Gmail]/Sent Mail', '[Gmail]/Posta inviata', 'Sent', 'Posta inviata', 'Posta Inviata'];
      for (const f of sentFolders) {
        api.syncEmails(10, f).catch(() => {});
      }
      api.resyncAllAttachments().catch(() => {});
    }
    scheduleFollowUpReloads();
  }, [scheduleFollowUpReloads]);

  const reloadFromDbRef = useRef(reloadFromDb);
  const triggerImapSyncRef = useRef(triggerImapSync);
  reloadFromDbRef.current = reloadFromDb;
  triggerImapSyncRef.current = triggerImapSync;

  useEffect(() => {
    // Defer heavy reclassify/sync so initial UI load doesn't exhaust the DB pool
    const bootTimer = setTimeout(() => {
      api.reclassifyEmails(300).then((r) => {
        if (r.updated > 0) reloadFromDbRef.current(true);
      }).catch(() => {});
      triggerImapSyncRef.current(80);
      scheduleDeepImapSync();
      scheduleFollowUpReloads();
      setTimeout(() => reloadFromDbRef.current(false), 6 * 60 * 1000);
    }, 2000);

    reloadFromDbRef.current(false);

    const dbPoll = setInterval(() => reloadFromDbRef.current(false), 120000);
    const imapPoll = setInterval(() => triggerImapSyncRef.current(30), 180000);
    return () => {
      clearTimeout(bootTimer);
      clearInterval(dbPoll);
      clearInterval(imapPoll);
      followUpTimers.current.forEach(clearTimeout);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only polling
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        reloadFromDb(false);
        triggerImapSync(20);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reloadFromDb, triggerImapSync]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (composeContactRef.current && !composeContactRef.current.contains(e.target as Node))
        setShowComposeContacts(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleSync = async () => {
    if (isManualSyncRef.current) return;
    isManualSyncRef.current = true;
    setIsSyncing(true);
    setError('');
    try {
      triggerImapSync(80, 'INBOX', true);
      await api.reclassifyEmails(500);
      await reloadFromDb(true);

      const started = Date.now();
      while (Date.now() - started < 60000) {
        await new Promise((r) => setTimeout(r, 3000));
        await reloadFromDb(true);
        try {
          const status = await api.getEmailSyncStatus();
          if (!status.syncInProgress) break;
        } catch {
          break;
        }
      }
      await checkAutoDdtSyncNotification();
    } catch (e: any) {
      console.error(e);
      setError(e.message);
    } finally {
      isManualSyncRef.current = false;
      setIsSyncing(false);
    }
  };

  const handleSendEmail = async () => {
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      alert('Compilare tutti i campi obbligatori');
      return;
    }
    setIsComposing(true);
    try {
      const bodyWithSig = appendEmailSignature(composeBody, emailSignature);
      await api.sendEmail(composeTo, composeSubject, bodyWithSig, composeFiles, {
        cc: composeCc.trim() || undefined,
        bcc: composeBcc.trim() || undefined,
        orderId: composeOrderId || undefined,
        supplierId: composeSupplierId || findSupplierByEmail(suppliers, composeTo)?.supplierId,
      });
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setComposeCc('');
      setComposeBcc('');
      setComposeOrderId('');
      setComposeSupplierId('');
      setComposeFiles([]);
      setShowCompose(false);
      await loadEmails({ isBackgroundSync: true, forceFull: true });
    } catch (e: any) {
      alert('Errore: ' + e.message);
    } finally {
      setIsComposing(false);
    }
  };

  const handleReply = async () => {
    if (!selectedEmail || !replyBody.trim()) return;
    setIsSending(true);
    try {
      const bodyWithSig = appendEmailSignature(replyBody.trim(), emailSignature);
      await api.replyEmail(selectedEmail.id, bodyWithSig, replyAttachments, {
        cc: replyCc.trim() || undefined,
        bcc: replyBcc.trim() || undefined,
      });
      setReplyBody('');
      setReplyCc('');
      setReplyBcc('');
      setReplyAttachments([]);
      setShowReply(false);
      if (currentThread) {
        const updated = await api.getEmailThread(selectedEmail.id);
        setCurrentThread(updated);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setIsSending(false);
    }
  };

  const removeComposeFile = (index: number) => {
    setComposeFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeReplyFile = (index: number) => {
    setReplyAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const selectEmail = async (email: any) => {
    const requestId = ++selectRequestId.current;
    setShowReply(false);
    setReplyBody('');
    setReplyAttachments([]);
    setSuggestions([]);
    setSelectedEmail(email);

    const cached = threadCache.current.get(email.id);
    if (cached) {
      setCurrentThread(cached);
      setSelectedEmail(mergeEmailListRow(email, cached));
      setThreadLoading(false);
    } else {
      setCurrentThread(null);
      setThreadLoading(true);
    }

    try {
      const thread = await api.getEmailThread(email.id);
      if (requestId !== selectRequestId.current) return;
      threadCache.current.set(thread.id, thread);
      if (email.id !== thread.id) threadCache.current.set(email.id, thread);
      setCurrentThread(thread);
      setSelectedEmail((prev) => mergeEmailListRow(prev, thread));
    } catch (e: any) {
      if (requestId !== selectRequestId.current) return;
      console.error('Error loading thread:', e);
      if (!cached) setCurrentThread(email);
    } finally {
      if (requestId === selectRequestId.current) setThreadLoading(false);
    }

    if (!email.isRead) {
      api.updateEmail(email.id, { isRead: true }).then(() => {
        if (requestId !== selectRequestId.current) return;
        setEmails(prev => {
          const next = prev.map(e => e.id === email.id ? { ...e, isRead: true } : e);
          saveToCache(next);
          return next;
        });
        setSelectedEmail((prev) => (prev?.id === email.id ? { ...prev, isRead: true } : prev));
      });
    }
  };

  useEffect(() => {
    if (!initialEmailId) return;
    let cancelled = false;
    (async () => {
      try {
        const thread = await api.getEmailThread(initialEmailId);
        if (cancelled) return;
        await selectEmail(thread);
      } catch {
        if (!cancelled) await selectEmail({ id: initialEmailId, isRead: false });
      } finally {
        if (!cancelled) onNavigationConsumed?.();
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmailId]);

  useEffect(() => {
    if (!initialCompose) return;
    void ensureSuppliersLoaded().then((loaded) => {
      setComposeTo(initialCompose.to);
      setComposeSubject(initialCompose.subject);
      setComposeBody(initialCompose.body || '');
      setComposeOrderId(initialCompose.orderId || '');
      const match = findSupplierByEmail(loaded, initialCompose.to);
      setComposeSupplierId(match?.supplierId || '');
      setShowCompose(true);
      onNavigationConsumed?.();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCompose]);

  const pickComposeContact = (contact: SupplierContact) => {
    setComposeTo(contact.email);
    setComposeSupplierId(contact.supplierId);
    setShowComposeContacts(false);
  };

  const handleComposeToChange = (value: string) => {
    setComposeTo(value);
    setShowComposeContacts(true);
    void ensureSuppliersLoaded().then((loaded) => {
      const match = findSupplierByEmail(loaded, value);
      setComposeSupplierId(match?.supplierId || '');
    });
  };

  const toggleEmailSelection = (e: React.MouseEvent, email: any) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(email.id)) next.delete(email.id);
      else next.add(email.id);
      return next;
    });
  };

  const bulkMarkRead = async () => {
    if (selectedIds.size === 0) return;
    setBulkProcessing(true);
    try {
      await Promise.all([...selectedIds].map((id) => api.updateEmail(id, { isRead: true })));
      setEmails((prev) => prev.map((e) => (selectedIds.has(e.id) ? { ...e, isRead: true } : e)));
      setSelectedIds(new Set());
      setSelectionMode(false);
      reloadUnreadStats();
    } catch (e: any) {
      alert(e?.message || 'Errore aggiornamento');
    } finally {
      setBulkProcessing(false);
    }
  };

  const bulkArchive = async () => {
    if (selectedIds.size === 0) return;
    setBulkProcessing(true);
    try {
      await Promise.all([...selectedIds].map((id) => api.updateEmail(id, { workflowStatus: 'ARCHIVED' })));
      categoryCache.current = {};
      clearEmailCache();
      await loadEmails({ isBackgroundSync: true, forceFull: true });
      setSelectedIds(new Set());
      setSelectionMode(false);
      loadOperationalStats();
    } catch (e: any) {
      alert(e?.message || 'Errore archiviazione');
    } finally {
      setBulkProcessing(false);
    }
  };

  const hideEmails = async (ids: string[], unhide = false) => {
    if (ids.length === 0) return;
    setBulkProcessing(true);
    try {
      await Promise.all(ids.map((id) => api.updateEmail(id, { isHidden: !unhide })));
      categoryCache.current = {};
      clearEmailCache();
      setEmails((prev) => {
        const next = unhide
          ? prev.map((e) => (ids.includes(e.id) ? { ...e, isHidden: false } : e))
          : prev.filter((e) => !ids.includes(e.id));
        if (viewMode === 'ALL' && debouncedSearch === '') saveToCache(next);
        return next;
      });
      get('cached_emails').then((cached) => {
        if (!cached?.length) return;
        const next = unhide
          ? cached.map((e: any) => (ids.includes(e.id) ? { ...e, isHidden: false } : e))
          : cached.filter((e: any) => !ids.includes(e.id));
        set('cached_emails', next).catch(console.error);
      }).catch(() => {});
      if (selectedEmail && ids.includes(selectedEmail.id)) {
        setSelectedEmail(null);
      }
      await loadEmails({ forceFull: true });
      setSelectedIds(new Set());
      if (!unhide) setSelectionMode(false);
      loadOperationalStats();
      onToast?.(unhide ? 'Email ripristinata' : ids.length === 1 ? 'Email nascosta' : `${ids.length} email nascoste`, 'success');
    } catch (e: any) {
      onToast?.(e?.message || 'Errore aggiornamento', 'error');
    } finally {
      setBulkProcessing(false);
    }
  };

  const bulkHide = async () => {
    if (selectedIds.size === 0) return;
    await hideEmails([...selectedIds]);
  };

  const hideSelectedEmail = async () => {
    if (!selectedEmail) return;
    await hideEmails([selectedEmail.id]);
  };

  const unhideSelectedEmail = async () => {
    if (!selectedEmail) return;
    await hideEmails([selectedEmail.id], true);
  };

  const updateCategory = async (emailId: string, newCat: string) => {
    try {
      const workflowStatus = newCat === 'Archivio' ? 'ARCHIVED' : undefined;
      const updated = await api.updateEmail(emailId, {
        category: newCat,
        ...(workflowStatus ? { workflowStatus } : {}),
      });

      categoryCache.current = {};

      setEmails(prev => {
        const next = prev.map(e => e.id === emailId ? { ...e, ...updated } : e);
        const filtered = next;
        saveToCache(filtered);
        return filtered;
      });

      if (selectedEmail?.id === emailId) {
        setSelectedEmail((prev) => (prev ? mergeEmailListRow(prev, updated) : prev));
      }
      loadOperationalStats();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const updateWorkflowStatus = async (status: EmailWorkflowStatus) => {
    if (!selectedEmail) return;
    try {
      const updated = await api.updateEmail(selectedEmail.id, { workflowStatus: status });
      setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
      setEmails(prev => prev.map(e => e.id === updated.id ? { ...e, ...updated } : e));
      threadCache.current.delete(updated.id);
      loadOperationalStats();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const offerMarkHandled = useCallback(async () => {
    if (!selectedEmail) return;
    if (['HANDLED', 'ARCHIVED', 'IMPORTED'].includes(selectedEmail.workflowStatus)) return;
    if (confirm('Vuoi segnare questa email come gestita?')) {
      await updateWorkflowStatus('HANDLED');
    }
  }, [selectedEmail]);

  const visibleSuggestions = useMemo(
    () => filterEmailSuggestions(suggestions, selectedEmail),
    [suggestions, selectedEmail],
  );

  const primaryAction = useMemo(
    () => getPrimaryEmailAction(visibleSuggestions),
    [visibleSuggestions]
  );

  const secondarySuggestions = useMemo(
    () => getSecondarySuggestions(visibleSuggestions, primaryAction),
    [visibleSuggestions, primaryAction]
  );

  const activityEvents = useMemo(
    () => buildActivityTimeline(currentThread || selectedEmail),
    [currentThread, selectedEmail]
  );

  const linkedEntities = useMemo(
    () => (selectedEmail ? getLinkedEntities(currentThread || selectedEmail) : []),
    [currentThread, selectedEmail]
  );

  const linkedSupplier = useMemo(() => {
    if (!selectedEmail?.supplierId) return null;
    const fromList = suppliers.find((s) => s.id === selectedEmail.supplierId);
    const fromEmail = selectedEmail.supplier;
    if (fromList) {
      return fromEmail?.emails?.length ? { ...fromList, ...fromEmail, emails: fromEmail.emails } : fromList;
    }
    return fromEmail || null;
  }, [selectedEmail, suppliers]);

  const linkContactEmail = selectedEmail ? getReplyTarget(selectedEmail) : '';

  const applySuggestion = async (suggestion: EmailSuggestion, offerHandled = false) => {
    if (!selectedEmail) return;
    try {
      if (suggestion.type === 'LINK_SUPPLIER' && suggestion.targetId) {
        if (selectedEmail.supplierId) return;
        const updated = await api.updateEmail(selectedEmail.id, {
          supplierId: suggestion.targetId,
          saveContactEmail: true,
        });
        setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
        api.getSupplierEmails(suggestion.targetId).then((emails) => refreshSupplierInState(suggestion.targetId!, emails)).catch(() => {});
      } else if (suggestion.type === 'LINK_CLIENT' && suggestion.targetId) {
        const updated = await api.updateEmail(selectedEmail.id, { clientId: suggestion.targetId });
        setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
      } else if (suggestion.type === 'LINK_PURCHASE_REQUEST' && suggestion.targetId) {
        const updated = await api.updateEmail(selectedEmail.id, { purchaseRequestId: suggestion.targetId });
        setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
      } else if (suggestion.type === 'MARK_SUPPLIER_REPLY' && suggestion.targetId) {
        const updated = await api.markSupplierReply(selectedEmail.id, suggestion.targetId);
        setSelectedEmail((prev) => mergeEmailListRow(prev, updated));
        if (offerHandled) await offerMarkHandled();
      } else if (suggestion.type === 'CREATE_DDT_DRAFT' && suggestion.targetId) {
        const res = await api.importDdtFromDocument(suggestion.targetId);
        notifyDdtFromEmail(onToast, res);
        if (offerHandled) await offerMarkHandled();
      } else if (suggestion.type === 'CREATE_INVOICE_DRAFT' && suggestion.targetId) {
        await api.createInvoiceDraftFromDocument(suggestion.targetId);
        alert('Bozza fattura creata e collegata all\'allegato.');
        if (offerHandled) await offerMarkHandled();
      } else if (suggestion.type === 'CLASSIFY') {
        openLinkModal('supplier');
        return;
      } else if (suggestion.type === 'LINK_DDT') {
        openLinkModal('shipment');
        return;
      } else if (suggestion.type === 'LINK_INVOICE') {
        openLinkModal('invoice');
        return;
      } else if (suggestion.type === 'LINK_ORDER') {
        openLinkModal('order');
        return;
      } else if (suggestion.type === 'CREATE_TASK') {
        setTaskModalType('task');
        setTaskTitle(selectedEmail.subject ? `Follow-up: ${selectedEmail.subject}` : 'Task email');
        return;
      } else if (suggestion.type === 'SEND_FOLLOWUP') {
        setShowReply(true);
        setReplyBody('Buongiorno,\n\nLe scrivo per un gentile sollecito in merito alla nostra precedente comunicazione.\n\nResto in attesa di un Suo riscontro.\n\nCordiali saluti');
        return;
      }
      const sug = await api.getEmailSuggestions(selectedEmail.id);
      setSuggestions(sug);
      loadOperationalStats();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handlePrimaryAction = async () => {
    if (!primaryAction) return;
    const match = suggestions.find(
      (s) => s.type === primaryAction.action && (!primaryAction.targetId || s.targetId === primaryAction.targetId)
    );
    if (match) await applySuggestion(match, true);
  };

  const toggleReadStatus = async (e: React.MouseEvent, email: any) => {
    e.stopPropagation();
    const newStatus = !email.isRead;
    try {
      await api.updateEmail(email.id, { isRead: newStatus });
      setEmails(prev => {
        const next = prev.map(m => m.id === email.id ? { ...m, isRead: newStatus } : m);
        saveToCache(next);
        return next;
      });
      if (selectedEmail?.id === email.id) {
        setSelectedEmail((prev) => mergeEmailListRow(prev, { ...email, isRead: newStatus }));
      }
      reloadUnreadStats();
    } catch (err: any) {
      alert(err?.message || 'Errore');
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (showCompose || linkModalType || taskModalType || previewAttachment || showFolderManager || showFolderDrawer) return;

      const list = displayedEmails;
      const idx = list.findIndex((em) => em.id === selectedEmail?.id);

      switch (e.key) {
        case 'j':
          e.preventDefault();
          if (idx < list.length - 1) selectEmail(list[idx + 1]);
          break;
        case 'k':
          e.preventDefault();
          if (idx > 0) selectEmail(list[idx - 1]);
          break;
        case 'r':
          if (selectedEmail) {
            e.preventDefault();
            setShowReply(true);
            setTimeout(() => replyTextareaRef.current?.focus(), 50);
          }
          break;
        case 'c':
          e.preventDefault();
          openComposeModal();
          break;
        case 'e':
          if (selectedEmail) {
            e.preventDefault();
            updateWorkflowStatus('ARCHIVED');
          }
          break;
        case 'u':
          if (selectedEmail) {
            e.preventDefault();
            toggleReadStatus({ stopPropagation: () => {} } as React.MouseEvent, selectedEmail);
          }
          break;
        case 'Escape':
          if (showReply) setShowReply(false);
          else if (selectedEmail) {
            setSelectedEmail(null);
            setCurrentThread(null);
          }
          if (selectionMode) {
            setSelectionMode(false);
            setSelectedIds(new Set());
          }
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayedEmails, selectedEmail, showCompose, linkModalType, taskModalType, previewAttachment, showFolderManager, showFolderDrawer, selectionMode, showReply]);

  const linkSupplier = async (emailId: string, supplierId: string | null) => {
    try {
      const res = await api.updateEmail(emailId, { supplierId });
      setEmails(prev => {
        const next = prev.map(e => e.id === emailId ? res : e);
        saveToCache(next);
        return next;
      });
      if (selectedEmail?.id === emailId) setSelectedEmail((prev) => mergeEmailListRow(prev, res));
    } catch (e: any) {}
  };

  const selectView = (view: OperationalView) => {
    if (view === viewMode) return;
    loadRequestId.current += 1;
    setViewMode(view);
    setSelectedEmail(null);
    setShowFolderDrawer(false);
    setShowAdvancedEdit(false);
    emailPrefetchKey.current = '';
  };

  const filteredDocuments = useMemo(() => {
    if (documentTypeFilter === 'all') return documents;
    if (documentTypeFilter === 'other') {
      return documents.filter((d) => !d.detectedType || !['DDT', 'FATTURA', 'LISTINO', 'PREVENTIVO'].includes(d.detectedType.toUpperCase()));
    }
    return documents.filter((d) => (d.detectedType || '').toUpperCase() === documentTypeFilter);
  }, [documents, documentTypeFilter]);

  const currentViewLabel = useMemo(() => getViewLabel(viewMode), [viewMode]);

  const handleCreateFolder = async () => {
    if (!newFolderLabel.trim()) return;
    try {
      await api.createEmailFolder({ label: newFolderLabel.trim() });
      setNewFolderLabel('');
      await loadFolders();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleSaveFolderLabel = async (id: string) => {
    if (!editingFolderLabel.trim()) return;
    try {
      await api.updateEmailFolder(id, { label: editingFolderLabel.trim() });
      setEditingFolderId(null);
      await loadFolders();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleToggleFolderHidden = async (folder: EmailFolder) => {
    try {
      await api.updateEmailFolder(folder.id, { isHidden: !folder.isHidden });
      await loadFolders();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDeleteFolder = async (folder: EmailFolder) => {
    if (folder.isSystem) return;
    if (!confirm(`Eliminare la cartella "${folder.label}"? Le email verranno spostate in Da classificare.`)) return;
    try {
      await api.deleteEmailFolder(folder.id);
      await loadFolders();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleMoveFolder = async (index: number, direction: -1 | 1) => {
    const list = [...allFolders].sort((a, b) => a.sortOrder - b.sortOrder);
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= list.length) return;
    const reordered = [...list];
    const [item] = reordered.splice(index, 1);
    reordered.splice(newIndex, 0, item);
    try {
      await api.reorderEmailFolders(reordered.map((f) => ({ id: f.id })));
      await loadFolders();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const renderMainNav = (view: typeof MAIN_VIEWS[number]) => {
    const Icon = getFolderIcon(view.icon);
    const active = viewMode === view.id;
    let badge = 0;
    if (view.id === 'TO_WORK') badge = operationalStats.toWork;
    if (view.id === 'RECEIVED_DOCUMENTS') badge = operationalStats.documents;
    if (view.id === 'SUPPLIER_FOLLOWUPS') badge = operationalStats.supplierFollowUps;
    return (
      <button
        key={view.id}
        onClick={() => selectView(view.id)}
        className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-all min-h-[44px] ${active ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900 font-medium'}`}
      >
        <Icon size={16} className={active ? 'text-blue-600' : 'text-slate-400'} />
        <span className="flex-1 text-left">{view.label}</span>
        {badge > 0 && (
          <span className="ml-auto bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </button>
    );
  };

  const handleDocumentAction = async (doc: EmailDocument, actionId: string) => {
    try {
      if (actionId === 'create-ddt') {
        const res = await api.importDdtFromDocument(doc.id);
        notifyDdtFromEmail(onToast, res);
        loadDocuments();
      } else if (actionId === 'create-invoice') {
        await api.createInvoiceDraftFromDocument(doc.id);
        alert('Bozza fattura creata.');
        if (confirm('Vuoi segnare l\'email collegata come gestita?') && doc.emailMessage?.id) {
          await api.updateEmail(doc.emailMessage.id, { workflowStatus: 'HANDLED' });
        }
        loadDocuments();
      } else if (actionId === 'preview') {
        setPreviewAttachment(doc);
      } else if (actionId === 'archive') {
        if (doc.emailMessage?.id) {
          await api.updateEmail(doc.emailMessage.id, { workflowStatus: 'ARCHIVED' });
        }
        loadDocuments();
        loadOperationalStats();
      } else if (actionId === 'import-listino' || actionId === 'classify') {
        if (doc.emailMessage?.id) {
          selectEmail({
            ...doc.emailMessage,
            direction: doc.documentOrigin === 'SENT' ? 'OUT' : (doc.emailMessage.direction || 'IN'),
            isRead: true,
            hasAttachments: true,
            emailAttachments: [doc],
          });
        }
      }
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="flex bg-[#F5F7FA] h-full overflow-hidden text-slate-800">
      
      {/* ── SIDEBAR ──────────────────────────────── */}
      <aside className="w-56 lg:w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col z-10 shrink-0">
        <div className="p-5">
          <button 
            onClick={() => onNavigate && onNavigate('dashboard')}
            className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-6 text-sm font-semibold"
          >
            <ChevronLeft size={16} /> Torna all'App
          </button>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
              <Mail size={18} />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Communication Center</h2>
          </div>
          <p className="text-xs text-slate-500 font-medium ml-10">Inbox operativo showroom</p>
        </div>

        <div className="px-5 mb-4 flex gap-2">
          <button 
            onClick={() => openComposeModal()}
            className="flex-[2] flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-all"
          >
            <Plus size={15} />
            Nuova Email
          </button>
          <button 
            onClick={handleSync}
            disabled={isSyncing}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50"
            title="Sincronizza email ed allegati mancanti"
          >
            <RefreshCw size={15} className={isSyncing ? "animate-spin" : ""} />
            {isSyncing ? 'Attendere...' : 'Aggiorna tutto'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 space-y-0.5 hide-scrollbar pb-6">
          <div className="flex items-center justify-between mb-2 px-3 mt-2">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtri</div>
            <button
              onClick={() => setShowFolderManager(true)}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Gestisci cartelle"
            >
              <Settings size={14} />
            </button>
          </div>
          {MAIN_VIEWS.map(renderMainNav)}

          <div className="mt-4 px-1">
            <button
              onClick={() => setShowEmailSettings((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-700"
            >
              <span>Impostazioni email</span>
              <ChevronDown size={14} className={`transition-transform ${showEmailSettings ? 'rotate-180' : ''}`} />
            </button>
            {showEmailSettings && (
              <div className="px-2 pb-2 space-y-3">
                {canManageSettings && (
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-slate-700">Import automatico DDT da email</p>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          Gli allegati DDT in arrivo vengono letti e importati come DDT provvisori nel magazzino.
                        </p>
                      </div>
                      <SettingsToggle
                        enabled={autoDdtEnabled}
                        disabled={orgSaving}
                        onChange={async (enabled) => {
                          try {
                            const result = await updateOrganization({
                              settings: { autoDdtImportFromEmail: enabled },
                            });
                            notifyAutoDdtFromEmail(onToast, result.autoDdt);
                          } catch (e: any) {
                            onToast?.(e?.message || 'Errore salvataggio impostazione', 'error');
                          }
                        }}
                      />
                    </div>
                    {autoDdtEnabled && !integrations?.geminiKeysSet && (
                      <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-100 rounded-md px-2 py-1.5">
                        Richiede chiavi Gemini configurate in Impostazioni → Integrazioni.
                      </p>
                    )}
                  </div>
                )}
                <label className="block text-[11px] font-semibold text-slate-500">Firma (aggiunta automaticamente)</label>
                <textarea
                  value={emailSignature}
                  onChange={(e) => {
                    setEmailSignature(e.target.value);
                    updatePreferences({ emailSignature: e.target.value });
                  }}
                  rows={4}
                  placeholder="Nome, ruolo, telefono..."
                  className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-y"
                />
                {emailSignature.trim() && (
                  <p className="text-[10px] text-slate-400 whitespace-pre-wrap border-t border-slate-100 pt-2">
                    Anteprima: --{'\n'}{emailSignature.trim()}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ── LISTA EMAIL ────────────────────────────────────── */}
      <div className={`w-full md:w-80 lg:w-80 xl:w-96 bg-[#F8FAFC] border-r border-slate-200 flex flex-col shrink-0 transition-transform ${selectedEmail ? 'hidden md:flex' : 'flex'}`}>
        <div className="px-4 py-4 border-b border-slate-200 bg-white/50 backdrop-blur-md sticky top-0 z-10 shrink-0">

          <div className="lg:hidden flex items-center gap-2 mb-3">
            <button
              onClick={() => onNavigate && onNavigate('dashboard')}
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Torna all'App"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => setShowFolderDrawer(true)}
              className="flex-1 flex items-center justify-between bg-white border border-slate-200 rounded-lg py-2.5 px-3 text-sm font-bold text-slate-700 shadow-sm min-h-[44px]"
            >
              <span className="truncate">{currentViewLabel}</span>
              <ChevronDown size={16} className="text-slate-400 shrink-0 ml-2" />
            </button>
            <button
              onClick={() => openComposeModal()}
              className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Nuova Email"
            >
              <Plus size={20} />
            </button>
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className="p-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Aggiorna tutto"
            >
              <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="relative mb-2">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder='Cerca: parole, from:fornitore, subject:"ddt", has:attachment…'
              className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none shadow-sm transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search.trim() && (
              <p className="mt-1 text-[10px] text-slate-400 leading-snug">
                Filtri: <code className="text-slate-500">from:</code> <code className="text-slate-500">subject:</code> <code className="text-slate-500">fornitore:</code> <code className="text-slate-500">has:attachment</code> <code className="text-slate-500">has:ddt</code> <code className="text-slate-500">categoria:DDT</code> <code className="text-slate-500">dopo:2026-01-01</code>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowUnreadOnly((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                showUnreadOnly ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Non lette{totalUnread > 0 ? ` (${totalUnread})` : ''}
            </button>
            <button
              onClick={() => {
                setSelectionMode((v) => !v);
                setSelectedIds(new Set());
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 ${
                selectionMode ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckSquare size={12} /> Selezione
            </button>
          </div>
          {selectionMode && selectedIds.size > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 p-2 bg-indigo-50 border border-indigo-100 rounded-lg">
              <span className="text-xs font-bold text-indigo-700 w-full">{selectedIds.size} selezionate</span>
              <button
                onClick={bulkMarkRead}
                disabled={bulkProcessing}
                className="px-2 py-1 bg-white border border-indigo-200 text-indigo-700 rounded text-xs font-bold hover:bg-indigo-100 disabled:opacity-50"
              >
                Segna lette
              </button>
              <button
                onClick={bulkHide}
                disabled={bulkProcessing}
                className="px-2 py-1 bg-white border border-indigo-200 text-indigo-700 rounded text-xs font-bold hover:bg-indigo-100 disabled:opacity-50"
              >
                Nascondi
              </button>
              <button
                onClick={bulkArchive}
                disabled={bulkProcessing}
                className="px-2 py-1 bg-white border border-indigo-200 text-indigo-700 rounded text-xs font-bold hover:bg-indigo-100 disabled:opacity-50"
              >
                Archivia
              </button>
              <button
                onClick={() => { setSelectedIds(new Set()); setSelectionMode(false); }}
                className="px-2 py-1 text-slate-500 text-xs font-bold hover:underline"
              >
                Annulla
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 relative bg-[#F8FAFC] min-h-0">
          {error && (
            <div className="p-3 bg-red-50 border-b border-red-100 text-center text-red-600 text-xs font-semibold">
              Errore di aggiornamento: {error}
            </div>
          )}
          {viewMode === 'TO_WORK' && operationalStats.toWork > 0 && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 text-xs text-amber-900">
              <span className="font-bold">{operationalStats.toWork}</span> conversazioni da gestire
              {operationalStats.documents > 0 && (
                <> · <span className="font-bold">{operationalStats.documents}</span> documenti in sospeso</>
              )}
            </div>
          )}
          {isLoading && emails.length === 0 && viewMode !== 'RECEIVED_DOCUMENTS' ? (
            <div className="p-8 text-center text-slate-500 text-sm flex flex-col items-center">
              <RefreshCw size={24} className="animate-spin text-slate-300 mb-3" />
              Caricamento...
            </div>
          ) : viewMode === 'RECEIVED_DOCUMENTS' ? (
            <>
              <div className="px-4 py-2 border-b border-slate-200 bg-white flex gap-2">
                <button
                  onClick={() => setDocumentScope('received')}
                  className={`flex-1 px-3 py-2 text-xs font-bold rounded-lg min-h-[40px] ${documentScope === 'received' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}
                >
                  📥 Ricevuti
                </button>
                <button
                  onClick={() => setDocumentScope('sent')}
                  className={`flex-1 px-3 py-2 text-xs font-bold rounded-lg min-h-[40px] ${documentScope === 'sent' ? 'bg-violet-50 text-violet-800 border border-violet-200' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}
                >
                  📤 Inviati da te
                </button>
              </div>
              <div className="px-4 py-2 border-b border-slate-200 bg-white flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setDocumentTypeFilter(f.id)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md ${documentTypeFilter === f.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            {filteredDocuments.length === 0 && !error && !isLoading ? (
              <div className="p-12 text-center flex flex-col items-center">
                <FileText size={24} className="text-slate-400 mb-4" />
                <h3 className="text-base font-bold text-slate-700 mb-1">Nessun documento</h3>
                <p className="text-sm text-slate-500">
                  {documentScope === 'received'
                    ? 'Nessun allegato ricevuto da email esterne.'
                    : 'Nessun allegato inviato da te.'}
                </p>
              </div>
            ) : (
              <Virtuoso
                style={{ height: '100%' }}
                data={filteredDocuments}
                itemContent={(_index, doc) => (
                  <DocumentRow
                    key={doc.id}
                    doc={doc}
                    fmtDate={fmtDate}
                    onSelect={() => {
                      if (!doc.emailMessage) return;
                      selectEmail({
                        ...doc.emailMessage,
                        direction: doc.documentOrigin === 'SENT' ? 'OUT' : (doc.emailMessage.direction || 'IN'),
                        isRead: true,
                        hasAttachments: true,
                        emailAttachments: [doc],
                      });
                    }}
                    onAction={(actionId) => handleDocumentAction(doc, actionId)}
                  />
                )}
                components={{
                  Footer: () => (
                    <div className="p-3 text-center text-slate-400 text-xs">{filteredDocuments.length} di {docTotal} documenti</div>
                  ),
                }}
              />
            )}
            </>
          ) : displayedEmails.length === 0 && !error ? (
            <div className="p-12 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <InboxIcon size={24} className="text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-700 mb-1">
                {showUnreadOnly ? 'Nessuna email non letta' : viewMode === 'TO_WORK' ? 'Niente da gestire' : 'Nessuna conversazione'}
              </h3>
              <p className="text-sm text-slate-500">
                {showUnreadOnly ? 'Tutte le email in questo filtro sono state lette.' : viewMode === 'TO_WORK' ? 'Tutte le conversazioni sono aggiornate.' : 'Nessun messaggio in questo filtro.'}
              </p>
            </div>
          ) : (
            <Virtuoso
              style={{ height: '100%' }}
              data={displayedEmails}
              endReached={loadMoreEmails}
              itemContent={(_index, email) => (
                <ConversationRow
                  email={email}
                  isSelected={selectedEmail?.id === email.id}
                  onSelect={selectEmail}
                  onToggleRead={toggleReadStatus}
                  fmtDate={fmtDate}
                  selectionMode={selectionMode}
                  isChecked={selectedIds.has(email.id)}
                  onToggleSelect={toggleEmailSelection}
                />
              )}
              components={{
                Footer: () => loadingMore ? (
                  <div className="p-4 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
                    <RefreshCw size={14} className="animate-spin" /> Caricamento...
                  </div>
                ) : hasMore ? (
                  <button
                    type="button"
                    onClick={loadMoreEmails}
                    className="w-full p-3 text-center text-blue-600 hover:bg-blue-50 text-xs font-bold border-t border-slate-100 transition-colors"
                  >
                    Carica altre · {emails.length} di {emailTotal}
                  </button>
                ) : emails.length > 0 ? (
                  <div className="p-3 text-center text-slate-400 text-xs">{emails.length} conversazioni</div>
                ) : null,
              }}
            />
          )}
        </div>
      </div>

      {/* ── DETAIL VIEW ───────────────────────────────────────── */}
      <div className={`flex-1 flex flex-col bg-white min-w-0 shadow-[-10px_0_30px_rgba(0,0,0,0.03)] z-20 ${!selectedEmail ? 'hidden md:flex' : 'flex'}`}>
        {!selectedEmail ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50/50">
            <div className="w-24 h-24 mb-5 rounded-3xl bg-white shadow-sm flex items-center justify-center border border-slate-100">
              <Mail size={40} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Seleziona un'email</h3>
            <p className="text-slate-500 text-sm max-w-sm text-center">Scegli un messaggio per leggere la conversazione, rispondere o classificarla.</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col h-full overflow-hidden min-h-0">
            {/* Header compatto — non include il pannello operativo */}
            <div className="px-4 md:px-6 py-4 border-b border-slate-200 bg-white shrink-0 z-10">
              <div className="flex items-center gap-3 mb-4">
                <button 
                  onClick={() => setSelectedEmail(null)} 
                  className="md:hidden p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="flex justify-between items-start gap-4 flex-1 min-w-0">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-900 leading-tight truncate">
                    {selectedEmail.subject || '(Nessun oggetto)'}
                  </h2>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    {primaryAction && (
                      <button
                        onClick={handlePrimaryAction}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold transition-colors min-h-[44px] shadow-md"
                      >
                        {primaryAction.label}
                      </button>
                    )}
                    <button
                      onClick={() => setShowReply(!showReply)}
                      className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-bold transition-colors min-h-[44px] ${showReply ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                    >
                      <Reply size={16} /> Rispondi
                    </button>
                    <button
                      onClick={() => updateWorkflowStatus('HANDLED')}
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-bold text-emerald-700 hover:bg-emerald-50 min-h-[44px]"
                    >
                      <CheckSquare size={16} /> Segna gestita
                    </button>
                    <EmailMoreMenu
                      onLink={openLinkModal}
                      linkedSupplierId={selectedEmail?.supplierId}
                      onCreateDeadline={() => setTaskModalType('deadline')}
                      onChangeCategory={() => setShowAdvancedEdit(true)}
                      onArchive={() => updateWorkflowStatus('ARCHIVED')}
                      onHide={viewMode !== 'HIDDEN' ? hideSelectedEmail : undefined}
                      onUnhide={viewMode === 'HIDDEN' ? unhideSelectedEmail : undefined}
                      isHidden={viewMode === 'HIDDEN' || !!selectedEmail?.isHidden}
                      onResyncAttachments={async () => {
                        if (!selectedEmail) return;
                        try {
                          const res = await api.resyncAttachments(selectedEmail.id);
                          if (res.success && res.updatedEmail) {
                            setSelectedEmail((prev) => mergeEmailListRow(prev, res.updatedEmail));
                          }
                          alert('Allegati aggiornati.');
                        } catch (e: any) { alert(e.message); }
                      }}
                      onCreateTask={() => setTaskModalType('task')}
                      secondarySuggestions={secondarySuggestions}
                      onApplySuggestion={(s) => applySuggestion(s, true)}
                    />
                    <button
                      onClick={() => setShowMobileMenu(!showMobileMenu)}
                      className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <MoreVertical size={22} />
                    </button>
                  </div>
                </div>
                {showMobileMenu && (
                  <div className="md:hidden mt-3 p-2 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    {primaryAction && (
                      <button onClick={() => { handlePrimaryAction(); setShowMobileMenu(false); }} className="w-full text-left px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-white rounded-lg min-h-[44px]">
                        {primaryAction.label}
                      </button>
                    )}
                    <button onClick={() => { setShowReply(!showReply); setShowMobileMenu(false); }} className="w-full text-left px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white rounded-lg flex items-center gap-2 min-h-[44px]">
                      <Reply size={16} /> Rispondi
                    </button>
                    <button onClick={() => { updateWorkflowStatus('HANDLED'); setShowMobileMenu(false); }} className="w-full text-left px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-white rounded-lg flex items-center gap-2 min-h-[44px]">
                      <CheckSquare size={16} /> Segna gestita
                    </button>
                    {viewMode !== 'HIDDEN' ? (
                      <button onClick={() => { hideSelectedEmail(); setShowMobileMenu(false); }} className="w-full text-left px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white rounded-lg flex items-center gap-2 min-h-[44px]">
                        <EyeOff size={16} /> Nascondi dalla lista
                      </button>
                    ) : (
                      <button onClick={() => { unhideSelectedEmail(); setShowMobileMenu(false); }} className="w-full text-left px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white rounded-lg flex items-center gap-2 min-h-[44px]">
                        <Eye size={16} /> Ripristina in inbox
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Contact header — always visible context */}
              <div className="flex items-center gap-3 mt-2">
                <div
                  className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-bold ${getAvatarColor(selectedEmail)} shadow-sm overflow-hidden`}
                >
                  {getProfilePhoto(selectedEmail) ? (
                    <img src={getProfilePhoto(selectedEmail)} alt={getContactDisplayName(selectedEmail)} className="w-full h-full object-cover" />
                  ) : (
                    getAvatarInitials(selectedEmail)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-base font-bold text-slate-900">{getContactDisplayName(selectedEmail)}</p>
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200 font-semibold">
                      {getContactTypeLabel(resolveContactType(selectedEmail))}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded border border-amber-200 font-semibold">
                      {HUMAN_WORKFLOW_LABELS[selectedEmail.workflowStatus as EmailWorkflowStatus] || 'Da gestire'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedEmail.direction === 'OUT' ? (
                      <>Inviata a <span className="font-semibold">{getReplyTarget(selectedEmail)}</span></>
                    ) : (
                      <>Ricevuta da <span className="font-semibold">{getDisplayAddress(selectedEmail)}</span></>
                    )}
                    {' · '}{new Date(selectedEmail.date).toLocaleString('it-IT')}
                  </p>
                </div>
              </div>

              {/* Linked entities */}
              <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Collegamenti business</h4>
                <LinkedEntities entities={linkedEntities} compact />
              </div>

              {linkedSupplier && (
                <SupplierEmailPanel
                  supplier={linkedSupplier}
                  contactEmail={linkContactEmail}
                  onUpdated={refreshSupplierInState}
                  onToast={onToast}
                />
              )}

              {showAdvancedEdit && (
                <div className="mt-3 flex flex-wrap items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex items-center px-3">
                    <Tag size={14} className="text-slate-500 mr-2" />
                    <select 
                      className="bg-white text-xs font-bold text-slate-700 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer"
                      value={selectedEmail.category || 'Da classificare'}
                      onChange={e => updateCategory(selectedEmail.id, e.target.value)}
                    >
                      {allClassifyOptions.map(c => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center px-3">
                    <ClipboardList size={14} className="text-slate-500 mr-2" />
                    <select
                      className="bg-white text-xs font-bold text-slate-700 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer"
                      value={selectedEmail.workflowStatus || 'NEW'}
                      onChange={e => updateWorkflowStatus(e.target.value as EmailWorkflowStatus)}
                    >
                      {Object.entries(WORKFLOW_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Corpo email + pannello operativo affiancati */}
            <div className="flex flex-1 min-h-0 overflow-hidden relative">
              <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 hide-scrollbar bg-white min-w-0">
                <div className="max-w-4xl mx-auto">
                <EmailActionCard
                  primaryAction={primaryAction}
                  isLoading={suggestionsLoading}
                />
                {/* Message body — single message threads only */}
                {(!currentThread?.replies?.length) && (
                <div className="mb-8 pb-6 border-b border-slate-200">
                  {threadLoading && !selectedEmail.htmlBody && !selectedEmail.textBody?.trim() ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-slate-400 text-sm">
                      <RefreshCw size={16} className="animate-spin" />
                      Caricamento messaggio...
                    </div>
                  ) : (() => {
                    const { html, isHtml } = parseEmailBody(selectedEmail);
                    return (
                      <div
                        className={`text-sm text-slate-700 leading-relaxed ${
                          isHtml
                            ? 'prose prose-slate prose-sm max-w-none [&_img]:max-w-full [&_img]:h-auto [&_table]:border-collapse [&_table]:w-full [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:p-2 [&_th]:bg-slate-100'
                            : ''
                        }`}
                        dangerouslySetInnerHTML={{ __html: html }}
                      />
                    );
                  })()}
                </div>
                )}

                {/* ATTACHMENTS */}
                {threadLoading && selectedEmail.hasAttachments && !selectedEmail.emailAttachments?.length ? (
                  <div className="mb-8 py-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                    <RefreshCw size={14} className="animate-spin" /> Caricamento allegati...
                  </div>
                ) : selectedEmail.hasAttachments && selectedEmail.emailAttachments && selectedEmail.emailAttachments.length > 0 && (
                  <div className="mb-8">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                            <Paperclip size={16} className="text-slate-500" />
                            Allegati salvati ({selectedEmail.emailAttachments.length})
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${selectedEmail.direction === 'OUT' ? 'bg-violet-100 text-violet-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {selectedEmail.direction === 'OUT' ? '📤 Inviati da te' : '📥 Ricevuti'}
                            </span>
                          </h4>
                          <button 
                            className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                            onClick={async () => {
                              try {
                                alert('Recupero forzato allegati...');
                                const res = await api.resyncAttachments(selectedEmail.id);
                                if (res.success && res.updatedEmail) {
                                  setSelectedEmail((prev) => mergeEmailListRow(prev, res.updatedEmail));
                                  setEmails(emails.map(e => e.id === res.updatedEmail.id ? res.updatedEmail : e));
                                  alert('Allegati aggiornati con successo!');
                                }
                              } catch(e) {
                                alert('Errore nel recupero: ' + String(e));
                              }
                            }}
                          >
                            <RefreshCw size={12} /> Resync
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedEmail.emailAttachments.map((att: any, idx: number) => {
                            const fileUrl = att.fileUrl ? serverUtils.getAttachmentUrl(att.fileUrl) : '';
                            const isImage = att.mimeType?.startsWith('image/') || att.filename.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                            const canPreview = attachmentCanPreview(att);
                            const isPending = attachmentIsPending(att);
                            return (
                              <div key={idx} className="group flex items-start gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all">
                                {isPending ? (
                                  <div className="w-10 h-10 rounded shrink-0 bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                                    <RefreshCw size={16} className="animate-spin" />
                                  </div>
                                ) : isImage && fileUrl ? (
                                  <div onClick={() => canPreview && setPreviewAttachment(att)} className={`w-10 h-10 rounded shrink-0 bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 block ${canPreview ? 'cursor-pointer' : ''}`}>
                                    <img src={fileUrl} alt={att.filename} className="w-full h-full object-cover" />
                                  </div>
                                ) : (
                                  <div onClick={() => canPreview && setPreviewAttachment(att)} className={`w-10 h-10 rounded shrink-0 bg-blue-50 text-blue-500 flex items-center justify-center border border-blue-100 ${canPreview ? 'cursor-pointer' : ''}`}>
                                    <FileText size={20} />
                                  </div>
                                )}
                                <div onClick={() => canPreview && setPreviewAttachment(att)} className={`flex-1 min-w-0 flex flex-col justify-center h-full ${canPreview ? 'cursor-pointer hover:underline text-blue-600' : ''}`}>
                                  <span className={`text-xs font-bold ${canPreview ? 'text-blue-600' : 'text-slate-700'} truncate block`} title={att.filename}>
                                    {att.filename}
                                  </span>
                                  <span className="text-[10px] text-slate-400 block mt-0.5">
                                    {attachmentStatusLabel(att, selectedEmail.direction)}
                                    {att.fileSize ? ` · ${(att.fileSize / 1024 / 1024).toFixed(2)} MB` : ''}
                                  </span>
                                </div>
                                {fileUrl && !att.demoDocumentId ? (
                                <a 
                                  href={fileUrl} 
                                  download={att.filename}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={e => e.stopPropagation()}
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors shrink-0"
                                  title="Scarica allegato"
                                >
                                  <Download size={16} />
                                </a>
                                ) : canPreview ? (
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setPreviewAttachment(att); }}
                                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors shrink-0"
                                    title="Anteprima"
                                  >
                                    <Eye size={16} />
                                  </button>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                  </div>
                )}

                {/* THREAD — full conversation with sender context */}
                {!threadLoading && currentThread?.replies?.length > 0 && (
                  <div className="mb-8 bg-slate-50 rounded-xl border border-slate-200 p-4">
                    <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-3">
                      <Mail size={16} className="text-blue-600" />
                      Conversazione ({1 + (currentThread.replies?.length || 0)} messaggi)
                    </h4>
                    <div className="space-y-2">
                      {[currentThread, ...(currentThread.replies || [])].map((msg: any) => (
                        <div key={msg.id} className={`bg-white border rounded-lg p-3 text-xs ${msg.id === selectedEmail.id ? 'border-blue-300 ring-1 ring-blue-100' : 'border-slate-200'}`}>
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-slate-800">
                              {msg.direction === 'OUT' ? '📤 Tu' : `📧 ${msg.from?.split('<')[0].trim() || extractAddress(msg.from)}`}
                            </span>
                            <span className="text-slate-400">{fmtDate(msg.date)}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mb-1">
                            {msg.direction === 'OUT'
                              ? <>A: <span className="font-semibold">{extractAddress(msg.to || getReplyTarget(currentThread))}</span></>
                              : <>Da: <span className="font-semibold">{extractAddress(msg.from)}</span></>}
                          </p>
                          <div className="text-slate-600 text-[11px] leading-relaxed mt-1">
                            {(() => {
                              const { html, isHtml } = parseEmailBody(msg);
                              if (isHtml) {
                                return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
                              }
                              return msg.textBody?.slice(0, 500) || '(nessun testo)';
                            })()}
                          </div>
                          {msg.emailAttachments?.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                              {msg.emailAttachments.map((att: any, attIdx: number) => (
                                <span key={attIdx} className="flex items-center gap-1 px-2 py-1 bg-slate-50 border border-slate-200 text-slate-600 rounded-md text-[10px]">
                                  <Paperclip size={10} /> {att.filename}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Activity timeline */}
                <div className="mb-8 p-4 bg-white border border-slate-200 rounded-xl">
                  <h4 className="text-sm font-bold text-slate-700 mb-3">Cronologia attività</h4>
                  <ActivityTimeline events={activityEvents} loading={threadLoading} />
                </div>

                {/* REPLY EDITOR */}
                {showReply && (
                  <div className="mb-8 bg-white border border-slate-200 shadow-lg rounded-2xl overflow-hidden" id="reply-box">
                    <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Reply size={16} className="text-blue-600" />
                        Rispondi a: <span className="text-slate-500 font-normal">{getReplyTarget(selectedEmail)}</span>
                      </div>
                      <button onClick={() => setShowReply(false)} className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition-colors">
                        <X size={16} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReplyCcBcc(v => !v)}
                      className="px-5 pt-3 text-xs font-bold text-blue-600 hover:underline"
                    >
                      {showReplyCcBcc ? 'Nascondi CC/BCC' : 'Mostra CC/BCC'}
                    </button>
                    {showReplyCcBcc && (
                      <div className="px-5 pb-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1">CC</label>
                          <input
                            type="text"
                            value={replyCc}
                            onChange={e => setReplyCc(e.target.value)}
                            placeholder="email1@..., email2@..."
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1">BCC</label>
                          <input
                            type="text"
                            value={replyBcc}
                            onChange={e => setReplyBcc(e.target.value)}
                            placeholder="email1@..., email2@..."
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    )}
                    <div className="px-5 pb-2 flex justify-end">
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const snippet = EMAIL_SNIPPETS.find(s => s.id === e.target.value);
                          if (snippet) setReplyBody(prev => insertSnippetText(prev, snippet.body));
                          e.target.value = '';
                        }}
                        className="text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 bg-white"
                      >
                        <option value="">Inserisci snippet...</option>
                        {EMAIL_SNIPPETS.map(s => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      ref={replyTextareaRef}
                      value={replyBody}
                      onChange={e => setReplyBody(e.target.value)}
                      placeholder="Scrivi il tuo messaggio..."
                      rows={6}
                      className="w-full p-5 text-sm text-slate-800 resize-y focus:outline-none placeholder:text-slate-400 leading-relaxed"
                      autoFocus
                    />
                    {replyAttachments.length > 0 && (
                      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50">
                        <div className="text-xs font-bold text-slate-700 mb-2">Allegati ({replyAttachments.length})</div>
                        <div className="flex flex-wrap gap-2">
                          {replyAttachments.map((file, i) => (
                            <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs">
                              <Paperclip size={12} className="text-slate-500" />
                              <span className="truncate max-w-[200px] text-slate-700">{file.name}</span>
                              <button onClick={() => removeReplyFile(i)} className="text-slate-400 hover:text-red-500">
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="bg-slate-50 border-t border-slate-200 px-5 py-4 flex justify-between items-center gap-2">
                      <button
                        onClick={() => replyFileRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 text-slate-700 text-sm font-semibold hover:bg-white border border-slate-200 rounded-lg"
                      >
                        <Upload size={16} /> Allega File
                      </button>
                      <input
                        ref={replyFileRef}
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png,.gif,.txt,.csv"
                        onChange={e => setReplyAttachments(prev => [...prev, ...(e.target.files ? Array.from(e.target.files) : [])])}
                        className="hidden"
                      />
                      <button
                        onClick={handleReply}
                        disabled={isSending || !replyBody.trim()}
                        className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-bold rounded-xl ml-auto"
                      >
                        {isSending ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                        {isSending ? 'Invio...' : 'Invia'}
                      </button>
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── COMPOSE MODAL ───────────────────────────────────── */}
      {showCompose && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Nuova Email</h3>
              <button onClick={() => setShowCompose(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="relative" ref={composeContactRef}>
                <label className="block text-sm font-bold text-slate-700 mb-2">A: *</label>
                <input
                  type="text"
                  placeholder="Cerca fornitore per nome o email..."
                  value={composeTo}
                  onChange={(e) => handleComposeToChange(e.target.value)}
                  onFocus={() => { void ensureSuppliersLoaded().then(() => setShowComposeContacts(true)); }}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
                {composeSupplierId && (
                  <p className="text-xs text-amber-700 font-semibold mt-1 flex items-center gap-1">
                    <Briefcase size={12} /> Fornitore riconosciuto
                  </p>
                )}
                {showComposeContacts && filteredComposeContacts.length > 0 && (
                  <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {filteredComposeContacts.map((contact) => (
                      <button
                        key={`${contact.supplierId}-${contact.email}`}
                        type="button"
                        onClick={() => pickComposeContact(contact)}
                        className="w-full text-left px-4 py-2.5 hover:bg-amber-50 border-b border-slate-100 last:border-b-0"
                      >
                        <div className="text-sm font-bold text-slate-800">{contact.name}</div>
                        <div className="text-xs text-slate-500">
                          {contact.email}
                          {contact.emailType === 'agent' ? ' · Agente' : ' · Ordini'}
                          {contact.category ? ` · ${contact.category}` : ''}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowCcBcc(v => !v)}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                {showCcBcc ? 'Nascondi CC/BCC' : 'Mostra CC/BCC'}
              </button>
              {showCcBcc && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">CC:</label>
                    <input
                      type="text"
                      placeholder="email1@..., email2@..."
                      value={composeCc}
                      onChange={e => setComposeCc(e.target.value)}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">BCC:</label>
                    <input
                      type="text"
                      placeholder="email1@..., email2@..."
                      value={composeBcc}
                      onChange={e => setComposeBcc(e.target.value)}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Oggetto: *</label>
                <input 
                  type="text"
                  placeholder="Oggetto del messaggio"
                  value={composeSubject}
                  onChange={e => setComposeSubject(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-bold text-slate-700">Messaggio: *</label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const snippet = EMAIL_SNIPPETS.find(s => s.id === e.target.value);
                      if (snippet) setComposeBody(prev => insertSnippetText(prev, snippet.body));
                      e.target.value = '';
                    }}
                    className="text-xs border border-slate-200 rounded-lg px-2 py-1 text-slate-600 bg-white"
                  >
                    <option value="">Inserisci snippet...</option>
                    {EMAIL_SNIPPETS.map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  placeholder="Scrivi il tuo messaggio..."
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  rows={8}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-y"
                />
                {emailSignature.trim() && (
                  <p className="text-[11px] text-slate-400 mt-1">La firma verrà aggiunta automaticamente in invio.</p>
                )}
              </div>

              {composeFiles.length > 0 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-xs font-bold text-slate-700 mb-2">Allegati ({composeFiles.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {composeFiles.map((file, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs">
                        <Paperclip size={12} className="text-slate-500" />
                        <span className="truncate max-w-[150px] text-slate-700">{file.name}</span>
                        <button onClick={() => removeComposeFile(i)} className="text-slate-400 hover:text-red-500">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 px-6 py-4 bg-slate-50 flex justify-between items-center gap-3">
              <button
                onClick={() => composeFileRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 text-sm font-semibold hover:bg-white border border-slate-200 rounded-lg transition-colors"
              >
                <Upload size={16} /> Allega File
              </button>
              <input 
                ref={composeFileRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png,.gif,.txt,.csv"
                onChange={e => setComposeFiles(prev => [...prev, ...(e.target.files ? Array.from(e.target.files) : [])])}
                className="hidden"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCompose(false)}
                  className="px-6 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Annulla
                </button>
                <button
                  onClick={handleSendEmail}
                  disabled={isComposing || !composeTo.trim() || !composeSubject.trim() || !composeBody.trim()}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-bold rounded-lg shadow-md transition-all"
                >
                  {isComposing ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                  {isComposing ? 'Invio...' : 'Invia Email'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Link Modal */}
      {linkModalType && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-6 py-4 flex justify-between items-center bg-slate-50 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                {linkModalType === 'supplier' && <Briefcase size={18} className="text-blue-600" />}
                {linkModalType === 'client' && <Users size={18} className="text-sky-600" />}
                {linkModalType === 'order' && <ShoppingCart size={18} className="text-emerald-600" />}
                {linkModalType === 'request' && <FileText size={18} className="text-violet-600" />}
                {linkModalType === 'shipment' && <Truck size={18} className="text-amber-600" />}
                {linkModalType === 'invoice' && <CreditCard size={18} className="text-rose-600" />}
                {linkModalType === 'supplier' && selectedEmail?.supplierId
                  ? 'Cambia fornitore'
                  : linkModalType === 'supplier'
                    ? 'Collega a fornitore'
                    : linkModalType === 'client'
                      ? 'Collega a cliente'
                      : linkModalType === 'order'
                        ? 'Collega a ordine cliente'
                        : linkModalType === 'request'
                          ? 'Collega a richiesta acquisto'
                          : linkModalType === 'shipment'
                            ? 'Collega a DDT'
                            : 'Collega a fattura'}
              </h3>
              <button onClick={() => setLinkModalType(null)} className="text-slate-400 hover:text-slate-600 bg-white p-1 rounded-md shadow-sm border border-slate-200">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-white">
              {linkModalType === 'supplier' && selectedEmail?.supplierId && linkedSupplier && (
                <p className="mb-4 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-100 text-sm text-emerald-800">
                  Già collegata a <span className="font-bold">{linkedSupplier.name}</span>
                </p>
              )}
              {linkModalType === 'supplier' &&
                linkContactEmail.includes('@') &&
                !(selectedEmail?.supplierId && isEmailKnownForSupplier(linkedSupplier, linkContactEmail)) && (
                <label className="flex items-start gap-3 p-3 mb-4 rounded-xl border border-blue-100 bg-blue-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveEmailOnLink}
                    onChange={(e) => setSaveEmailOnLink(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span className="text-sm text-slate-700">
                    <span className="font-bold block text-slate-900">
                      {selectedEmail?.supplierId ? 'Salva email nel fornitore' : 'Salva anche l&apos;email al fornitore'}
                    </span>
                    Aggiungi <span className="font-semibold text-blue-800">{linkContactEmail}</span> alle email del fornitore selezionato
                    {linkData.some((s) => isEmailKnownForSupplier(s, linkContactEmail)) && (
                      <span className="block text-xs text-slate-500 mt-1">Questo indirizzo è già noto per altri fornitori.</span>
                    )}
                  </span>
                </label>
              )}
              {linkData.length === 0 ? (
                <div className="text-center text-slate-500 py-8 text-sm">Nessun dato trovato per '{linkModalType}'.</div>
              ) : (
                <div className="space-y-2">
                  {linkData.map(item => (
                    <button
                      key={item.id}
                      onClick={() => executeLink(item.id)}
                      disabled={isLinking}
                      className="w-full text-left p-3 border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors flex justify-between items-center gap-4"
                    >
                      <div className="flex-1">
                        {linkModalType === 'supplier' && (
                          <>
                            <div className="font-bold text-sm text-slate-800">{item.name}</div>
                            {(item.orderEmail || item.agentEmail || item.emails?.length) && (
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {[item.orderEmail, item.agentEmail, ...(item.emails || []).map((e: { email: string }) => e.email)]
                                  .filter(Boolean)
                                  .slice(0, 3)
                                  .join(' · ')}
                                {(item.emails?.length || 0) + (item.orderEmail ? 1 : 0) + (item.agentEmail ? 1 : 0) > 3 ? ' …' : ''}
                              </div>
                            )}
                          </>
                        )}
                        {linkModalType === 'client' && <div className="font-bold text-sm text-slate-800">{item.name} {item.surname || ''}</div>}
                        {linkModalType === 'order' && <div className="font-bold text-sm text-slate-800">Ordine #{item.orderNumber} - {item.clientName}</div>}
                        {linkModalType === 'request' && <div className="font-bold text-sm text-slate-800">Richiesta {item.internalId}</div>}
                        {linkModalType === 'shipment' && <div className="font-bold text-sm text-slate-800">DDT n. {item.documentNumber} ({item.supplier})</div>}
                        {linkModalType === 'invoice' && <div className="font-bold text-sm text-slate-800">Fattura {item.invoiceNumber} - €{item.amount}</div>}
                      </div>
                      <div className="text-blue-600 font-bold text-xs bg-white border border-blue-200 px-3 py-1.5 rounded shadow-sm">
                        {isLinking ? 'Attendere...' : 'Collega'}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center gap-3">
              {linkModalType === 'supplier' && onNavigate ? (
                <button
                  type="button"
                  onClick={() => { setLinkModalType(null); onNavigate('suppliers'); }}
                  className="text-sm font-bold text-blue-600 hover:text-blue-800"
                >
                  Gestisci anagrafica fornitori →
                </button>
              ) : <span />}
              <button 
                onClick={() => setLinkModalType(null)}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 bg-white border border-slate-300 rounded-xl transition-colors shadow-sm"
              >
                Annulla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Modal */}
      {taskModalType && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 flex justify-between items-center bg-slate-50 border-b border-slate-100 shrink-0">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                {taskModalType === 'task' ? <CheckSquare size={18} className="text-blue-600" /> : <AlertTriangle size={18} className="text-amber-600" />}
                {taskModalType === 'task' ? 'Crea Task' : 'Crea Scadenza'} da Email
              </h3>
              <button onClick={() => setTaskModalType(null)} className="text-slate-400 hover:text-slate-600 bg-white p-1 rounded-md shadow-sm border border-slate-200">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-4 overflow-y-auto">
              {selectedEmail?.emailAttachments?.length > 0 && (
                <EmailAttachmentsPreviewPanel
                  attachments={selectedEmail.emailAttachments}
                  direction={selectedEmail.direction}
                  onPreview={setPreviewAttachment}
                  compact
                />
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Titolo {taskModalType === 'task' ? 'Task' : 'Scadenza'} *</label>
                <input 
                  type="text" 
                  value={taskTitle} 
                  onChange={e => setTaskTitle(e.target.value)} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  placeholder="Es. Richiesta info"
                />
              </div>
              {taskModalType === 'deadline' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data Scadenza *</label>
                  <input 
                    type="date" 
                    value={taskDate} 
                    onChange={e => setTaskDate(e.target.value)} 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Note (opzionale)</label>
                <textarea 
                  value={taskDesc} 
                  onChange={e => setTaskDesc(e.target.value)} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none" 
                  placeholder="Dettagli..."
                />
              </div>
            </div>
            
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
              <button 
                onClick={() => setTaskModalType(null)}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 bg-white border border-slate-300 rounded-xl transition-colors shadow-sm"
              >
                Annulla
              </button>
              <button 
                onClick={executeTask}
                disabled={!taskTitle || (taskModalType === 'deadline' && !taskDate) || isLinking}
                className="px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors shadow-sm"
              >
                {isLinking ? 'Salvataggio...' : 'Crea'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Folder drawer (mobile) */}
      {showFolderDrawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowFolderDrawer(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[70vh] overflow-y-auto p-4 pb-8 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900">Viste</h3>
              <button onClick={() => setShowFolderDrawer(false)} className="p-2 text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>
            {MAIN_VIEWS.map((view) => {
              const Icon = getFolderIcon(view.icon);
              const active = viewMode === view.id;
              let badge = 0;
              if (view.id === 'TO_WORK') badge = operationalStats.toWork;
              if (view.id === 'RECEIVED_DOCUMENTS') badge = operationalStats.documents;
              return (
                <button
                  key={view.id}
                  onClick={() => { selectView(view.id); setShowFolderDrawer(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl mb-1 min-h-[44px] ${active ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-slate-50 text-slate-700'}`}
                >
                  <Icon size={18} />
                  <span className="flex-1 text-left">{view.label}</span>
                  {badge > 0 && (
                    <span className="bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{badge}</span>
                  )}
                </button>
              );
            })}
            <button
              onClick={() => { setShowFolderDrawer(false); setShowFolderManager(true); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl mt-2 text-slate-600 hover:bg-slate-50 min-h-[44px]"
            >
              <Settings size={18} /> Gestisci cartelle
            </button>
          </div>
        </div>
      )}

      {/* Folder manager modal */}
      {showFolderManager && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Gestisci cartelle</h3>
              <button onClick={() => setShowFolderManager(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <X size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
              {[...allFolders].sort((a, b) => a.sortOrder - b.sortOrder).map((folder, index) => {
                const Icon = getFolderIcon(folder.icon);
                return (
                  <div key={folder.id} className={`flex items-center gap-2 p-3 border rounded-xl ${folder.isHidden ? 'opacity-50 bg-slate-50' : 'bg-white border-slate-200'}`}>
                    <GripVertical size={16} className="text-slate-300 shrink-0" />
                    <Icon size={16} className="text-slate-500 shrink-0" />
                    {editingFolderId === folder.id ? (
                      <input
                        value={editingFolderLabel}
                        onChange={(e) => setEditingFolderLabel(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveFolderLabel(folder.id)}
                        className="flex-1 px-2 py-1 border border-slate-300 rounded text-sm"
                        autoFocus
                      />
                    ) : (
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-semibold text-slate-800 truncate block">{folder.label}</span>
                        {folder.autoRuleHint && (
                          <span className="text-[10px] text-slate-500 block mt-0.5 truncate">
                            Regola: {folder.autoRuleHint}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => handleMoveFolder(index, -1)} disabled={index === 0} className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 min-h-[36px] min-w-[36px]">↑</button>
                      <button onClick={() => handleMoveFolder(index, 1)} disabled={index === allFolders.length - 1} className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30 min-h-[36px] min-w-[36px]">↓</button>
                      {editingFolderId === folder.id ? (
                        <button onClick={() => handleSaveFolderLabel(folder.id)} className="px-2 py-1 text-xs font-bold text-blue-600">Salva</button>
                      ) : (
                        <button onClick={() => { setEditingFolderId(folder.id); setEditingFolderLabel(folder.label); }} className="p-1.5 text-slate-400 hover:text-blue-600 min-h-[36px] min-w-[36px]">
                          <FileText size={14} />
                        </button>
                      )}
                      <button onClick={() => handleToggleFolderHidden(folder)} className="p-1.5 text-slate-400 hover:text-slate-700 min-h-[36px] min-w-[36px]" title={folder.isHidden ? 'Mostra' : 'Nascondi'}>
                        {folder.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      {!folder.isSystem && (
                        <button onClick={() => handleDeleteFolder(folder)} className="p-1.5 text-slate-400 hover:text-red-600 min-h-[36px] min-w-[36px]">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex gap-2">
              <input
                type="text"
                placeholder="Nome nuova cartella..."
                value={newFolderLabel}
                onChange={(e) => setNewFolderLabel(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <button onClick={handleCreateFolder} className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 min-h-[44px]">
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW ATTACHMENT MODAL */}
      {previewAttachment && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 sm:p-8">
          <div className="bg-white w-full max-w-6xl h-full max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                  {previewAttachment.mimeType?.startsWith('image/') || previewAttachment.filename.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                    <img src={serverUtils.getAttachmentUrl(previewAttachment.fileUrl)} alt="thumb" className="w-full h-full object-cover rounded-lg" />
                  ) : <FileText size={20} />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{previewAttachment.filename}</h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {previewAttachment.fileSize ? `${(previewAttachment.fileSize / 1024 / 1024).toFixed(2)} MB` : ''}
                    {(previewAttachment.documentOrigin === 'SENT' || selectedEmail?.direction === 'OUT') && (
                      <span className="ml-2 text-violet-600 font-bold">· Inviato da te</span>
                    )}
                    {(previewAttachment.documentOrigin === 'RECEIVED' || (selectedEmail?.direction === 'IN' && !previewAttachment.documentOrigin)) && (
                      <span className="ml-2 text-emerald-600 font-bold">· Ricevuto via email</span>
                    )}
                    {previewAttachment.senderLabel && (
                      <span className="block text-slate-600 mt-0.5">{previewAttachment.senderLabel}</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {previewAttachment?.id && (
                  <DocumentActionButtons
                    detectedType={previewAttachment.detectedType}
                    documentStatus={previewAttachment.documentStatus}
                    isSent={previewAttachment.documentOrigin === 'SENT' || selectedEmail?.direction === 'OUT'}
                    onAction={async (actionId) => {
                      if (actionId === 'preview') return;
                      const doc = previewAttachment as EmailDocument;
                      await handleDocumentAction(doc, actionId);
                      if (['create-ddt', 'create-invoice', 'archive'].includes(actionId)) {
                        setPreviewAttachment(null);
                      }
                    }}
                  />
                )}
                <div className="w-px h-6 bg-slate-300 mx-1"></div>
                {!(IS_WEBSITE_DEMO && (previewAttachment as { demoDocumentId?: string }).demoDocumentId) && previewAttachment.fileUrl && (
                <a 
                  href={serverUtils.getAttachmentUrl(previewAttachment.fileUrl)} 
                  download={previewAttachment.filename}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                  title="Scarica"
                >
                  <Download size={16} />
                </a>
                )}
                <button 
                  onClick={() => setPreviewAttachment(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-red-600 transition-colors ml-1"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            {/* Content Area */}
            <div className="flex-1 overflow-auto bg-slate-100/50 p-6 flex flex-col">
              {(() => {
                const demoDocId = (previewAttachment as { demoDocumentId?: string }).demoDocumentId;
                const demoDoc = IS_WEBSITE_DEMO && demoDocId ? getDemoSupplierDocument(demoDocId) : undefined;

                if (demoDoc) {
                  return (
                    <div className="flex-1 flex justify-center py-2">
                      <SupplierDocumentPreview document={demoDoc} />
                    </div>
                  );
                }

                const fileUrl = previewAttachment.fileUrl ? serverUtils.getAttachmentUrl(previewAttachment.fileUrl) : '';
                const isImage = previewAttachment.mimeType?.startsWith('image/') || previewAttachment.filename.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                const isPdf = previewAttachment.mimeType === 'application/pdf' || previewAttachment.filename.match(/\.pdf$/i);

                if (isImage) {
                  return (
                    <div className="flex-1 flex items-center justify-center">
                      <img src={fileUrl} alt={previewAttachment.filename} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm border border-slate-200 bg-white" />
                    </div>
                  );
                } else if (isPdf) {
                  return (
                    <iframe src={fileUrl} title={previewAttachment.filename} className="w-full flex-1 rounded-xl border border-slate-200 shadow-sm bg-white" />
                  );
                } else {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center text-center">
                      <div className="w-20 h-20 mb-4 rounded-2xl bg-white shadow-sm flex items-center justify-center border border-slate-200 text-slate-400">
                        <FileText size={40} />
                      </div>
                      <h3 className="text-lg font-bold text-slate-800 mb-2">Anteprima non disponibile</h3>
                      <p className="text-sm text-slate-500 mb-6 max-w-sm">Questa tipologia di file non può essere visualizzata direttamente nel browser. Scarica il file per aprirlo.</p>
                      <a 
                        href={fileUrl} 
                        download={previewAttachment.filename}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2"
                      >
                        <Download size={18} />
                        Scarica File
                      </a>
                    </div>
                  );
                }
              })()}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
