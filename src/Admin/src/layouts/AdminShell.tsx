import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { apiJson, clearToken } from '../../../Shared/utils/api';
import type { NotificationItem } from '../../../Shared/types';
import '../styles/admin-layout.css';

import { AdminLayout } from './AdminLayout';
import { useAdminPermissions } from '../hooks/useAdminPermissions';
import {
  defaultOpenGroups,
  groupOfTab,
  NAV,
  NAV_GROUPS,
  TAB_META,
  TAB_MODULE,
  type Tab,
} from '../guards/adminPermissionGuard';
import {
  apiErr,
  fmtMoney,
  foldVietnamese,
  orderGroupValueForStatus,
  ORDER_STATUS_GROUPS,
  PAGE_SIZE,
  paginate,
  PROMO_STATUS_LABELS,
  statusName,
  toFormSaveError,
  toLocalInput,
} from '../utils/adminFormatters';
import type {
  AdminCategory,
  AdminOrderRow,
  AdminProfile,
  AdminReview,
  AuditLog,
  Customer,
  DashboardData,
  MembershipTier,
  Promotion,
  PublicProduct,
  ReturnReq,
} from '../utils/adminTypes';
import { REQUIRED_MSG } from '../utils/formUtils';
import { notify, notifyHttpError } from '../utils/notify';
import { fmt, messages, shortName } from '../utils/messages.vi';
import { confirmAction } from '../components/common/ConfirmDialog';
import { FormShell } from '../components/common/FormShell';
import { EntityBreadcrumb } from '../components/common/EntityBreadcrumb';
import { KvRow } from '../components/common/AdminUiPrimitives';
import type { FormSaveResult } from '../components/common/AdminFormHelpers';

import AdminProfilePage from '../features/auth/pages/AdminProfilePage';
import { adminAuthApi } from '../features/auth/api/adminAuthApi';

import { AdminDashboard, type DashboardNavFilter, type DashboardTab } from '../features/dashboard/pages/DashboardPage';

import { OrdersListPage } from '../features/orders/pages/OrdersListPage';
import OrderDetailPage from '../features/orders/pages/OrderDetailPage';
import { adminOrdersApi } from '../features/orders/api/adminOrdersApi';

import { ProductsListPage } from '../features/products/pages/ProductsListPage';
import { ProductBreadcrumb, ProductDetailPage } from '../features/products/pages/ProductDetailPage';
import { ProductForm, type ProductFormInitial, type ProductSavePayload } from '../features/products/components/ProductForm';
import { adminProductsApi } from '../features/products/api/adminProductsApi';

import { CategoriesListPage } from '../features/categories/pages/CategoriesListPage';
import { CategoryForm, type CategoryFormInitial, type CategorySavePayload } from '../features/categories/components/CategoryForm';
import { adminCategoriesApi } from '../features/categories/api/adminCategoriesApi';

import { PromotionsListPage } from '../features/promotions/pages/PromotionsListPage';
import { PromoBreadcrumb, PromoDetailPage } from '../features/promotions/pages/PromoDetailPage';
import { PromoUsagesPage } from '../features/promotions/pages/PromoUsagesPage';
import { PromoForm, type PromoFormInitial, type PromoSavePayload } from '../features/promotions/components/PromoForm';
import { adminPromotionsApi } from '../features/promotions/api/adminPromotionsApi';

import { CustomersListPage } from '../features/customers/pages/CustomersListPage';
import { CustomerForm, type CustomerFormInitial, type CustomerSavePayload } from '../features/customers/components/CustomerForm';
import { adminCustomersApi } from '../features/customers/api/adminCustomersApi';

import { EvaluationsListPage } from '../features/evaluations/pages/EvaluationsListPage';
import { ReviewDetailPage } from '../features/evaluations/pages/ReviewDetailPage';
import { adminEvaluationsApi } from '../features/evaluations/api/adminEvaluationsApi';

import { MembershipAdminPage } from '../features/membership/pages/MembershipAdminPage';
import { adminMembershipApi } from '../features/membership/api/adminMembershipApi';

import { ReturnsListPage } from '../features/returns/pages/ReturnsListPage';
import { ReturnDetailPage } from '../features/returns/pages/ReturnDetailPage';
import { adminReturnsApi } from '../features/returns/api/adminReturnsApi';

import { RolesListSection } from '../features/rbac/pages/RolesListPage';
import { RoleFormPage } from '../features/rbac/pages/RoleFormPage';
import { AdminUsersSection } from '../features/rbac/pages/AdminUsersPage';

import { AuditLogsPage } from '../features/audit-logs/pages/AuditLogsPage';
import { adminAuditLogsApi } from '../features/audit-logs/api/adminAuditLogsApi';

export default function AdminShell() {
  const [gate, setGate] = useState<'checking' | 'ok' | 'forbidden' | 'no-admin' | 'unauthorized'>('checking');
  const [gateMsg, setGateMsg] = useState('');
  const [currentEmail, setCurrentEmail] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const { code: routeCode, id: routeId } = useParams<{ code: string; id: string }>();
  const isPromoRoute = location.pathname.startsWith('/promotions/');
  const isProductRoute = location.pathname.startsWith('/products/');
  const isOrderRoute = location.pathname.startsWith('/orders/');
  const orderCode = isOrderRoute ? routeCode : undefined;
  const promoSubPage: 'list' | 'new' | 'detail' | 'edit' | 'usages' =
    !isPromoRoute ? 'list'
    : location.pathname === '/promotions/new' ? 'new'
    : location.pathname.endsWith('/edit') ? 'edit'
    : location.pathname.endsWith('/usages') ? 'usages'
    : 'detail';
  const promoCode = isPromoRoute && promoSubPage !== 'list' && promoSubPage !== 'new' ? routeCode : undefined;
  const productSubPage: 'list' | 'new' | 'detail' | 'edit' =
    !isProductRoute ? 'list'
    : location.pathname === '/products/new' ? 'new'
    : location.pathname.endsWith('/edit') ? 'edit'
    : 'detail';
  const productCode = isProductRoute && productSubPage !== 'list' && productSubPage !== 'new' ? routeCode : undefined;
  const isCategoryRoute = location.pathname.startsWith('/categories/');
  const isCustomerRoute = location.pathname.startsWith('/customers/');
  const isReturnRoute = location.pathname.startsWith('/returns/');
  const isReviewRoute = location.pathname.startsWith('/reviews/');
  const isRolesFormRoute = location.pathname === '/roles/new' || /^\/roles\/[^/]+\/edit$/.test(location.pathname);
  const isRolesListRoute = location.pathname === '/roles';
  const isAdminsListRoute = location.pathname === '/admins';
  const roleEditId = /^\/roles\/([^/]+)\/edit$/.exec(location.pathname)?.[1];
  const categorySubPage: 'list' | 'new' | 'detail' | 'edit' =
    !isCategoryRoute ? 'list'
    : location.pathname === '/categories/new' ? 'new'
    : location.pathname.endsWith('/edit') ? 'edit'
    : 'detail';
  const categoryCode = isCategoryRoute && categorySubPage !== 'list' && categorySubPage !== 'new' ? routeCode : undefined;
  const customerSubPage: 'list' | 'detail' | 'edit' =
    !isCustomerRoute ? 'list'
    : location.pathname.endsWith('/edit') ? 'edit'
    : 'detail';
  const customerCode = isCustomerRoute && customerSubPage !== 'list' ? routeCode : undefined;
  const returnCode = isReturnRoute ? routeCode : undefined;
  const reviewId = isReviewRoute ? routeId : undefined;
  const onEntitySubPage = isCategoryRoute || isCustomerRoute || isReturnRoute || isReviewRoute || isRolesFormRoute;

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const { can, canTab, firstAllowedTab } = useAdminPermissions(profile);

  const [tab, setTab] = useState<Tab>(() => {
    const t = (location.state as { tab?: unknown } | null)?.tab;
    return typeof t === 'string' && NAV.some(n => n.key === t) ? (t as Tab) : 'dashboard';
  });

  useEffect(() => {
    const t = (location.state as { tab?: unknown } | null)?.tab;
    if (typeof t === 'string' && NAV.some(n => n.key === t)) setTab(t as Tab);
  }, [location]);

  const [profileView, setProfileView] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const fallback = defaultOpenGroups(tab);
    try {
      const raw = window.localStorage.getItem('dafl_admin_nav_groups');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      if (!parsed || typeof parsed !== 'object') return fallback;
      const merged: Record<string, boolean> = {};
      for (const g of NAV_GROUPS) merged[g.key] = typeof parsed[g.key] === 'boolean' ? parsed[g.key] : fallback[g.key];
      return merged;
    } catch { return fallback; }
  });
  const persistOpenGroups = (next: Record<string, boolean>) => {
    try { window.localStorage.setItem('dafl_admin_nav_groups', JSON.stringify(next)); } catch { /* bỏ qua */ }
  };
  const toggleGroup = (key: string) => {
    const next = { ...openGroups, [key]: !openGroups[key] };
    setOpenGroups(next);
    persistOpenGroups(next);
  };

  const prevEffTabRef = useRef<Tab>(
    orderCode ? 'orders'
    : isPromoRoute ? 'promotions'
    : isProductRoute ? 'products'
    : isCategoryRoute ? 'categories'
    : isCustomerRoute ? 'customers'
    : isReturnRoute ? 'returns'
    : isReviewRoute ? 'reviews'
    : (isRolesFormRoute || isRolesListRoute) ? 'roles'
    : isAdminsListRoute ? 'admins'
    : tab,
  );
  useEffect(() => {
    const eff: Tab =
      orderCode ? 'orders'
      : isPromoRoute ? 'promotions'
      : isProductRoute ? 'products'
      : isCategoryRoute ? 'categories'
      : isCustomerRoute ? 'customers'
      : isReturnRoute ? 'returns'
      : isReviewRoute ? 'reviews'
      : (isRolesFormRoute || isRolesListRoute) ? 'roles'
      : isAdminsListRoute ? 'admins'
      : tab;
    const prev = prevEffTabRef.current;
    prevEffTabRef.current = eff;
    if (prev === eff) return;
    const groupKey = groupOfTab(eff);
    if (!groupKey || openGroups[groupKey]) return;
    const next = { ...openGroups, [groupKey]: true };
    setOpenGroups(next);
    persistOpenGroups(next);
  }, [tab, orderCode, isPromoRoute, isProductRoute, isCategoryRoute, isCustomerRoute, isRolesFormRoute, isRolesListRoute, isAdminsListRoute, isReturnRoute, isReviewRoute]); // eslint-disable-line react-hooks/exhaustive-deps

  const [highlightId, setHighlightId] = useState<string | null>(null);
  useEffect(() => {
    if (!highlightId) return;
    const t = window.setTimeout(() => setHighlightId(null), 2000);
    return () => window.clearTimeout(t);
  }, [highlightId]);
  const loadedRef = useRef<Set<Tab>>(new Set());

  const [sidebarHidden, setSidebarHidden] = useState<boolean>(() => {
    try { return window.localStorage.getItem('dafl_admin_sidebar_hidden') === '1'; } catch { return false; }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [sidebarUserMenuOpen, setSidebarUserMenuOpen] = useState(false);
  const [profilePwOpen, setProfilePwOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const sidebarUserMenuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [navFadeTop, setNavFadeTop] = useState(false);
  const [navFadeBottom, setNavFadeBottom] = useState(false);
  const sessionExpiredShownRef = useRef(false);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setAvatarMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [avatarMenuOpen]);

  useEffect(() => {
    if (!sidebarUserMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (sidebarUserMenuRef.current && !sidebarUserMenuRef.current.contains(e.target as Node)) setSidebarUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarUserMenuOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKey); };
  }, [sidebarUserMenuOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [sidebarOpen]);

  useEffect(() => { if (!sidebarOpen) setSidebarUserMenuOpen(false); }, [sidebarOpen]);

  useEffect(() => {
    const el = navRef.current;
    const updateNavFade = () => {
      if (!el) return;
      setNavFadeTop(el.scrollTop > 0);
      setNavFadeBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    };
    updateNavFade();
    const active = el?.querySelector('.sa-nav-btn.sa-active') as HTMLElement | null;
    if (active && typeof active.scrollIntoView === 'function') {
      try { active.scrollIntoView({ block: 'nearest' }); } catch { /* jsdom */ }
    }
    if (!el) return;
    el.addEventListener('scroll', updateNavFade, { passive: true });
    window.addEventListener('resize', updateNavFade);
    return () => { el.removeEventListener('scroll', updateNavFade); window.removeEventListener('resize', updateNavFade); };
  }, []);

  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [notifsLoaded, setNotifsLoaded] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const unreadNotifCount = notifs.filter(n => !n.isRead).length;

  const [, setDash] = useState<DashboardData | null>(null);

  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderSearchDebounced, setOrderSearchDebounced] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productSearchDebounced, setProductSearchDebounced] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('');
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [catsLoading, setCatsLoading] = useState(false);
  const [catsError, setCatsError] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState('');
  const [catSearchDebounced, setCatSearchDebounced] = useState('');
  const [catStatusFilter, setCatStatusFilter] = useState('');
  const [categoryResolved, setCategoryResolved] = useState<AdminCategory | null>(null);
  const [categoryResolveError, setCategoryResolveError] = useState<string | null>(null);

  const [promos, setPromos] = useState<Promotion[]>([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promosError, setPromosError] = useState<string | null>(null);
  const [promoStatusFilter, setPromoStatusFilter] = useState('');
  const [promoSearch, setPromoSearch] = useState('');
  const [promoResolved, setPromoResolved] = useState<Promotion | null>(null);
  const [promoResolveLoading, setPromoResolveLoading] = useState(false);
  const [promoResolveError, setPromoResolveError] = useState<string | null>(null);
  const [productResolved, setProductResolved] = useState<PublicProduct | null>(null);
  const [productResolveLoading, setProductResolveLoading] = useState(false);
  const [productResolveError, setProductResolveError] = useState<string | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerSearchDebounced, setCustomerSearchDebounced] = useState('');
  const [customerTierFilter, setCustomerTierFilter] = useState('');
  const [customerStatusFilter, setCustomerStatusFilter] = useState('');
  const [customerResolved, setCustomerResolved] = useState<Customer | null>(null);
  const [customerResolveError, setCustomerResolveError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewSearchDebounced, setReviewSearchDebounced] = useState('');
  const [reviewRatingFilter, setReviewRatingFilter] = useState('');
  const [reviewResolved, setReviewResolved] = useState<AdminReview | null>(null);
  const [reviewResolveLoading, setReviewResolveLoading] = useState(false);
  const [reviewResolveError, setReviewResolveError] = useState<string | null>(null);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsHasNext, setReviewsHasNext] = useState(false);
  const [reviewsTotal, setReviewsTotal] = useState<number | null>(null);

  const [tiers, setTiers] = useState<MembershipTier[]>([]);
  const [tiersLoading, setTiersLoading] = useState(false);
  const [tiersError, setTiersError] = useState<string | null>(null);
  const [tierDraft, setTierDraft] = useState<MembershipTier[]>([]);
  const [selectedTier, setSelectedTier] = useState<MembershipTier | null>(null);
  const [adjustId, setAdjustId] = useState('');
  const [adjustPointsValue, setAdjustPointsValue] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjustBusy, setAdjustBusy] = useState(false);

  const [returnsList, setReturnsList] = useState<ReturnReq[]>([]);
  const [returnsLoading, setReturnsLoading] = useState(false);
  const [returnsError, setReturnsError] = useState<string | null>(null);
  const [returnStatusFilter, setReturnStatusFilter] = useState('');
  const [returnSearch, setReturnSearch] = useState('');
  const [returnSearchDebounced, setReturnSearchDebounced] = useState('');
  const [returnResolved, setReturnResolved] = useState<ReturnReq | null>(null);
  const [returnResolveError, setReturnResolveError] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<ReturnReq | null>(null);
  const [refundTxCode, setRefundTxCode] = useState('');
  const [refundError, setRefundError] = useState<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditDateFromInput, setAuditDateFromInput] = useState('');
  const [auditDateToInput, setAuditDateToInput] = useState('');
  const [auditDateFrom, setAuditDateFrom] = useState('');
  const [auditDateTo, setAuditDateTo] = useState('');

  const [ordersPage, setOrdersPage] = useState(1);
  const [productsPage, setProductsPage] = useState(1);
  const [categoriesPage, setCategoriesPage] = useState(1);
  const [promosPage, setPromosPage] = useState(1);
  const [customersPage, setCustomersPage] = useState(1);
  const [returnsPage, setReturnsPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status, body } = await adminAuthApi.getProfile();
      if (cancelled) return;
      if (status === 401) { setGate('unauthorized'); return; }
      if (status === 403) {
        setGateMsg(body?.message || 'Bạn không có quyền truy cập trang quản trị.');
        try {
          const me = await adminAuthApi.getCurrentMe();
          const email = me.body?.data?.email;
          if (typeof email === 'string' && email) setCurrentEmail(email);
        } catch { /* bỏ qua */ }
        setGate('forbidden');
        return;
      }
      if (body?.success && body.data && (body.data.role === 'SuperAdmin' || body.data.role === 'Admin' || body.data.role === 'AdminStaff')) {
        const prof = body.data;
        if (prof.role === 'AdminStaff') {
          const hasTab = (k: Tab) => {
            const actions = prof.permissions?.[TAB_MODULE[k]];
            return Array.isArray(actions) && actions.length > 0;
          };
          const initialTab = NAV.find(n => hasTab(n.key))?.key;
          if (initialTab && !hasTab(tab)) {
            setTab(initialTab);
            const grp = groupOfTab(initialTab);
            if (grp) {
              setOpenGroups(prev => {
                if (prev[grp]) return prev;
                const next = { ...prev, [grp]: true };
                persistOpenGroups(next);
                return next;
              });
            }
          }
        }
        setProfile(prof);
        setGate('ok');
        return;
      }
      setGateMsg(apiErr(body, 'Không xác định được quyền quản trị.'));
      setGate('no-admin');
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDashboard = useCallback(async () => {
    try {
      const { body } = await apiJson<DashboardData>('/api/admin/dashboard', { skipAuthHandler: true });
      if (body?.success && body.data) setDash(body.data);
    } catch { /* bỏ qua */ }
  }, []);

  const loadCategories = useCallback(async (): Promise<AdminCategory[] | null> => {
    setCatsLoading(true); setCatsError(null);
    try {
      const { body } = await adminCategoriesApi.list();
      if (body?.success && Array.isArray(body.data)) { setCategories(body.data); return body.data; }
      setCatsError(apiErr(body, 'Không tải được danh mục.'));
      return null;
    } catch { setCatsError('Không thể kết nối đến máy chủ.'); return null; }
    finally { setCatsLoading(false); }
  }, []);

  const normalizeProduct = (p: PublicProduct): PublicProduct => ({
    ...p,
    availableStock: p.availableStock ?? p.stock ?? 0,
  });

  const loadProducts = useCallback(async (overrides?: { search?: string; categoryId?: string; isActive?: string }): Promise<PublicProduct[] | null> => {
    setProductsLoading(true); setProductsError(null);
    try {
      const params = new URLSearchParams({ page: '1', pageSize: '100' });
      const search = overrides?.search ?? productSearch;
      const categoryId = overrides?.categoryId ?? productCatFilter;
      const isActive = overrides?.isActive ?? productStatusFilter;
      if (search.trim()) params.set('search', search.trim());
      if (categoryId) params.set('categoryId', categoryId);
      if (isActive) params.set('isActive', isActive);
      const { body } = await adminProductsApi.list(params);
      const raw = body?.data;
      const rows = Array.isArray(raw) ? raw : (raw?.items ?? null);
      if (body?.success && Array.isArray(rows)) {
        const normalized = rows.map(normalizeProduct);
        setProducts(normalized);
        return normalized;
      }
      setProductsError(apiErr(body, 'Không tải được sản phẩm.'));
      return null;
    } catch { setProductsError('Không thể kết nối đến máy chủ.'); return null; }
    finally { setProductsLoading(false); }
  }, [productSearch, productCatFilter, productStatusFilter]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true); setOrdersError(null);
    try {
      const { body } = await adminOrdersApi.list(1, 100);
      if (body?.success && Array.isArray(body.data)) setOrders(body.data);
      else setOrdersError(apiErr(body, 'Không tải được đơn hàng.'));
    } catch { setOrdersError('Không thể kết nối đến máy chủ.'); }
    finally { setOrdersLoading(false); }
  }, []);

  const loadPromos = useCallback(async (overrides?: { status?: string }): Promise<Promotion[] | null> => {
    setPromosLoading(true); setPromosError(null);
    try {
      const status = overrides?.status ?? promoStatusFilter;
      const params = new URLSearchParams({ page: '1', pageSize: '20' });
      if (status) params.set('status', status);
      const { body } = await adminPromotionsApi.list(params);
      if (body?.success && Array.isArray(body.data)) { setPromos(body.data); return body.data; }
      setPromosError(apiErr(body, 'Không tải được khuyến mãi.'));
      return null;
    } catch { setPromosError('Không thể kết nối đến máy chủ.'); return null; }
    finally { setPromosLoading(false); }
  }, [promoStatusFilter]);

  const loadCustomers = useCallback(async (overrides?: { tier?: string; search?: string }) => {
    setCustomersLoading(true); setCustomersError(null);
    try {
      const tier = overrides?.tier ?? customerTierFilter;
      const search = overrides?.search ?? customerSearch;
      const params = new URLSearchParams({ page: '1', pageSize: '20' });
      if (tier) params.set('tier', tier);
      if (search.trim()) params.set('search', search.trim());
      const { body } = await adminCustomersApi.list(params);
      if (body?.success && Array.isArray(body.data)) setCustomers(body.data);
      else setCustomersError(apiErr(body, 'Không tải được khách hàng.'));
    } catch { setCustomersError('Không thể kết nối đến máy chủ.'); }
    finally { setCustomersLoading(false); }
  }, [customerTierFilter, customerSearch]);

  const loadReviews = useCallback(async (overrides?: { search?: string; rating?: string; page?: number }): Promise<AdminReview[] | null> => {
    setReviewsLoading(true); setReviewsError(null);
    try {
      const search = overrides?.search ?? reviewSearch;
      const rating = overrides?.rating ?? reviewRatingFilter;
      const page = overrides?.page ?? reviewsPage;
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (search.trim()) params.set('search', search.trim());
      if (rating) params.set('rating', rating);
      const { body } = await adminEvaluationsApi.list(params);
      const raw = body?.data;
      const rows = Array.isArray(raw) ? raw : (raw?.items ?? null);
      if (body?.success && Array.isArray(rows)) {
        setReviews(rows);
        if (!Array.isArray(raw) && typeof raw?.total === 'number') {
          setReviewsTotal(raw.total);
          setReviewsHasNext(page * PAGE_SIZE < raw.total);
        } else {
          setReviewsTotal(null);
          setReviewsHasNext(rows.length === PAGE_SIZE);
        }
        return rows;
      }
      setReviewsError(apiErr(body, 'Không tải được đánh giá.'));
      return null;
    } catch { setReviewsError('Không thể kết nối đến máy chủ.'); return null; }
    finally { setReviewsLoading(false); }
  }, [reviewSearch, reviewRatingFilter, reviewsPage]);

  const loadTiers = useCallback(async () => {
    setTiersLoading(true); setTiersError(null);
    try {
      const { body } = await adminMembershipApi.getConfig();
      if (body?.success && Array.isArray(body.data)) { setTiers(body.data); setTierDraft(body.data); }
      else setTiersError(apiErr(body, 'Không tải được cấu hình hội viên.'));
    } catch { setTiersError('Không thể kết nối đến máy chủ.'); }
    finally { setTiersLoading(false); }
  }, []);

  const loadReturns = useCallback(async () => {
    setReturnsLoading(true); setReturnsError(null);
    try {
      const { body } = await adminReturnsApi.list(returnStatusFilter);
      if (body?.success && Array.isArray(body.data)) setReturnsList(body.data);
      else setReturnsError(apiErr(body, 'Không tải được yêu cầu trả hàng.'));
    } catch { setReturnsError('Không thể kết nối đến máy chủ.'); }
    finally { setReturnsLoading(false); }
  }, [returnStatusFilter]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true); setAuditError(null);
    try {
      const { body } = await adminAuditLogsApi.list(1, 20);
      if (body?.success && Array.isArray(body.data)) setAuditLogs(body.data);
      else setAuditError(apiErr(body, 'Không tải được nhật ký.'));
    } catch { setAuditError('Không thể kết nối đến máy chủ.'); }
    finally { setAuditLoading(false); }
  }, []);

  useEffect(() => {
    if (gate !== 'ok' || !profile || profileView || orderCode || isPromoRoute || isProductRoute || onEntitySubPage || isRolesListRoute || isAdminsListRoute) return;
    if (!canTab(tab, 'view') && firstAllowedTab && firstAllowedTab !== tab) {
      setTab(firstAllowedTab);
      const grp = groupOfTab(firstAllowedTab);
      if (grp) {
        setOpenGroups(prev => {
          if (prev[grp]) return prev;
          const next = { ...prev, [grp]: true };
          persistOpenGroups(next);
          return next;
        });
      }
    }
  }, [gate, profile, profileView, orderCode, isPromoRoute, isProductRoute, onEntitySubPage, isRolesListRoute, isAdminsListRoute, tab, canTab, firstAllowedTab]);

  useEffect(() => {
    if (gate !== 'ok' || !profile || !canTab(tab, 'view')) return;
    if (tab === 'orders' && !loadedRef.current.has('orders')) { loadedRef.current.add('orders'); void loadOrders(); }
    if (tab === 'products' && !loadedRef.current.has('products')) {
      loadedRef.current.add('products');
      void loadProducts();
      if (can('categories', 'view') || can('products', 'create') || can('products', 'edit')) void loadCategories();
    }
    if (tab === 'categories' && !loadedRef.current.has('categories')) { loadedRef.current.add('categories'); void loadCategories(); }
    if (tab === 'promotions' && !loadedRef.current.has('promotions')) {
      loadedRef.current.add('promotions');
      void loadPromos();
      if (can('categories', 'view') || can('promotions', 'create') || can('promotions', 'edit')) void loadCategories();
    }
    if (tab === 'customers' && !loadedRef.current.has('customers')) { loadedRef.current.add('customers'); void loadCustomers(); }
    if (tab === 'reviews' && !loadedRef.current.has('reviews')) { loadedRef.current.add('reviews'); void loadReviews(); }
    if (tab === 'membership' && !loadedRef.current.has('membership')) { loadedRef.current.add('membership'); void loadTiers(); }
    if (tab === 'returns' && !loadedRef.current.has('returns')) { loadedRef.current.add('returns'); void loadReturns(); }
    if (tab === 'logs' && !loadedRef.current.has('logs')) { loadedRef.current.add('logs'); void loadAudit(); }
  }, [tab, gate, profile, can, canTab, loadOrders, loadProducts, loadCategories, loadPromos, loadCustomers, loadReviews, loadTiers, loadReturns, loadAudit]);

  useEffect(() => {
    if (gate !== 'ok' || !isPromoRoute || !can('promotions', 'view')) return;
    if (!loadedRef.current.has('promotions')) {
      loadedRef.current.add('promotions');
      void loadPromos();
      if (can('categories', 'view') || can('promotions', 'create') || can('promotions', 'edit')) void loadCategories();
    }
  }, [gate, isPromoRoute, can, loadPromos, loadCategories]);

  useEffect(() => {
    if (!isPromoRoute || promoSubPage === 'new' || !promoCode) {
      setPromoResolved(null); setPromoResolveError(null); return;
    }
    const found = promos.find(p => p.code.toLowerCase() === promoCode.toLowerCase());
    if (found) { setPromoResolved(found); setPromoResolveError(null); return; }
    if (promosLoading) return;
    let cancelled = false;
    setPromoResolveLoading(true); setPromoResolveError(null);
    (async () => {
      try {
        for (let pg = 1; pg <= 5; pg++) {
          const { body } = await adminPromotionsApi.list(new URLSearchParams({ page: String(pg), pageSize: '100' }));
          const rows = body?.success && Array.isArray(body.data) ? body.data : [];
          const hit = rows.find(p => p.code.toLowerCase() === promoCode.toLowerCase());
          if (hit) { if (!cancelled) { setPromoResolved(hit); setPromoResolveLoading(false); } return; }
          if (rows.length < 100) break;
        }
        if (!cancelled) { setPromoResolved(null); setPromoResolveError(`Không tìm thấy khuyến mãi có mã “${promoCode}”.`); setPromoResolveLoading(false); }
      } catch {
        if (!cancelled) { setPromoResolved(null); setPromoResolveError('Không thể kết nối đến máy chủ.'); setPromoResolveLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [isPromoRoute, promoSubPage, promoCode, promos, promosLoading]);

  useEffect(() => {
    if (gate !== 'ok' || !isProductRoute || !can('products', 'view')) return;
    if (!loadedRef.current.has('products')) {
      loadedRef.current.add('products');
      void loadProducts();
      if (can('categories', 'view') || can('products', 'create') || can('products', 'edit')) void loadCategories();
    }
  }, [gate, isProductRoute, can, loadProducts, loadCategories]);

  useEffect(() => {
    if (!isProductRoute || productSubPage === 'new' || !productCode) {
      setProductResolved(null); setProductResolveError(null); return;
    }
    const matchCode = (p: PublicProduct) =>
      (p.code ?? '').toLowerCase() === productCode.toLowerCase() || p.id === productCode;
    const found = products.find(matchCode);
    if (found) { setProductResolved(found); setProductResolveError(null); return; }
    if (productsLoading) return;
    let cancelled = false;
    setProductResolveLoading(true); setProductResolveError(null);
    (async () => {
      try {
        for (let pg = 1; pg <= 5; pg++) {
          const { body } = await adminProductsApi.list(new URLSearchParams({ page: String(pg), pageSize: '100' }));
          const raw = body?.data;
          const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
          const hit = (body?.success && Array.isArray(rows)) ? rows.map(normalizeProduct).find(matchCode) : undefined;
          if (hit) { if (!cancelled) { setProductResolved(hit); setProductResolveLoading(false); } return; }
          if (rows.length < 100) break;
        }
        if (!cancelled) { setProductResolved(null); setProductResolveError(`Không tìm thấy sản phẩm có mã “${productCode}”.`); setProductResolveLoading(false); }
      } catch {
        if (!cancelled) { setProductResolved(null); setProductResolveError('Không thể kết nối đến máy chủ.'); setProductResolveLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [isProductRoute, productSubPage, productCode, products, productsLoading]);

  useEffect(() => {
    if (gate !== 'ok') return;
    if (isCategoryRoute && can('categories', 'view') && !loadedRef.current.has('categories')) { loadedRef.current.add('categories'); void loadCategories(); }
    if (isCustomerRoute && can('customers', 'view') && !loadedRef.current.has('customers')) { loadedRef.current.add('customers'); void loadCustomers(); }
    if (isReturnRoute && can('returns', 'view') && !loadedRef.current.has('returns')) { loadedRef.current.add('returns'); void loadReturns(); }
    if (isReviewRoute && can('reviews', 'view') && !loadedRef.current.has('reviews')) { loadedRef.current.add('reviews'); void loadReviews(); }
  }, [gate, isCategoryRoute, isCustomerRoute, isReturnRoute, isReviewRoute, can, loadCategories, loadCustomers, loadReturns, loadReviews]);

  useEffect(() => {
    if (!isCategoryRoute || categorySubPage === 'new' || !categoryCode) {
      setCategoryResolved(null); setCategoryResolveError(null); return;
    }
    const stateId = (location.state as { categoryId?: string } | null)?.categoryId;
    const found = categories.find(c =>
      (c.code ?? '').toLowerCase() === categoryCode.toLowerCase()
      || c.id === categoryCode
      || (stateId !== undefined && c.id === stateId));
    if (found) { setCategoryResolved(found); setCategoryResolveError(null); return; }
    if (catsLoading) return;
    if (!loadedRef.current.has('categories')) return;
    setCategoryResolved(null);
    setCategoryResolveError(`Không tìm thấy danh mục có mã “${categoryCode}”.`);
  }, [isCategoryRoute, categorySubPage, categoryCode, categories, catsLoading, location.state]);

  useEffect(() => {
    if (!isCustomerRoute || !customerCode) {
      setCustomerResolved(null); setCustomerResolveError(null); return;
    }
    const stateId = (location.state as { customerId?: string } | null)?.customerId;
    const found = customers.find(c =>
      (c.code ?? '').toLowerCase() === customerCode.toLowerCase()
      || c.id === customerCode
      || (stateId !== undefined && c.id === stateId));
    if (found) { setCustomerResolved(found); setCustomerResolveError(null); return; }
    if (customersLoading) return;
    if (!loadedRef.current.has('customers')) return;
    let cancelled = false;
    (async () => {
      try {
        const { body } = await adminCustomersApi.list(new URLSearchParams({ search: customerCode, page: '1', pageSize: '5' }));
        const rows = body?.success && Array.isArray(body.data) ? body.data : [];
        const hit = rows.find(c => (c.code ?? '').toLowerCase() === customerCode.toLowerCase() || c.id === customerCode);
        if (!cancelled) {
          if (hit) { setCustomerResolved(hit); setCustomerResolveError(null); }
          else { setCustomerResolved(null); setCustomerResolveError(`Không tìm thấy khách hàng có mã “${customerCode}”.`); }
        }
      } catch {
        if (!cancelled) { setCustomerResolved(null); setCustomerResolveError('Không thể kết nối đến máy chủ.'); }
      }
    })();
    return () => { cancelled = true; };
  }, [isCustomerRoute, customerCode, customers, customersLoading, location.state]);

  useEffect(() => {
    if (!isReturnRoute || !returnCode) {
      setReturnResolved(null); setReturnResolveError(null); return;
    }
    const stateId = (location.state as { returnId?: string } | null)?.returnId;
    const found = returnsList.find(r =>
      (r.orderDisplayCode ?? '').toLowerCase() === returnCode.toLowerCase()
      || r.orderId === returnCode
      || r.id === returnCode
      || (stateId !== undefined && r.id === stateId));
    if (found) { setReturnResolved(found); setReturnResolveError(null); return; }
    if (returnsLoading) return;
    if (!loadedRef.current.has('returns')) return;
    setReturnResolved(null);
    setReturnResolveError(`Không tìm thấy yêu cầu trả hàng của đơn “${returnCode}”.`);
  }, [isReturnRoute, returnCode, returnsList, returnsLoading, location.state]);

  useEffect(() => {
    if (!isReviewRoute || !reviewId) {
      setReviewResolved(null); setReviewResolveError(null); return;
    }
    const stateReview = (location.state as { review?: AdminReview } | null)?.review;
    if (stateReview && stateReview.id === reviewId) { setReviewResolved(stateReview); setReviewResolveError(null); return; }
    const found = reviews.find(r => r.id === reviewId);
    if (found) { setReviewResolved(found); setReviewResolveError(null); return; }
    if (reviewsLoading) return;
    let cancelled = false;
    setReviewResolveLoading(true); setReviewResolveError(null);
    (async () => {
      try {
        for (let pg = 1; pg <= 10; pg++) {
          const { body } = await adminEvaluationsApi.list(new URLSearchParams({ page: String(pg), pageSize: '100' }));
          const raw = body?.data;
          const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
          const hit = (body?.success && Array.isArray(rows)) ? rows.find(r => r.id === reviewId) : undefined;
          if (hit) { if (!cancelled) { setReviewResolved(hit); setReviewResolveLoading(false); } return; }
          if (rows.length < 100) break;
        }
        if (!cancelled) { setReviewResolved(null); setReviewResolveError(`Không tìm thấy đánh giá “${reviewId}”.`); setReviewResolveLoading(false); }
      } catch {
        if (!cancelled) { setReviewResolved(null); setReviewResolveError('Không thể kết nối đến máy chủ.'); setReviewResolveLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [isReviewRoute, reviewId, reviews, reviewsLoading, location.state]);

  const [newReviewsCount, setNewReviewsCount] = useState<number | null>(null);
  const loadNewReviewsCount = useCallback(async () => {
    try {
      const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
      let count = 0;
      for (let page = 1; page <= 10; page++) {
        const { body } = await adminEvaluationsApi.list(new URLSearchParams({ page: String(page), pageSize: '100' }));
        const raw = body?.data;
        const rows = Array.isArray(raw) ? raw : (raw?.items ?? []);
        if (!body?.success || !Array.isArray(rows)) { setNewReviewsCount(null); return; }
        count += rows.filter(r => {
          const t = new Date(r.createdAt).getTime();
          return !Number.isNaN(t) && t >= cutoff;
        }).length;
        if (rows.length < 100) break;
        if (page === 10) { setNewReviewsCount(null); return; }
      }
      setNewReviewsCount(count);
    } catch { setNewReviewsCount(null); }
  }, []);

  useEffect(() => {
    if (gate !== 'ok') return;
    if (can('dashboard', 'view')) void loadDashboard();
    if (can('returns', 'view') && !loadedRef.current.has('returns')) { loadedRef.current.add('returns'); void loadReturns(); }
    if (can('reviews', 'view')) void loadNewReviewsCount();
  }, [gate, can, loadDashboard, loadReturns, loadNewReviewsCount]);

  useEffect(() => { const t = setTimeout(() => setOrderSearchDebounced(orderSearch), 300); return () => clearTimeout(t); }, [orderSearch]);
  useEffect(() => { const t = setTimeout(() => setProductSearchDebounced(productSearch), 300); return () => clearTimeout(t); }, [productSearch]);
  useEffect(() => { const t = setTimeout(() => setCatSearchDebounced(catSearch), 300); return () => clearTimeout(t); }, [catSearch]);
  useEffect(() => { const t = setTimeout(() => setReturnSearchDebounced(returnSearch), 300); return () => clearTimeout(t); }, [returnSearch]);
  useEffect(() => { const t = setTimeout(() => setCustomerSearchDebounced(customerSearch), 300); return () => clearTimeout(t); }, [customerSearch]);
  useEffect(() => { const t = setTimeout(() => setReviewSearchDebounced(reviewSearch), 300); return () => clearTimeout(t); }, [reviewSearch]);

  const loadCustomersRef = useRef(loadCustomers); loadCustomersRef.current = loadCustomers;
  const loadReviewsRef = useRef(loadReviews); loadReviewsRef.current = loadReviews;
  const loadPromosRef = useRef(loadPromos); loadPromosRef.current = loadPromos;
  const autoSearchInitRef = useRef({ customers: false, reviews: false, promos: false });
  useEffect(() => {
    if (!autoSearchInitRef.current.customers) { autoSearchInitRef.current.customers = true; return; }
    if (gate !== 'ok' || (tab !== 'customers' && !isCustomerRoute)) return;
    setCustomersPage(1);
    void loadCustomersRef.current({ tier: customerTierFilter, search: customerSearchDebounced });
  }, [customerSearchDebounced, customerTierFilter, gate, tab, isCustomerRoute]);
  useEffect(() => {
    if (!autoSearchInitRef.current.reviews) { autoSearchInitRef.current.reviews = true; return; }
    if (gate !== 'ok' || (tab !== 'reviews' && !isReviewRoute)) return;
    setReviewsPage(1);
    void loadReviewsRef.current({ search: reviewSearchDebounced, rating: reviewRatingFilter, page: 1 });
  }, [reviewSearchDebounced, reviewRatingFilter, gate, tab, isReviewRoute]);
  useEffect(() => {
    if (!autoSearchInitRef.current.promos) { autoSearchInitRef.current.promos = true; return; }
    if (gate !== 'ok' || (tab !== 'promotions' && !isPromoRoute)) return;
    setPromosPage(1);
    void loadPromosRef.current({ status: promoStatusFilter });
  }, [promoStatusFilter, gate, tab, isPromoRoute]);

  useEffect(() => { setOrdersPage(1); }, [orderSearchDebounced, orderStatusFilter]);
  useEffect(() => { setProductsPage(1); }, [productSearchDebounced, productCatFilter, productStatusFilter]);
  useEffect(() => { setCategoriesPage(1); }, [catSearchDebounced, catStatusFilter]);
  useEffect(() => { setPromosPage(1); }, [promoSearch, promoStatusFilter]);
  useEffect(() => { setCustomersPage(1); }, [customerSearch, customerTierFilter, customerStatusFilter]);
  useEffect(() => { setReviewsPage(1); }, [reviewSearch, reviewRatingFilter]);
  useEffect(() => { setReturnsPage(1); }, [returnSearchDebounced, returnStatusFilter]);
  useEffect(() => { setAuditPage(1); }, [auditSearch, auditDateFrom, auditDateTo]);

  const resetOrders = () => { setOrderSearch(''); setOrderSearchDebounced(''); setOrderStatusFilter(''); setOrdersPage(1); };
  const resetProducts = () => { setProductSearch(''); setProductSearchDebounced(''); setProductCatFilter(''); setProductStatusFilter(''); setProductsPage(1); };
  const resetCategories = () => { setCatSearch(''); setCatSearchDebounced(''); setCatStatusFilter(''); setCategoriesPage(1); };
  const resetPromos = () => { const hadStatus = promoStatusFilter !== ''; setPromoSearch(''); setPromoStatusFilter(''); setPromosPage(1); if (!hadStatus) void loadPromos({ status: '' }); };
  const resetCustomers = () => { setCustomerSearch(''); setCustomerSearchDebounced(''); setCustomerTierFilter(''); setCustomerStatusFilter(''); setCustomersPage(1); };
  const resetReviews = () => { setReviewSearch(''); setReviewSearchDebounced(''); setReviewRatingFilter(''); setReviewsPage(1); };
  const resetReturns = () => { setReturnSearch(''); setReturnSearchDebounced(''); setReturnStatusFilter(''); setReturnsPage(1); };
  const resetAudit = () => { setAuditSearch(''); setAuditDateFromInput(''); setAuditDateToInput(''); setAuditDateFrom(''); setAuditDateTo(''); setAuditPage(1); };
  const resetMembers = () => { setTierDraft(tiers); };

  const handleDashboardNavigate = (nextTab: DashboardTab, filter?: DashboardNavFilter) => {
    setSidebarOpen(false);
    if (nextTab === 'orders') {
      setOrderStatusFilter(orderGroupValueForStatus(filter?.status ?? ''));
      setOrderSearch(filter?.search ?? '');
      setTab('orders');
      void loadOrders();
    } else if (nextTab === 'products') {
      setProductSearch(filter?.search ?? '');
      setTab('products');
      void loadProducts({ search: filter?.search ?? '' });
    } else if (nextTab === 'promotions') {
      setPromoSearch(filter?.search ?? '');
      setTab('promotions');
      void loadPromos({ status: '' });
    } else if (nextTab === 'customers') {
      setCustomerTierFilter(filter?.tier ?? '');
      setTab('customers');
      void loadCustomers({ tier: filter?.tier ?? '', search: '' });
    } else {
      setTab(nextTab);
    }
  };

  if (gate === 'checking') return <div className="spark-admin sa-gate-page" data-testid="admin-page"><div className="sa-checking">Đang kiểm tra quyền...</div></div>;
  if (gate === 'unauthorized') return <Navigate to="/login" replace />;
  if (gate === 'forbidden') {
    const sqlEmail = currentEmail || 'email-cua-ban';
    return (
      <div className="spark-admin sa-gate-page" data-testid="admin-forbidden">
        <div className="sa-gate-inner">
          <div className="sa-gate-card sa-gate-danger">
            <div className="sa-gate-icon" aria-hidden="true"><Lock size={36} strokeWidth={2} /></div>
            <h1>Bạn không có quyền truy cập trang quản trị</h1>
            <p>{gateMsg || 'Chỉ tài khoản Super Admin mới được vào khu vực này.'}</p>
            {currentEmail && (
              <p>Tài khoản đang đăng nhập: <strong>{currentEmail}</strong> (vai trò Khách hàng).</p>
            )}
          </div>
          <div className="sa-gate-steps">
            <h2>Cách cấp quyền Super Admin</h2>
            <ol>
              <li>Mở PowerShell tại thư mục <code>C:\Users\Acer\DAFL</code>.</li>
              <li>Chạy lệnh SQL sau (đổi email thành email tài khoản của bạn):</li>
            </ol>
            <pre>
              {`docker compose exec postgres psql -U dafl -d dafl_db -c "UPDATE "Users" SET "Role"='SuperAdmin' WHERE "Email"='${sqlEmail}';"`}
            </pre>
            <ol start={3}>
              <li>Đăng xuất khỏi web rồi đăng nhập lại bằng đúng tài khoản đó.</li>
              <li>Mở lại địa chỉ <code>/admin</code>.</li>
            </ol>
            <div className="sa-gate-actions">
              <button type="button" onClick={() => navigate('/')} className="sa-btn">Về trang chủ</button>
              <button type="button" onClick={() => { clearToken(); navigate('/login'); }} className="sa-btn sa-btn-ghost">Đăng nhập tài khoản khác</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (gate === 'no-admin') {
    return (
      <div className="spark-admin sa-gate-page" data-testid="admin-page">
        <div className="sa-gate-inner">
          <div className="sa-gate-card sa-gate-danger">
            <div className="sa-gate-icon" aria-hidden="true"><Lock size={36} strokeWidth={2} /></div>
            <h1>Chưa có tài khoản Super Admin</h1>
            <p>{gateMsg}</p>
          </div>
          <div className="sa-gate-steps">
            <h2>Cách tạo Super Admin</h2>
            <p style={{ lineHeight: 1.8, margin: '0 0 0.75rem' }}>Đăng nhập bằng tài khoản của bạn rồi chạy SQL trong PowerShell tại <code>C:\Users\Acer\DAFL</code>:</p>
            <pre>
              {`docker compose exec postgres psql -U dafl -d dafl_db -c "UPDATE "Users" SET "Role"='SuperAdmin' WHERE "Email"='email-cua-ban';"`}
            </pre>
            <p style={{ lineHeight: 1.8 }}>Sau đó đăng nhập lại rồi mở <code>/admin</code>.</p>
            <div className="sa-gate-actions">
              <button type="button" onClick={() => navigate('/')} className="sa-btn">Về trang chủ</button>
              <button type="button" onClick={() => { clearToken(); navigate('/login'); }} className="sa-btn sa-btn-ghost">Đăng nhập tài khoản khác</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const showSessionExpired = async () => {
    if (sessionExpiredShownRef.current) return;
    sessionExpiredShownRef.current = true;
    await confirmAction({
      title: messages.confirm.sessionExpired.title,
      message: messages.confirm.sessionExpired.message,
      confirmText: messages.confirm.sessionExpired.confirmText,
      variant: 'warning',
      singleButton: true,
      nonDismissable: true,
    });
    clearToken();
    navigate('/login');
  };

  const confirmOfflineRetry = async (): Promise<boolean> => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.offlineRetry.title,
      message: messages.confirm.offlineRetry.message,
      confirmText: messages.confirm.offlineRetry.confirmText,
      cancelText: 'Đóng',
      variant: 'warning',
    });
    return confirmed;
  };

  const requestLogout = async () => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.logout.title,
      message: fmt(messages.confirm.logout.message, {
        tên: shortName(profile?.fullName ?? profile?.email ?? 'quản trị viên'),
      }),
      confirmText: messages.confirm.logout.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    setAvatarMenuOpen(false);
    clearToken();
    navigate('/login');
  };

  const failOp = (status?: number, apiMessage?: string) => {
    if (status === 401) {
      void showSessionExpired();
      return;
    }
    notifyHttpError(status, apiMessage);
  };

  const pendingReturnsCount = returnsList.filter(r => r.status === 'Pending').length;

  const filteredProducts = products.filter(p => {
    const q = foldVietnamese(productSearchDebounced.trim());
    const matchesSearch = !q
      || foldVietnamese(p.name).includes(q)
      || foldVietnamese(p.code ?? '').includes(q);
    return matchesSearch
      && (!productCatFilter || p.categoryId === productCatFilter)
      && (!productStatusFilter || String(p.isActive ?? true) === productStatusFilter);
  });
  const productsHasFilter = !!productSearch.trim() || !!productCatFilter || !!productStatusFilter;

  const filteredCategories = categories.filter(c => {
    if (catStatusFilter && String(c.isActive) !== catStatusFilter) return false;
    const q = foldVietnamese(catSearchDebounced.trim());
    if (!q) return true;
    return foldVietnamese(c.name).includes(q) || foldVietnamese(c.slug).includes(q);
  });
  const filteredPromos = promos.filter(p =>
    !promoSearch.trim() || p.code.toLowerCase().includes(promoSearch.trim().toLowerCase()) || (p.description ?? '').toLowerCase().includes(promoSearch.trim().toLowerCase()),
  );
  const filteredCustomers = customers.filter(c =>
    (!customerStatusFilter || (customerStatusFilter === 'locked' ? !!c.isLocked : !c.isLocked)),
  );
  const filteredReturns = returnsList.filter(r => {
    if (returnStatusFilter && r.status !== returnStatusFilter) return false;
    if (!returnSearchDebounced.trim()) return true;
    const q = foldVietnamese(returnSearchDebounced.trim());
    return foldVietnamese(r.orderDisplayCode ?? r.orderId).includes(q)
      || foldVietnamese(r.productName).includes(q)
      || foldVietnamese(r.reason).includes(q);
  });
  const filteredAudit = auditLogs.filter(a => {
    const matchesSearch =
      !auditSearch.trim() ||
      a.actorEmail.toLowerCase().includes(auditSearch.trim().toLowerCase()) ||
      a.action.toLowerCase().includes(auditSearch.trim().toLowerCase()) ||
      (a.entityType ?? '').toLowerCase().includes(auditSearch.trim().toLowerCase());
    const day = (a.createdAt || '').slice(0, 10);
    const matchesDate = (!auditDateFrom || day >= auditDateFrom) && (!auditDateTo || day <= auditDateTo);
    return matchesSearch && matchesDate;
  });

  const filteredOrders = orders.filter(o => {
    const group = ORDER_STATUS_GROUPS.find(g => g.value === orderStatusFilter);
    if (group && !group.statuses.includes(statusName(o.status))) return false;
    const q = foldVietnamese(orderSearchDebounced.trim());
    if (!q) return true;
    const code = o.orderDisplayCode ?? `#${o.orderCode}`;
    return foldVietnamese(code).includes(q)
      || foldVietnamese(`#${o.orderCode}`).includes(q)
      || foldVietnamese(o.customerName).includes(q)
      || foldVietnamese(o.customerEmail).includes(q);
  });
  const ordersHasFilter = !!orderSearchDebounced.trim() || !!orderStatusFilter;
  const categoriesHasFilter = !!catSearchDebounced.trim() || !!catStatusFilter;
  const customersHasFilter = !!customerSearchDebounced.trim() || !!customerTierFilter || !!customerStatusFilter;
  const reviewsHasFilter = !!reviewSearchDebounced.trim() || !!reviewRatingFilter;
  const returnsHasFilter = !!returnSearchDebounced.trim() || !!returnStatusFilter;

  const ordersPaging = paginate(filteredOrders, ordersPage);
  const productsPaging = paginate(filteredProducts, productsPage);
  const categoriesPaging = paginate(filteredCategories, categoriesPage);
  const promosPaging = paginate(filteredPromos, promosPage);
  const customersPaging = paginate(filteredCustomers, customersPage);
  const returnsPaging = paginate(filteredReturns, returnsPage);
  const auditPaging = paginate(filteredAudit, auditPage);

  const reviewsTotalPages = reviewsTotal != null
    ? Math.max(1, Math.ceil(reviewsTotal / PAGE_SIZE))
    : reviewsPage + (reviewsHasNext ? 1 : 0);
  const reviewsTotalForPager = reviewsTotal
    ?? (reviewsPage - 1) * PAGE_SIZE + reviews.length + (reviewsHasNext ? 1 : 0);

  const openOrderDetail = (id: string, code?: string | null) => {
    const row = orders.find(o => o.id === id);
    const displayCode = code ?? row?.orderDisplayCode ?? (row ? `#${row.orderCode}` : null);
    if (!displayCode) return;
    navigate(`/orders/${displayCode}`, { state: { orderId: id } });
  };

  const saveProduct = async (payload: ProductSavePayload): Promise<FormSaveResult> => {
    const body2 = {
      name: payload.name, categoryId: payload.categoryId, price: payload.price,
      originalPrice: payload.originalPrice, stock: payload.stock,
      description: payload.description, imageUrl: payload.imageUrl,
      imageUrls: payload.imageUrls, isActive: payload.isActive,
      ...(payload.code ? { code: payload.code } : {}),
    };
    try {
      const { body } = payload.id
        ? await adminProductsApi.update(payload.id, body2)
        : await adminProductsApi.create(body2);
      if (body?.success) {
        const rows = await loadProducts();
        const createdId = (body.data as { id?: string } | null)?.id ?? rows?.find(r => r.name === payload.name)?.id;
        if (createdId) setHighlightId(createdId);
        navigate('/admin', { state: { tab: 'products' } });
        return { ok: true };
      }
      const err = apiErr(body, 'Không lưu được sản phẩm.');
      return { ok: false, ...toFormSaveError(err, ['code']) };
    } catch {
      if (await confirmOfflineRetry()) return saveProduct(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };

  const requestToggleProduct = async (p: PublicProduct, next: boolean) => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.statusChange.title,
      message: fmt(messages.confirm.statusChange.message, { loại: 'sản phẩm', tên: shortName(p.name) }),
      confirmText: messages.confirm.statusChange.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    await toggleProductStatus(p, next);
  };

  const toggleProductStatus = async (p: PublicProduct, next: boolean) => {
    try {
      const { status, body } = await adminProductsApi.update(p.id, {
        name: p.name, categoryId: p.categoryId, price: p.price,
        originalPrice: p.originalPrice ?? null, stock: p.availableStock ?? p.stock ?? 0,
        description: p.description ?? '', imageUrl: p.imageUrl ?? '', isActive: next,
      });
      if (body?.success) {
        notify.success(messages.toast.product.statusChanged.title, fmt(messages.toast.product.statusChanged.desc, { tên: shortName(p.name) }));
        await loadProducts();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const requestDeleteProduct = async (p: PublicProduct) => {
    if (p.isActive === true) {
      const { confirmed } = await confirmAction({
        title: 'Không thể xóa sản phẩm',
        message: `Không thể xóa sản phẩm **${shortName(p.name)}** đang hoạt động. Vui lòng chuyển trạng thái sang Ngừng hoạt động trước.`,
        confirmText: 'Chuyển sang Ngừng hoạt động',
        cancelText: 'Hủy',
        variant: 'warning',
      });
      if (!confirmed) return;
      await requestToggleProduct(p, false);
      return;
    }
    const { confirmed } = await confirmAction({
      title: messages.confirm.deleteProduct.title,
      message: fmt(messages.confirm.deleteProduct.message, { tên: shortName(p.name) }),
      confirmText: messages.confirm.deleteProduct.confirmText,
      cancelText: 'Hủy',
      variant: 'danger',
      irreversible: true,
    });
    if (!confirmed) return;
    await deleteProduct(p);
  };

  const deleteProduct = async (p: PublicProduct) => {
    try {
      const { status, body } = await adminProductsApi.remove(p.id);
      if (body?.success) {
        notify.success(messages.toast.product.deleted.title, fmt(messages.toast.product.deleted.desc, { tên: shortName(p.name) }));
        await loadProducts();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const saveCategory = async (payload: CategorySavePayload): Promise<FormSaveResult> => {
    const body2 = {
      name: payload.name, description: payload.description || null,
      isActive: payload.isActive, sortOrder: payload.sortOrder,
      slug: payload.slug || null, iconUrl: payload.iconUrl || null,
      ...(payload.code ? { code: payload.code } : {}),
    };
    try {
      const { body } = payload.id
        ? await adminCategoriesApi.update(payload.id, body2)
        : await adminCategoriesApi.create(body2);
      if (body?.success) {
        const rows = await loadCategories();
        const createdId = (body.data as { id?: string } | null)?.id ?? rows?.find(r => r.name === payload.name)?.id;
        if (createdId) setHighlightId(createdId);
        return { ok: true };
      }
      const err = apiErr(body, 'Không lưu được danh mục.');
      return { ok: false, ...toFormSaveError(err, ['code', 'slug']) };
    } catch {
      if (await confirmOfflineRetry()) return saveCategory(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };

  const requestToggleCategory = async (c: AdminCategory, next: boolean) => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.statusChange.title,
      message: fmt(messages.confirm.statusChange.message, { loại: 'danh mục', tên: shortName(c.name) }),
      confirmText: messages.confirm.statusChange.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    await toggleCategoryStatus(c, next);
  };

  const toggleCategoryStatus = async (c: AdminCategory, next: boolean) => {
    try {
      const { status, body } = await adminCategoriesApi.update(c.id, {
        name: c.name, description: c.description ?? null, isActive: next,
        sortOrder: c.sortOrder ?? 0, slug: c.slug ?? null, iconUrl: c.iconUrl ?? null,
      });
      if (body?.success) {
        notify.success(
          messages.toast.category.statusChanged.title,
          fmt(messages.toast.category.statusChanged.desc, { tên: shortName(c.name) }),
        );
        await loadCategories();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const requestDeleteCategory = async (c: AdminCategory) => {
    if (c.isActive === true) {
      const { confirmed } = await confirmAction({
        title: 'Không thể xóa danh mục',
        message: `Không thể xóa danh mục **${shortName(c.name)}** đang hoạt động. Vui lòng chuyển trạng thái sang Ngừng hoạt động trước.`,
        confirmText: 'Chuyển sang Ngừng hoạt động',
        cancelText: 'Hủy',
        variant: 'warning',
      });
      if (!confirmed) return;
      await requestToggleCategory(c, false);
      return;
    }
    if ((c.productCount ?? 0) > 0) {
      await confirmAction({
        title: messages.confirm.deleteCategoryBlocked.title,
        message: fmt(messages.confirm.deleteCategoryBlocked.message, { tên: shortName(c.name), n: c.productCount ?? 0 }),
        confirmText: messages.confirm.deleteCategoryBlocked.confirmText,
        variant: 'warning',
        singleButton: true,
        linkLabel: 'Xem sản phẩm trong danh mục',
        onLinkClick: () => { setProductCatFilter(c.id); setProductsPage(1); setTab('products'); },
      });
      return;
    }
    const { confirmed } = await confirmAction({
      title: messages.confirm.deleteCategory.title,
      message: fmt(messages.confirm.deleteCategory.message, { tên: shortName(c.name) }),
      confirmText: messages.confirm.deleteCategory.confirmText,
      cancelText: 'Hủy',
      variant: 'danger',
      irreversible: true,
    });
    if (!confirmed) return;
    await deleteCategory(c);
  };

  const deleteCategory = async (c: AdminCategory) => {
    try {
      const { status, body } = await adminCategoriesApi.remove(c.id);
      if (body?.success) {
        notify.success(messages.toast.category.deleted.title, fmt(messages.toast.category.deleted.desc, { tên: shortName(c.name) }));
        await loadCategories();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const savePromo = async (payload: PromoSavePayload): Promise<FormSaveResult> => {
    if (payload.id) {
      const discountValue = Number(payload.discountValue);
      const minOrderAmount = Number(payload.minOrderAmount) || 0;
      try {
        const { body } = await adminPromotionsApi.update(payload.id, {
          description: payload.description,
          discountValue,
          minOrderAmount,
          maxDiscountAmount: payload.maxDiscountAmount.trim() === '' ? null : Number(payload.maxDiscountAmount),
          expiryDate: payload.expiryDate ? new Date(payload.expiryDate).toISOString() : null,
          maxUses: payload.maxUses.trim() === '' ? null : Number(payload.maxUses),
        });
        if (body?.success) {
          await loadPromos();
          setHighlightId(payload.id);
          navigate('/admin', { state: { tab: 'promotions' } });
          return { ok: true };
        }
        const err = apiErr(body, 'Không sửa được khuyến mãi.');
        return { ok: false, ...toFormSaveError(err, ['code']) };
      } catch {
        if (await confirmOfflineRetry()) return savePromo(payload);
        return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
      }
    }
    const code = payload.code.trim().toUpperCase();
    const discountValue = Number(payload.discountValue);
    const createPayload = {
      code, description: payload.description, discountType: payload.discountType, discountValue,
      minOrderAmount: Number(payload.minOrderAmount) || 0,
      maxDiscountAmount: payload.maxDiscountAmount.trim() === '' ? null : Number(payload.maxDiscountAmount),
      startDate: payload.startDate ? new Date(payload.startDate).toISOString() : null,
      expiryDate: payload.expiryDate ? new Date(payload.expiryDate).toISOString() : null,
      maxUses: payload.maxUses.trim() === '' ? null : Number(payload.maxUses),
      maxUsesPerUser: payload.maxUsesPerUser.trim() === '' ? null : Number(payload.maxUsesPerUser),
      minTier: payload.minTier || null, scopeType: payload.scopeType,
      scopeCategoryId: payload.scopeType === 'Category' ? payload.scopeCategoryId : null,
      scopeProductIds: payload.scopeType === 'Product' ? payload.scopeProductIds.trim() : null,
    };
    try {
      const { body } = await adminPromotionsApi.create(createPayload);
      if (body?.success) {
        let createdId = (body.data as { id?: string } | null)?.id;
        const rows = await loadPromos();
        if (!createdId) createdId = rows?.find(p => p.code === code)?.id;
        if (createdId) setHighlightId(createdId);
        navigate('/admin', { state: { tab: 'promotions' } });
        return { ok: true };
      }
      const err = apiErr(body, 'Không tạo được khuyến mãi.');
      return { ok: false, ...toFormSaveError(err, ['code']) };
    } catch {
      if (await confirmOfflineRetry()) return savePromo(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };

  const backToProductList = () => navigate('/admin', { state: { tab: 'products' } });
  const goBackOrList = (t: Tab) => {
    if (window.history.length > 1) window.history.back();
    else navigate('/admin', { state: { tab: t } });
  };
  const backToProductDetail = () => goBackOrList('products');
  const backToPromoDetail = () => goBackOrList('promotions');
  const backToReturnDetail = () => goBackOrList('returns');
  const backToReviewDetail = () => goBackOrList('reviews');

  const closeProductPage = async (dirty: boolean) => {
    if (!dirty) { backToProductList(); return; }
    const { confirmed } = await confirmAction({
      title: messages.confirm.discardForm.title,
      message: messages.confirm.discardForm.message,
      confirmText: messages.confirm.discardForm.confirmText,
      cancelText: 'Ở lại',
      variant: 'warning',
    });
    if (confirmed) backToProductList();
  };

  const backToCategoryList = () => navigate('/admin', { state: { tab: 'categories' } });
  const closeCategoryPage = async (dirty: boolean) => {
    if (!dirty) { backToCategoryList(); return; }
    const { confirmed } = await confirmAction({
      title: messages.confirm.discardForm.title,
      message: messages.confirm.discardForm.message,
      confirmText: messages.confirm.discardForm.confirmText,
      cancelText: 'Ở lại',
      variant: 'warning',
    });
    if (confirmed) backToCategoryList();
  };
  const saveCategoryPage = async (payload: CategorySavePayload): Promise<FormSaveResult> => {
    const r = await saveCategory(payload);
    if (r.ok) backToCategoryList();
    return r;
  };

  const backToPromoList = () => navigate('/admin', { state: { tab: 'promotions' } });
  const closePromoPage = async (dirty: boolean) => {
    if (!dirty) { backToPromoList(); return; }
    const { confirmed } = await confirmAction({
      title: messages.confirm.discardForm.title,
      message: messages.confirm.discardForm.message,
      confirmText: messages.confirm.discardForm.confirmText,
      cancelText: 'Ở lại',
      variant: 'warning',
    });
    if (confirmed) backToPromoList();
  };

  const backToCustomerList = () => navigate('/admin', { state: { tab: 'customers' } });
  const closeCustomerPage = async (dirty: boolean) => {
    if (!dirty) { backToCustomerList(); return; }
    const { confirmed } = await confirmAction({
      title: messages.confirm.discardForm.title,
      message: messages.confirm.discardForm.message,
      confirmText: messages.confirm.discardForm.confirmText,
      cancelText: 'Ở lại',
      variant: 'warning',
    });
    if (confirmed) backToCustomerList();
  };
  const saveCustomer = async (payload: CustomerSavePayload): Promise<FormSaveResult> => {
    try {
      const { body } = await adminCustomersApi.update(payload.id, {
        fullName: payload.fullName,
        phoneNumber: payload.phoneNumber,
        address: payload.address,
      });
      if (body?.success) {
        await loadCustomers();
        setHighlightId(payload.id);
        return { ok: true };
      }
      const err = apiErr(body, 'Không lưu được thông tin khách hàng.');
      return { ok: false, ...toFormSaveError(err, ['code', 'phoneNumber', 'fullName']) };
    } catch {
      if (await confirmOfflineRetry()) return saveCustomer(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };
  const saveCustomerPage = async (payload: CustomerSavePayload): Promise<FormSaveResult> => {
    const r = await saveCustomer(payload);
    if (r.ok) backToCustomerList();
    return r;
  };

  const customerFormInitial = (c: Customer): CustomerFormInitial => ({
    id: c.id, code: c.code ?? '', fullName: c.fullName, email: c.email,
    phoneNumber: c.phoneNumber ?? '', address: c.address ?? '', createdAt: c.createdAt,
  });
  const openCustomerEdit = (c: Customer) => navigate(`/customers/${c.code ?? c.id}/edit`, { state: { customerId: c.id } });
  const openCustomerView = (c: Customer) => navigate(`/customers/${c.code ?? c.id}`, { state: { customerId: c.id } });

  const productFormInitial = (p: PublicProduct): ProductFormInitial => {
    const gallery = Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : (p.imageUrl ? [p.imageUrl] : []);
    return {
      id: p.id, code: p.code ?? '', name: p.name, categoryId: p.categoryId,
      price: String(p.price), originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      stock: String(p.availableStock ?? p.stock ?? 0), description: p.description ?? '',
      imageUrl: p.imageUrl ?? gallery[0] ?? '', imageUrls: gallery, isActive: p.isActive ?? true,
    };
  };
  const productCreateInitial: ProductFormInitial = {
    id: '', code: '', name: '', categoryId: categories[0]?.id ?? '', price: '', originalPrice: '',
    stock: '', description: '', imageUrl: '', imageUrls: [], isActive: true,
  };
  const openProductCreate = () => navigate('/products/new');
  const openProductView = (p: PublicProduct) => navigate(`/products/${p.code ?? p.id}`);
  const openProductEdit = (p: PublicProduct) => navigate(`/products/${p.code ?? p.id}/edit`);

  const categoryFormInitial = (c: AdminCategory): CategoryFormInitial => ({
    id: c.id, code: c.code ?? '', name: c.name, description: c.description ?? '',
    sortOrder: String(c.sortOrder ?? 0), isActive: c.isActive, slug: c.slug ?? '', iconUrl: c.iconUrl ?? '',
  });
  const categoryCreateInitial: CategoryFormInitial = {
    id: '', code: '', name: '', description: '', sortOrder: '0', isActive: true, slug: '', iconUrl: '',
  };
  const openCategoryCreate = () => navigate('/categories/new');
  const openCategoryView = (c: AdminCategory) => navigate(`/categories/${c.code ?? c.id}`, { state: { categoryId: c.id } });
  const openCategoryEdit = (c: AdminCategory) => navigate(`/categories/${c.code ?? c.id}/edit`, { state: { categoryId: c.id } });

  const promoFormInitial = (p: Promotion): PromoFormInitial => ({
    id: p.id, code: p.code, description: p.description ?? '', discountType: p.discountType,
    discountValue: String(p.discountValue), minOrderAmount: String(p.minOrderAmount ?? 0),
    maxDiscountAmount: p.maxDiscountAmount != null ? String(p.maxDiscountAmount) : '',
    startDate: toLocalInput(p.startDate), expiryDate: toLocalInput(p.expiryDate),
    maxUses: p.maxUses != null ? String(p.maxUses) : '', maxUsesPerUser: p.maxUsesPerUser != null ? String(p.maxUsesPerUser) : '1',
    minTier: p.minTier ?? '', scopeType: p.scopeType ?? 'All', scopeCategoryId: '', scopeProductIds: '',
    statusLabel: PROMO_STATUS_LABELS[p.status] ?? p.status, createdAt: p.createdAt,
  });
  const promoCreateInitial: PromoFormInitial = {
    id: '', code: '', description: '', discountType: 'Percentage', discountValue: '', minOrderAmount: '0',
    maxDiscountAmount: '', startDate: '', expiryDate: '', maxUses: '', maxUsesPerUser: '1',
    minTier: '', scopeType: 'All', scopeCategoryId: '', scopeProductIds: '',
    statusLabel: '', createdAt: '',
  };
  const openPromoEdit = (p: Promotion) => navigate(`/promotions/${p.code}/edit`);
  const openPromoView = (p: Promotion) => navigate(`/promotions/${p.code}`);
  const openPromoCreate = () => navigate('/promotions/new');

  const requestDeletePromo = async (p: Promotion) => {
    if ((p.usedCount ?? 0) > 0) {
      const { confirmed } = await confirmAction({
        title: messages.confirm.deletePromoBlocked.title,
        message: fmt(messages.confirm.deletePromoBlocked.message, { mã: p.code, n: p.usedCount ?? 0 }),
        confirmText: messages.confirm.deletePromoBlocked.confirmText,
        cancelText: 'Đóng',
        variant: 'warning',
      });
      if (!confirmed) return;
      await requestDisablePromo(p);
      return;
    }
    const { confirmed } = await confirmAction({
      title: messages.confirm.deletePromo.title,
      message: fmt(messages.confirm.deletePromo.message, { mã: p.code }),
      confirmText: messages.confirm.deletePromo.confirmText,
      cancelText: 'Hủy',
      variant: 'danger',
      irreversible: true,
    });
    if (!confirmed) return;
    await deletePromo(p);
  };

  const deletePromo = async (p: Promotion) => {
    try {
      const { status, body } = await adminPromotionsApi.remove(p.id);
      if (body?.success) {
        notify.success(messages.toast.promo.deleted.title, fmt(messages.toast.promo.deleted.desc, { mã: p.code }));
        await loadPromos();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const replyReview = async (r: AdminReview, reply: string): Promise<boolean> => {
    try {
      const { status, body } = await adminEvaluationsApi.reply(r.id, reply);
      if (body?.success && body.data) {
        setReviewResolved(body.data);
        setReviews(prev => prev.map(x => (x.id === r.id ? { ...x, ...body.data } : x)));
        notify.success('Đã phản hồi đánh giá', body.message || 'Phản hồi đã được lưu.');
        return true;
      }
      failOp(status, body?.message);
      return false;
    } catch { failOp(0); return false; }
  };

  const toggleReviewVisibility = async (r: AdminReview, nextHidden: boolean): Promise<void> => {
    try {
      const { status, body } = await adminEvaluationsApi.setVisibility(r.id, nextHidden);
      if (body?.success && body.data) {
        setReviewResolved(body.data);
        setReviews(prev => prev.map(x => (x.id === r.id ? { ...x, ...body.data } : x)));
        notify.success(nextHidden ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá', body.message || 'Cập nhật hiển thị thành công.');
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const requestDeleteReview = async (r: AdminReview) => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.deleteReview.title,
      message: fmt(messages.confirm.deleteReview.message, {
        'tên khách': shortName(r.userName ?? 'khách hàng'),
        'tên sản phẩm': shortName(r.productName ?? 'sản phẩm'),
      }),
      confirmText: messages.confirm.deleteReview.confirmText,
      cancelText: 'Hủy',
      variant: 'danger',
      irreversible: true,
    });
    if (!confirmed) return;
    await doDeleteReview(r);
  };

  const doDeleteReview = async (r: AdminReview) => {
    try {
      const { status, body } = await adminEvaluationsApi.remove(r.id);
      if (body?.success) {
        if (isReviewRoute) navigate('/admin', { state: { tab: 'reviews' } });
        notify.success(
          messages.toast.review.deleted.title,
          fmt(messages.toast.review.deleted.desc, { 'tên khách': shortName(r.userName ?? 'khách hàng') }),
        );
        const rows = await loadReviews();
        void loadNewReviewsCount();
        if (rows && rows.length === 0 && reviewsPage > 1) {
          const prev = reviewsPage - 1;
          setReviewsPage(prev);
          await loadReviews({ page: prev });
        }
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const goReviewsPage = (p: number) => { setReviewsPage(p); void loadReviews({ page: p }); };

  const requestEnablePromo = async (p: Promotion) => {
    const expired = p.status === 'Expired' || (!!p.expiryDate && new Date(p.expiryDate).getTime() < Date.now());
    if (expired) {
      const { confirmed } = await confirmAction({
        title: messages.confirm.enablePromoBlocked.title,
        message: fmt(messages.confirm.enablePromoBlocked.message, {
          mã: p.code,
          ngày: p.expiryDate ? new Date(p.expiryDate).toLocaleDateString('vi-VN') : '—',
        }),
        confirmText: messages.confirm.enablePromoBlocked.confirmText,
        cancelText: 'Đóng',
        variant: 'warning',
      });
      if (!confirmed) return;
      openPromoEdit(p);
      return;
    }
    const { confirmed } = await confirmAction({
      title: messages.confirm.statusChange.title,
      message: fmt(messages.confirm.statusChange.message, { loại: 'khuyến mãi', tên: p.code }),
      confirmText: messages.confirm.statusChange.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    await activatePromo(p);
  };

  const activatePromo = async (p: Promotion) => {
    try {
      const { status, body } = await adminPromotionsApi.activate(p.id);
      if (body?.success) {
        notify.success(messages.toast.promo.statusChanged.title, fmt(messages.toast.promo.statusChanged.desc, { mã: p.code }));
        await loadPromos();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const TOGGLE_DISABLE_REASON = 'Tắt bởi quản trị viên.';

  const requestToggleDisablePromo = async (p: Promotion) => {
    const { confirmed } = await confirmAction({
      title: messages.confirm.statusChange.title,
      message: fmt(messages.confirm.statusChange.message, { loại: 'khuyến mãi', tên: p.code }),
      confirmText: messages.confirm.statusChange.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    await doDisablePromo(p, TOGGLE_DISABLE_REASON);
  };

  const requestDisablePromo = async (p: Promotion) => {
    const { confirmed, reason } = await confirmAction({
      title: messages.confirm.disablePromo.title,
      message: fmt(messages.confirm.disablePromo.message, { mã: p.code }),
      confirmText: messages.confirm.disablePromo.confirmText,
      cancelText: 'Hủy',
      variant: 'warning',
      requireReason: true,
      reasonLabel: 'Lý do tắt',
      reasonPlaceholder: 'Nhập lý do tắt khuyến mãi...',
      reasonError: REQUIRED_MSG,
    });
    if (!confirmed) return;
    await doDisablePromo(p, reason ?? '');
  };

  const doDisablePromo = async (p: Promotion, reason: string) => {
    try {
      const { status, body } = await adminPromotionsApi.disable(p.id, reason.trim());
      if (body?.success) {
        notify.success(messages.toast.promo.statusChanged.title, fmt(messages.toast.promo.statusChanged.desc, { mã: p.code }));
        await loadPromos();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const requestToggleCustomerLock = async (c: Customer) => {
    if (c.isLocked) {
      const { confirmed } = await confirmAction({
        title: messages.confirm.unlockCustomer.title,
        message: fmt(messages.confirm.unlockCustomer.message, { tên: shortName(c.fullName), email: c.email }),
        confirmText: messages.confirm.unlockCustomer.confirmText,
        cancelText: 'Hủy',
        variant: 'info',
      });
      if (!confirmed) return;
      await lockCustomer(c, false);
    } else {
      const { confirmed, reason } = await confirmAction({
        title: messages.confirm.lockCustomer.title,
        message: fmt(messages.confirm.lockCustomer.message, { tên: shortName(c.fullName), email: c.email }),
        confirmText: messages.confirm.lockCustomer.confirmText,
        cancelText: 'Hủy',
        variant: 'warning',
        requireReason: true,
        reasonLabel: messages.validate.lockReasonLabel,
        reasonPlaceholder: 'Nhập lý do khóa tài khoản...',
        reasonError: messages.validate.lockReasonEmpty,
        reasonMaxLength: 300,
      });
      if (!confirmed) return;
      await lockCustomer(c, true, reason ?? '');
    }
  };

  const lockCustomer = async (c: Customer, lock: boolean, reason?: string) => {
    try {
      const { status, body } = lock
        ? await adminCustomersApi.lock(c.id, reason?.trim() || 'Khóa bởi quản trị viên')
        : await adminCustomersApi.unlock(c.id);
      if (body?.success) {
        if (lock) notify.success(messages.toast.customer.locked.title, fmt(messages.toast.customer.locked.desc, { email: c.email }));
        else notify.success(messages.toast.customer.unlocked.title, fmt(messages.toast.customer.unlocked.desc, { email: c.email }));
        await loadCustomers();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const refreshProfile = async () => {
    try {
      const { body } = await adminAuthApi.getProfile();
      if (body?.success && body.data) setProfile(body.data);
    } catch { /* bỏ qua */ }
  };

  const saveAdminProfile = async (payload: { fullName: string; phoneNumber: string | null; address: string | null }): Promise<FormSaveResult> => {
    try {
      const { body } = await adminAuthApi.updateProfile(payload);
      if (body?.success) {
        await refreshProfile();
        notify.success('Đã cập nhật thông tin cá nhân.');
        return { ok: true };
      }
      const err = apiErr(body, 'Không lưu được thông tin cá nhân.');
      return { ok: false, ...toFormSaveError(err, ['fullName', 'phoneNumber', 'email']) };
    } catch {
      if (await confirmOfflineRetry()) return saveAdminProfile(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };

  const changeAdminPassword = async (payload: { currentPassword: string; newPassword: string; confirmNewPassword: string }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { body } = await adminAuthApi.changePassword(payload);
      if (body?.success) {
        notify.success('Đổi mật khẩu thành công.', 'Vui lòng đăng nhập lại.');
        clearToken();
        navigate('/login');
        return { ok: true };
      }
      const err = apiErr(body, 'Không đổi được mật khẩu.');
      return { ok: false, error: err };
    } catch {
      if (await confirmOfflineRetry()) return changeAdminPassword(payload);
      return { ok: false, error: 'Không thể kết nối đến máy chủ.' };
    }
  };

  const saveTiers = async () => {
    const order = ['Member', 'Silver', 'Gold', 'Diamond'];
    const sorted = [...tierDraft].sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));
    const thresholdsOk = sorted.every((t, i) => i === 0 || Number(sorted[i - 1].minSpent) < Number(t.minSpent));
    if (!thresholdsOk) {
      setTiersError(messages.toast.membership.thresholdOrder.desc);
      return;
    }
    const { confirmed } = await confirmAction({
      title: messages.confirm.saveMembershipConfig.title,
      message: messages.confirm.saveMembershipConfig.message,
      confirmText: messages.confirm.saveMembershipConfig.confirmText,
      cancelText: 'Hủy',
      variant: 'info',
    });
    if (!confirmed) return;
    try {
      const { status, body } = await adminMembershipApi.updateConfig(
        tierDraft.map(t => ({
          tier: t.tier,
          minSpent: Number(t.minSpent) || 0,
          spendPerPoint: Number(t.spendPerPoint) || 1,
          maxPointsPercent: Number(t.maxPointsPercent) || 0,
          freeShipThreshold: t.freeShipThreshold === null || t.freeShipThreshold === undefined ? null : Number(t.freeShipThreshold),
        })),
      );
      if (body?.success && Array.isArray(body.data)) {
        setTiers(body.data); setTierDraft(body.data); setTiersError(null);
        notify.success(messages.toast.membership.configSaved.title, messages.toast.membership.configSaved.desc);
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const adjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustError(null);
    const points = Number(adjustPointsValue);
    if (!Number.isInteger(points) || points === 0 || Math.abs(points) > 1000) { setAdjustError('Số điểm điều chỉnh phải là số nguyên khác 0, tối đa 1000/lần.'); return; }
    if (!adjustReason.trim()) { setAdjustError('Điều chỉnh điểm bắt buộc phải có lý do.'); return; }
    const idInput = adjustId.trim();
    if (!idInput) { setAdjustError('Vui lòng nhập email hoặc ID khách hàng.'); return; }
    setAdjustBusy(true);
    try {
      let found: Customer | undefined;
      if (idInput.includes('@')) {
        const { body } = await adminCustomersApi.list(new URLSearchParams({ search: idInput, page: '1', pageSize: '5' }));
        found = body?.success && Array.isArray(body.data) ? body.data.find(c => c.email.toLowerCase() === idInput.toLowerCase()) ?? body.data[0] : undefined;
      } else {
        const { body } = await adminCustomersApi.getDetail(idInput);
        found = body?.success ? body.data?.customer : undefined;
      }
      if (!found) { setAdjustError(messages.toast.membership.customerNotFound.desc); setAdjustBusy(false); return; }
      const balance = found.availablePoints ?? 0;
      const newBalance = balance + points;
      if (newBalance < 0) { setAdjustError(fmt(messages.toast.membership.overBalance.desc, { m: balance })); setAdjustBusy(false); return; }
      const isAdd = points > 0;
      const cfg = isAdd ? messages.confirm.addPoints : messages.confirm.subtractPoints;
      const { confirmed } = await confirmAction({
        title: cfg.title,
        message: fmt(cfg.message, {
          n: Math.abs(points),
          email: found.email,
          m: newBalance,
          'lý do': adjustReason.trim(),
        }),
        confirmText: cfg.confirmText,
        cancelText: 'Hủy',
        variant: isAdd ? 'info' : 'warning',
      });
      if (!confirmed) { setAdjustBusy(false); return; }
      const { status, body } = await adminMembershipApi.adjustPoints(found.id, points, adjustReason.trim());
      if (body?.success) {
        notify.success(
          messages.toast.membership.pointsAdjusted.title,
          fmt(messages.toast.membership.pointsAdjusted.desc, {
            'cộng | trừ': points > 0 ? 'Cộng' : 'Trừ',
            n: Math.abs(points),
            email: found.email,
            m: newBalance,
          }),
        );
        setAdjustPointsValue(''); setAdjustReason(''); setAdjustId('');
      } else failOp(status, body?.message);
    } catch { failOp(0); }
    finally { setAdjustBusy(false); }
  };

  const openReviewDetail = (r: AdminReview) => navigate(`/reviews/${r.id}`, { state: { review: r } });
  const openReturnDetail = (r: ReturnReq) => navigate(`/returns/${r.orderDisplayCode ?? r.orderId}`, { state: { returnId: r.id } });
  const backToReturnList = () => navigate('/admin', { state: { tab: 'returns' } });
  const backToReviewList = () => navigate('/admin', { state: { tab: 'reviews' } });

  const recordRefund = async () => {
    if (!refundTarget?.refundId) return;
    const code = refundTxCode.trim();
    if (code.length < 3 || code.length > 100) { setRefundError('Mã giao dịch hoàn tiền phải có từ 3 đến 100 ký tự.'); return; }
    try {
      const { body } = await adminReturnsApi.recordRefund(refundTarget.refundId, code);
      if (body?.success) {
        notify.success('Đã ghi nhận hoàn tiền.');
        setRefundTarget(null); setRefundTxCode(''); setRefundError(null);
        await loadReturns();
      } else setRefundError(apiErr(body, 'Không ghi nhận được hoàn tiền.'));
    } catch { setRefundError('Không thể kết nối đến máy chủ.'); }
  };

  const resolveReturn = async (r: ReturnReq, approve: boolean, reason?: string) => {
    try {
      const { status, body } = await adminReturnsApi.resolve(r.id, approve, reason?.trim() || undefined);
      if (body?.success) {
        const code = r.orderDisplayCode ?? r.orderId;
        if (approve) notify.success(messages.toast.returns.approved.title, fmt(messages.toast.returns.approved.desc, { 'mã đơn': code }));
        else notify.success(messages.toast.returns.rejected.title, fmt(messages.toast.returns.rejected.desc, { 'mã đơn': code }));
        await loadReturns();
      } else failOp(status, body?.message);
    } catch { failOp(0); }
  };

  const loadNotifications = async () => {
    if (notifsLoaded) return;
    setNotifLoading(true);
    try {
      const { body } = await adminAuthApi.getNotifications(profile?.id);
      if (body?.success && Array.isArray(body.data)) setNotifs(body.data);
      setNotifsLoaded(true);
    } catch { setNotifsLoaded(true); }
    finally { setNotifLoading(false); }
  };

  const markAllNotifRead = async () => {
    setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
    try {
      await adminAuthApi.markAllNotificationsRead();
    } catch { /* bỏ qua */ }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  const meta = profileView
    ? { title: 'Hồ sơ quản trị' }
    : isRolesListRoute
      ? { title: 'Vai trò & Phân quyền' }
      : isAdminsListRoute
        ? { title: 'Quản trị viên' }
        : TAB_META[tab];

  const effectiveTab: Tab =
    orderCode ? 'orders'
    : isPromoRoute ? 'promotions'
    : isProductRoute ? 'products'
    : isCategoryRoute ? 'categories'
    : isCustomerRoute ? 'customers'
    : isReturnRoute ? 'returns'
    : isReviewRoute ? 'reviews'
    : (isRolesFormRoute || isRolesListRoute) ? 'roles'
    : isAdminsListRoute ? 'admins'
    : tab;

  const goTab = (key: Tab) => {
    if (!canTab(key, 'view')) return;
    setProfileView(false);
    setSidebarOpen(false);
    if (orderCode || isPromoRoute || isProductRoute || onEntitySubPage || isRolesListRoute || isAdminsListRoute) navigate('/admin', { state: { tab: key } });
    else setTab(key);
  };

  const routeAllowed = (() => {
    if (profileView) return true;
    if (orderCode) return can('orders', 'detail');
    if (isPromoRoute) {
      if (promoSubPage === 'new') return can('promotions', 'create');
      if (promoSubPage === 'edit') return can('promotions', 'edit');
      return can('promotions', 'detail');
    }
    if (isProductRoute) {
      if (productSubPage === 'new') return can('products', 'create');
      if (productSubPage === 'edit') return can('products', 'edit');
      return can('products', 'detail');
    }
    if (isCategoryRoute) {
      if (categorySubPage === 'new') return can('categories', 'create');
      if (categorySubPage === 'edit') return can('categories', 'edit');
      return can('categories', 'detail');
    }
    if (isCustomerRoute) {
      if (customerSubPage === 'edit') return can('customers', 'edit');
      return can('customers', 'detail');
    }
    if (isReturnRoute) return can('returns', 'detail');
    if (isReviewRoute) return can('reviews', 'detail');
    if (isRolesFormRoute) return can('admin_roles', roleEditId ? 'edit' : 'create');
    if (isRolesListRoute) return can('admin_roles', 'view');
    if (isAdminsListRoute) return can('admin_users', 'view');
    return canTab(tab, 'view');
  })();

  const navBadgeOf = (key: Tab): number | null =>
    key === 'returns' ? pendingReturnsCount : key === 'reviews' ? newReviewsCount : null;

  const showPagehead = !profileView && !orderCode && !onEntitySubPage && tab !== 'dashboard' && promoSubPage === 'list' && productSubPage === 'list';

  return (
    <AdminLayout
      profile={profile}
      effectiveTab={effectiveTab}
      firstAllowedTab={firstAllowedTab}
      can={can}
      canTab={canTab}
      goTab={goTab}
      navBadgeOf={navBadgeOf}
      openGroups={openGroups}
      toggleGroup={toggleGroup}
      sidebarHidden={sidebarHidden}
      setSidebarHidden={setSidebarHidden}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      navRef={navRef}
      navFadeTop={navFadeTop}
      navFadeBottom={navFadeBottom}
      sidebarUserMenuRef={sidebarUserMenuRef}
      sidebarUserMenuOpen={sidebarUserMenuOpen}
      setSidebarUserMenuOpen={setSidebarUserMenuOpen}
      userMenuRef={userMenuRef}
      avatarMenuOpen={avatarMenuOpen}
      setAvatarMenuOpen={setAvatarMenuOpen}
      notifOpen={notifOpen}
      setNotifOpen={setNotifOpen}
      notifs={notifs}
      notifLoading={notifLoading}
      unreadNotifCount={unreadNotifCount}
      loadNotifications={loadNotifications}
      markAllNotifRead={markAllNotifRead}
      onOpenProfile={(pwOpen) => { setProfilePwOpen(pwOpen); setProfileView(true); }}
      onOpenRoles={() => { setProfileView(false); navigate('/roles'); }}
      onRequestLogout={requestLogout}
      onToggleFullscreen={toggleFullscreen}
      showPagehead={showPagehead}
      pageTitle={meta.title}
      routeAllowed={routeAllowed}
    >
      <>
        {orderCode && (
          <OrderDetailPage
            canEdit={can('orders', 'edit')}
            onDataChanged={() => {
              void loadOrders();
              if (can('dashboard', 'view')) void loadDashboard();
            }}
          />
        )}

        {isPromoRoute && promoSubPage === 'new' && (
          <section className="sa-promo-page-wrap" data-testid="admin-promo-create-page">
            <PromoBreadcrumb current="Thêm mới" onBackToList={backToPromoList} />
            <PromoForm
              key="promo-create"
              variant="page"
              initial={promoCreateInitial}
              categories={categories}
              onSave={savePromo}
              onRequestClose={closePromoPage}
              mode="create"
            />
          </section>
        )}
        {isPromoRoute && promoSubPage === 'edit' && (
          promoResolveLoading ? (
            <p className="sa-muted-text" data-testid="admin-promo-loading">Đang tải khuyến mãi...</p>
          ) : !promoResolved ? (
            <section className="sa-promo-page" data-testid="admin-promo-not-found">
              <PromoBreadcrumb current="Chỉnh sửa" onBackToList={backToPromoList} />
              <p className="sa-error" role="alert">{promoResolveError ?? 'Không tìm thấy khuyến mãi.'}</p>
              <button type="button" className="sa-btn" onClick={backToPromoList}>Về danh sách khuyến mãi</button>
            </section>
          ) : (
            <section className="sa-promo-page-wrap" data-testid="admin-promo-edit-page">
              <PromoBreadcrumb current="Chỉnh sửa" onBackToList={backToPromoList} />
              <PromoForm
                key={`promo-edit-${promoResolved.id}`}
                variant="page"
                initial={promoFormInitial(promoResolved)}
                categories={categories}
                onSave={savePromo}
                onRequestClose={closePromoPage}
                mode="edit"
              />
            </section>
          )
        )}
        {isPromoRoute && promoSubPage === 'detail' && (
          promoResolveLoading ? (
            <p className="sa-muted-text" data-testid="admin-promo-loading">Đang tải khuyến mãi...</p>
          ) : !promoResolved ? (
            <section className="sa-promo-page" data-testid="admin-promo-not-found">
              <PromoBreadcrumb current="Chi tiết" onBackToList={backToPromoList} />
              <p className="sa-error" role="alert">{promoResolveError ?? 'Không tìm thấy khuyến mãi.'}</p>
              <button type="button" className="sa-btn" onClick={backToPromoList}>Về danh sách khuyến mãi</button>
            </section>
          ) : (
            <PromoDetailPage
              promo={promoResolved}
              onBackToList={backToPromoDetail}
              onEdit={can('promotions', 'edit') ? () => openPromoEdit(promoResolved) : undefined}
            />
          )
        )}
        {isPromoRoute && promoSubPage === 'usages' && (
          promoResolveLoading ? (
            <p className="sa-muted-text" data-testid="admin-promo-loading">Đang tải khuyến mãi...</p>
          ) : !promoResolved ? (
            <section className="sa-promo-page" data-testid="admin-promo-not-found">
              <PromoBreadcrumb current="Lượt sử dụng" onBackToList={backToPromoList} />
              <p className="sa-error" role="alert">{promoResolveError ?? 'Không tìm thấy khuyến mãi.'}</p>
              <button type="button" className="sa-btn" onClick={backToPromoList}>Về danh sách khuyến mãi</button>
            </section>
          ) : (
            <PromoUsagesPage promo={promoResolved} onBackToList={backToPromoDetail} />
          )
        )}

        {isProductRoute && productSubPage === 'new' && (
          <section className="sa-product-page-wrap" data-testid="admin-product-create-page">
            <ProductBreadcrumb current="Thêm mới" onBackToList={backToProductList} />
            <ProductForm
              key="product-create"
              variant="page"
              initial={productCreateInitial}
              categories={categories}
              onSave={saveProduct}
              onRequestClose={closeProductPage}
              mode="create"
            />
          </section>
        )}
        {isProductRoute && productSubPage === 'edit' && (
          productResolveLoading ? (
            <p className="sa-muted-text" data-testid="admin-product-loading">Đang tải sản phẩm...</p>
          ) : !productResolved ? (
            <section className="sa-product-page" data-testid="admin-product-not-found">
              <ProductBreadcrumb current="Chỉnh sửa" onBackToList={backToProductList} />
              <p className="sa-error" role="alert">{productResolveError ?? 'Không tìm thấy sản phẩm.'}</p>
              <button type="button" className="sa-btn" onClick={backToProductList}>Về danh sách sản phẩm</button>
            </section>
          ) : (
            <section className="sa-product-page-wrap" data-testid="admin-product-edit-page">
              <ProductBreadcrumb current="Chỉnh sửa" onBackToList={backToProductList} />
              <ProductForm
                key={`product-edit-${productResolved.id}`}
                variant="page"
                initial={productFormInitial(productResolved)}
                categories={categories}
                onSave={saveProduct}
                onRequestClose={closeProductPage}
                mode="edit"
              />
            </section>
          )
        )}
        {isProductRoute && productSubPage === 'detail' && (
          productResolveLoading ? (
            <p className="sa-muted-text" data-testid="admin-product-loading">Đang tải sản phẩm...</p>
          ) : !productResolved ? (
            <section className="sa-product-page" data-testid="admin-product-not-found">
              <ProductBreadcrumb current="Chi tiết sản phẩm" onBackToList={backToProductList} />
              <p className="sa-error" role="alert">{productResolveError ?? 'Không tìm thấy sản phẩm.'}</p>
              <button type="button" className="sa-btn" onClick={backToProductList}>Về danh sách sản phẩm</button>
            </section>
          ) : (
            <ProductDetailPage
              product={{ ...productResolved, imageUrls: productResolved.images }}
              onBackToList={backToProductDetail}
              onEdit={can('products', 'edit') ? () => openProductEdit(productResolved) : undefined}
            />
          )
        )}

        {isCategoryRoute && categorySubPage === 'new' && (
          <section className="sa-promo-page-wrap" data-testid="admin-category-create-page">
            <EntityBreadcrumb root="Quản lý danh mục" current="Thêm mới" onBackToList={backToCategoryList} />
            <CategoryForm
              key="category-create"
              variant="page"
              initial={categoryCreateInitial}
              onSave={saveCategoryPage}
              onRequestClose={closeCategoryPage}
              mode="create"
            />
          </section>
        )}
        {isCategoryRoute && categorySubPage === 'edit' && (
          catsLoading && !categoryResolved ? (
            <p className="sa-muted-text" data-testid="admin-category-loading">Đang tải danh mục...</p>
          ) : !categoryResolved ? (
            <section className="sa-promo-page" data-testid="admin-category-not-found">
              <EntityBreadcrumb root="Quản lý danh mục" current="Chỉnh sửa" onBackToList={backToCategoryList} />
              <p className="sa-error" role="alert">{categoryResolveError ?? 'Không tìm thấy danh mục.'}</p>
              <button type="button" className="sa-btn" onClick={backToCategoryList}>Về danh sách danh mục</button>
            </section>
          ) : (
            <section className="sa-promo-page-wrap" data-testid="admin-category-edit-page">
              <EntityBreadcrumb root="Quản lý danh mục" current="Chỉnh sửa" onBackToList={backToCategoryList} />
              <CategoryForm
                key={`category-edit-${categoryResolved.id}`}
                variant="page"
                initial={categoryFormInitial(categoryResolved)}
                onSave={saveCategoryPage}
                onRequestClose={closeCategoryPage}
                mode="edit"
              />
            </section>
          )
        )}
        {isCategoryRoute && categorySubPage === 'detail' && (
          catsLoading && !categoryResolved ? (
            <p className="sa-muted-text" data-testid="admin-category-loading">Đang tải danh mục...</p>
          ) : !categoryResolved ? (
            <section className="sa-promo-page" data-testid="admin-category-not-found">
              <EntityBreadcrumb root="Quản lý danh mục" current="Chi tiết" onBackToList={backToCategoryList} />
              <p className="sa-error" role="alert">{categoryResolveError ?? 'Không tìm thấy danh mục.'}</p>
              <button type="button" className="sa-btn" onClick={backToCategoryList}>Về danh sách danh mục</button>
            </section>
          ) : (
            <section className="sa-promo-page-wrap" data-testid="admin-category-detail-page">
              <EntityBreadcrumb root="Quản lý danh mục" current="Chi tiết" onBackToList={backToCategoryList} />
              <CategoryForm
                key={`category-view-${categoryResolved.id}`}
                variant="page"
                initial={categoryFormInitial(categoryResolved)}
                onSave={saveCategoryPage}
                onRequestClose={closeCategoryPage}
                mode="view"
                onSwitchToEdit={can('categories', 'edit') ? () => navigate(`/categories/${categoryResolved.code ?? categoryResolved.id}/edit`, { state: { categoryId: categoryResolved.id } }) : undefined}
              />
            </section>
          )
        )}

        {isCustomerRoute && customerSubPage === 'edit' && (
          customersLoading && !customerResolved ? (
            <p className="sa-muted-text" data-testid="admin-customer-loading">Đang tải khách hàng...</p>
          ) : !customerResolved ? (
            <section className="sa-promo-page" data-testid="admin-customer-not-found">
              <EntityBreadcrumb root="Quản trị" current="Chỉnh sửa" onBackToList={backToCustomerList} />
              <p className="sa-error" role="alert">{customerResolveError ?? 'Không tìm thấy khách hàng.'}</p>
              <button type="button" className="sa-btn" onClick={backToCustomerList}>Về danh sách khách hàng</button>
            </section>
          ) : (
            <section className="sa-promo-page-wrap" data-testid="admin-customer-edit-page">
              <EntityBreadcrumb root="Quản trị" current="Chỉnh sửa" onBackToList={backToCustomerList} />
              <CustomerForm
                key={`customer-edit-${customerResolved.id}`}
                variant="page"
                initial={customerFormInitial(customerResolved)}
                onSave={saveCustomerPage}
                onRequestClose={closeCustomerPage}
                mode="edit"
              />
            </section>
          )
        )}
        {isCustomerRoute && customerSubPage === 'detail' && (
          customersLoading && !customerResolved ? (
            <p className="sa-muted-text" data-testid="admin-customer-loading">Đang tải khách hàng...</p>
          ) : !customerResolved ? (
            <section className="sa-promo-page" data-testid="admin-customer-not-found">
              <EntityBreadcrumb root="Quản trị" current="Chi tiết" onBackToList={backToCustomerList} />
              <p className="sa-error" role="alert">{customerResolveError ?? 'Không tìm thấy khách hàng.'}</p>
              <button type="button" className="sa-btn" onClick={backToCustomerList}>Về danh sách khách hàng</button>
            </section>
          ) : (
            <section className="sa-promo-page-wrap" data-testid="admin-customer-detail-page">
              <EntityBreadcrumb root="Quản trị" current="Chi tiết" onBackToList={backToCustomerList} />
              <CustomerForm
                key={`customer-view-${customerResolved.id}`}
                variant="page"
                initial={customerFormInitial(customerResolved)}
                onSave={saveCustomerPage}
                onRequestClose={closeCustomerPage}
                mode="view"
                onSwitchToEdit={can('customers', 'edit') ? () => navigate(`/customers/${customerResolved.code ?? customerResolved.id}/edit`, { state: { customerId: customerResolved.id } }) : undefined}
              />
            </section>
          )
        )}

        {isReturnRoute && (
          returnsLoading && !returnResolved ? (
            <p className="sa-muted-text" data-testid="admin-return-loading">Đang tải yêu cầu trả hàng...</p>
          ) : !returnResolved ? (
            <section className="sa-promo-page" data-testid="admin-return-not-found">
              <EntityBreadcrumb root="Trả hàng" current="Chi tiết" onBackToList={backToReturnList} />
              <p className="sa-error" role="alert">{returnResolveError ?? 'Không tìm thấy yêu cầu trả hàng.'}</p>
              <button type="button" className="sa-btn" onClick={backToReturnList}>Về danh sách trả hàng</button>
            </section>
          ) : (
            <ReturnDetailPage
              key={returnResolved.id}
              ret={returnResolved}
              canEdit={can('returns', 'edit')}
              onBackToList={backToReturnDetail}
              onResolve={(r, approve, reason) => void resolveReturn(r, approve, reason)}
              onRecordRefund={r => { setRefundTarget(r); setRefundTxCode(''); setRefundError(null); }}
            />
          )
        )}

        {isReviewRoute && (
          reviewResolveLoading && !reviewResolved ? (
            <p className="sa-muted-text" data-testid="admin-review-loading">Đang tải đánh giá...</p>
          ) : !reviewResolved ? (
            <section className="sa-promo-page" data-testid="admin-review-not-found">
              <EntityBreadcrumb root="Đánh giá" current="Chi tiết" onBackToList={backToReviewList} />
              <p className="sa-error" role="alert">{reviewResolveError ?? 'Không tìm thấy đánh giá.'}</p>
              <button type="button" className="sa-btn" onClick={backToReviewList}>Về danh sách đánh giá</button>
            </section>
          ) : (
            <ReviewDetailPage
              key={reviewResolved.id}
              review={reviewResolved}
              onBackToList={backToReviewDetail}
              onDelete={can('reviews', 'delete') ? r => void requestDeleteReview(r) : undefined}
              onReply={can('reviews', 'edit') ? replyReview : undefined}
              onToggleVisibility={can('reviews', 'edit') ? toggleReviewVisibility : undefined}
            />
          )
        )}

        {!orderCode && profileView && profile && (
          <AdminProfilePage
            profile={profile}
            onSaveProfile={saveAdminProfile}
            onChangePassword={changeAdminPassword}
            onBack={() => setProfileView(false)}
            initialPwOpen={profilePwOpen}
          />
        )}

        {!profileView && !orderCode && !isProductRoute && !onEntitySubPage && !isRolesListRoute && !isAdminsListRoute && tab === 'dashboard' && (
          <AdminDashboard
            canView={m => can(m, 'view')}
            onNavigateTab={handleDashboardNavigate}
            onOpenOrder={order => { if (can('orders', 'detail')) openOrderDetail(order.id, order.orderDisplayCode ?? `#${order.orderCode}`); }}
            onOpenProduct={p => { if (can('products', 'view')) { setProductSearch(p.name); setTab('products'); void loadProducts({ search: p.name }); } }}
            onOpenPromotion={p => { if (can('promotions', 'view')) { setPromoSearch(p.code); setTab('promotions'); void loadPromos({ status: '' }); } }}
          />
        )}

        {!profileView && !orderCode && !isRolesFormRoute && !isRolesListRoute && !isAdminsListRoute && tab === 'orders' && (
          <OrdersListPage
            orders={orders}
            filteredOrders={filteredOrders}
            ordersPaging={ordersPaging}
            ordersLoading={ordersLoading}
            ordersError={ordersError}
            ordersHasFilter={ordersHasFilter}
            orderSearch={orderSearch}
            setOrderSearch={setOrderSearch}
            setOrderSearchDebounced={setOrderSearchDebounced}
            orderStatusFilter={orderStatusFilter}
            setOrderStatusFilter={setOrderStatusFilter}
            setOrdersPage={setOrdersPage}
            resetOrders={resetOrders}
            canViewDetail={can('orders', 'detail')}
            onOpenOrderDetail={id => openOrderDetail(id)}
          />
        )}

        {!profileView && !orderCode && !isProductRoute && !isRolesFormRoute && !isRolesListRoute && !isAdminsListRoute && tab === 'products' && (
          <ProductsListPage
            filteredProducts={filteredProducts}
            productsPaging={productsPaging}
            productsLoading={productsLoading}
            productsError={productsError}
            productsHasFilter={productsHasFilter}
            productSearch={productSearch}
            setProductSearch={setProductSearch}
            setProductSearchDebounced={setProductSearchDebounced}
            productCatFilter={productCatFilter}
            setProductCatFilter={setProductCatFilter}
            productStatusFilter={productStatusFilter}
            setProductStatusFilter={setProductStatusFilter}
            categories={categories}
            highlightId={highlightId}
            setProductsPage={setProductsPage}
            resetProducts={resetProducts}
            canCreate={can('products', 'create')}
            canDetail={can('products', 'detail')}
            canEdit={can('products', 'edit')}
            canDelete={can('products', 'delete')}
            onCreate={openProductCreate}
            onView={openProductView}
            onEdit={openProductEdit}
            onToggleStatus={(p, next) => void requestToggleProduct(p, next)}
            onDelete={p => void requestDeleteProduct(p)}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && !isRolesListRoute && !isAdminsListRoute && tab === 'categories' && (
          <CategoriesListPage
            categories={categories}
            filteredCategories={filteredCategories}
            categoriesPaging={categoriesPaging}
            catsLoading={catsLoading}
            catsError={catsError}
            categoriesHasFilter={categoriesHasFilter}
            catSearch={catSearch}
            setCatSearch={setCatSearch}
            setCatSearchDebounced={setCatSearchDebounced}
            catStatusFilter={catStatusFilter}
            setCatStatusFilter={setCatStatusFilter}
            highlightId={highlightId}
            setCategoriesPage={setCategoriesPage}
            resetCategories={resetCategories}
            canCreate={can('categories', 'create')}
            canDetail={can('categories', 'detail')}
            canEdit={can('categories', 'edit')}
            canDelete={can('categories', 'delete')}
            onCreate={openCategoryCreate}
            onView={openCategoryView}
            onEdit={openCategoryEdit}
            onToggleStatus={(c, next) => void requestToggleCategory(c, next)}
            onDelete={c => void requestDeleteCategory(c)}
          />
        )}

        {!profileView && !orderCode && !isRolesFormRoute && !isRolesListRoute && !isAdminsListRoute && tab === 'promotions' && promoSubPage === 'list' && (
          <PromotionsListPage
            filteredPromos={filteredPromos}
            promosPaging={promosPaging}
            promosLoading={promosLoading}
            promosError={promosError}
            promoSearch={promoSearch}
            setPromoSearch={setPromoSearch}
            promoStatusFilter={promoStatusFilter}
            setPromoStatusFilter={setPromoStatusFilter}
            highlightId={highlightId}
            setPromosPage={setPromosPage}
            resetPromos={resetPromos}
            canCreate={can('promotions', 'create')}
            canDetail={can('promotions', 'detail')}
            canEdit={can('promotions', 'edit')}
            canDelete={can('promotions', 'delete')}
            onCreate={openPromoCreate}
            onView={openPromoView}
            onEdit={openPromoEdit}
            onViewUsages={p => navigate(`/promotions/${p.code}/usages`)}
            onEnable={p => void requestEnablePromo(p)}
            onToggleDisable={p => void requestToggleDisablePromo(p)}
            onDelete={p => void requestDeletePromo(p)}
          />
        )}

        {!profileView && !orderCode && isRolesFormRoute && (
          <RoleFormPage
            roleId={roleEditId}
            onBack={() => navigate('/admin', { state: { tab: 'roles' } })}
            onSaved={() => navigate('/admin', { state: { tab: 'roles' } })}
            onSessionExpired={() => void showSessionExpired()}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && (isRolesListRoute || tab === 'roles') && (
          <RolesListSection
            canCreate={can('admin_roles', 'create')}
            canEdit={can('admin_roles', 'edit')}
            canDelete={can('admin_roles', 'delete')}
            onCreateRole={() => navigate('/roles/new')}
            onEditRole={role => navigate(`/roles/${role.id}/edit`)}
            onSessionExpired={() => void showSessionExpired()}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && (isAdminsListRoute || tab === 'admins') && (
          <AdminUsersSection
            currentAdminId={profile?.id}
            canCreate={can('admin_users', 'create')}
            canEdit={can('admin_users', 'edit')}
            onSessionExpired={() => void showSessionExpired()}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && !isRolesListRoute && !isAdminsListRoute && tab === 'customers' && (
          <CustomersListPage
            customers={customers}
            filteredCustomers={filteredCustomers}
            customersPaging={customersPaging}
            customersLoading={customersLoading}
            customersError={customersError}
            customersHasFilter={customersHasFilter}
            customerSearch={customerSearch}
            setCustomerSearch={setCustomerSearch}
            setCustomerSearchDebounced={setCustomerSearchDebounced}
            customerTierFilter={customerTierFilter}
            setCustomerTierFilter={setCustomerTierFilter}
            customerStatusFilter={customerStatusFilter}
            setCustomerStatusFilter={setCustomerStatusFilter}
            highlightId={highlightId}
            setCustomersPage={setCustomersPage}
            resetCustomers={resetCustomers}
            canDetail={can('customers', 'detail')}
            canEdit={can('customers', 'edit')}
            onView={openCustomerView}
            onEdit={openCustomerEdit}
            onToggleLock={c => void requestToggleCustomerLock(c)}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && !isRolesListRoute && !isAdminsListRoute && tab === 'reviews' && (
          <EvaluationsListPage
            reviews={reviews}
            reviewsLoading={reviewsLoading}
            reviewsError={reviewsError}
            reviewsHasFilter={reviewsHasFilter}
            reviewSearch={reviewSearch}
            setReviewSearch={setReviewSearch}
            setReviewSearchDebounced={setReviewSearchDebounced}
            reviewRatingFilter={reviewRatingFilter}
            setReviewRatingFilter={setReviewRatingFilter}
            reviewsPage={reviewsPage}
            reviewsTotalPages={reviewsTotalPages}
            reviewsTotalForPager={reviewsTotalForPager}
            goReviewsPage={goReviewsPage}
            resetReviews={resetReviews}
            canDetail={can('reviews', 'detail')}
            canDelete={can('reviews', 'delete')}
            onOpenReviewDetail={openReviewDetail}
            onDeleteReview={r => void requestDeleteReview(r)}
          />
        )}

        {!profileView && !orderCode && !isRolesFormRoute && !isRolesListRoute && !isAdminsListRoute && tab === 'membership' && (
          <MembershipAdminPage
            tiersLoading={tiersLoading}
            tiersError={tiersError}
            tierDraft={tierDraft}
            setTierDraft={setTierDraft}
            selectedTier={selectedTier}
            setSelectedTier={setSelectedTier}
            canEdit={can('membership', 'edit')}
            resetMembers={resetMembers}
            loadTiers={loadTiers}
            saveTiers={saveTiers}
            adjustId={adjustId}
            setAdjustId={setAdjustId}
            adjustPointsValue={adjustPointsValue}
            setAdjustPointsValue={setAdjustPointsValue}
            adjustReason={adjustReason}
            setAdjustReason={setAdjustReason}
            adjustError={adjustError}
            adjustBusy={adjustBusy}
            adjustPoints={adjustPoints}
          />
        )}

        {!profileView && !orderCode && !onEntitySubPage && !isRolesListRoute && !isAdminsListRoute && tab === 'returns' && (
          <ReturnsListPage
            returnsList={returnsList}
            filteredReturns={filteredReturns}
            returnsPaging={returnsPaging}
            returnsLoading={returnsLoading}
            returnsError={returnsError}
            returnsHasFilter={returnsHasFilter}
            returnSearch={returnSearch}
            setReturnSearch={setReturnSearch}
            setReturnSearchDebounced={setReturnSearchDebounced}
            returnStatusFilter={returnStatusFilter}
            setReturnStatusFilter={setReturnStatusFilter}
            setReturnsPage={setReturnsPage}
            resetReturns={resetReturns}
            canDetail={can('returns', 'detail')}
            canEdit={can('returns', 'edit')}
            onOpenReturnDetail={openReturnDetail}
            onOpenRecordRefund={r => { setRefundTarget(r); setRefundTxCode(''); setRefundError(null); }}
          />
        )}

        {!profileView && !orderCode && !isRolesFormRoute && !isRolesListRoute && !isAdminsListRoute && tab === 'logs' && (
          <AuditLogsPage
            filteredAudit={filteredAudit}
            auditPaging={auditPaging}
            auditLoading={auditLoading}
            auditError={auditError}
            auditSearch={auditSearch}
            setAuditSearch={setAuditSearch}
            auditDateFromInput={auditDateFromInput}
            setAuditDateFromInput={setAuditDateFromInput}
            auditDateToInput={auditDateToInput}
            setAuditDateToInput={setAuditDateToInput}
            auditDateFrom={auditDateFrom}
            setAuditDateFrom={setAuditDateFrom}
            auditDateTo={auditDateTo}
            setAuditDateTo={setAuditDateTo}
            setAuditPage={setAuditPage}
            resetAudit={resetAudit}
          />
        )}

        {refundTarget && (
          <FormShell
            width={680}
            testid="admin-refund-record-modal"
            title={`Ghi nhận hoàn tiền — ${refundTarget.orderDisplayCode ?? refundTarget.orderId}`}
            onClose={() => { setRefundTarget(null); setRefundTxCode(''); setRefundError(null); }}
            footer={(
              <>
                <button type="button" className="sa-btn sa-btn-ghost" onClick={() => { setRefundTarget(null); setRefundTxCode(''); setRefundError(null); }}>Hủy</button>
                <button type="button" className="sa-btn" data-testid="admin-refund-record-confirm-btn" onClick={() => void recordRefund()}>Xác nhận đã hoàn tiền</button>
              </>
            )}
          >
            <KvRow label="Sản phẩm" value={<strong>{refundTarget.productName} × {refundTarget.quantity}</strong>} />
            <KvRow label="Số tiền hoàn" value={refundTarget.refundAmount ? fmtMoney(refundTarget.refundAmount) : '—'} />
            <KvRow label="Trạng thái hoàn tiền" value={refundTarget.refundStatus ?? '—'} />
            <p className="sa-muted-text">Nhập mã giao dịch hoàn tiền thực tế (3–100 ký tự) để chuyển bản ghi hoàn tiền sang “Đã hoàn tiền”.</p>
            {refundError && <p className="sa-error">{refundError}</p>}
            <input className="sa-input" placeholder="Mã giao dịch hoàn tiền" value={refundTxCode} onChange={e => setRefundTxCode(e.target.value)} data-testid="admin-refund-transaction-input" />
          </FormShell>
        )}
      </>
    </AdminLayout>
  );
}
