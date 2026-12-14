import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { Navigate, Route, Routes, useLocation, useMatch, useNavigate } from 'react-router-dom';
import {
  ApiResponse,
  AppRoute,
  AuthResult,
  CartItem,
  Category,
  CheckoutResult,
  NotificationItem,
  OrderHistory,
  Product,
  ProductDetail,
  ServerCartDto,
  User,
  Voucher,
} from '../../Shared/types';
import {
  clearToken,
  getToken,
  GUEST_CART_STORAGE_KEY,
  newIdempotencyKey,
  setSessionExpiredHandler,
  setToken,
} from '../../Shared/utils/api';
import { AboutPage, PromotionsPage } from './components/common/BrandAndPromoPages';
import { NotFoundPage } from './components/common/NotFoundPage';
import {
  changePasswordApi,
  fetchAdminProfile,
  fetchAuthMe,
  loginApi,
  logoutApi,
  registerApi,
  setPasswordApi,
  updateProfileApi,
} from './features/auth/api/authApi';
import { AuthPage } from './features/auth/pages/AuthPage';
import { ProfilePage } from './features/auth/pages/ProfilePage';
import {
  ChangePasswordErrors,
  RegisterFieldErrors,
  RegisterFormValues,
} from './features/auth/types/auth.types';
import {
  addServerCartItemApi,
  applyVoucherApi,
  clearGuestCartStorage,
  fetchServerCartApi,
  fetchVouchersApi,
  mapServerCart,
  mergeGuestCartApi,
  readGuestCart,
  removeServerCartItemApi,
  updateServerCartItemApi,
} from './features/cart/api/cartApi';
import { CartPage } from './features/cart/pages/CartPage';
import {
  AppliedVoucher,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
} from './features/cart/types/cart.types';
import {
  checkoutOrderApi,
  fetchPaymentStatusApi,
  saveDefaultAddressApi,
} from './features/checkout/api/checkoutApi';
import { MockPayOSStandalonePage } from './features/checkout/pages/MockPayOSStandalonePage';
import { PaymentSuccessPage } from './features/checkout/pages/PaymentSuccessPage';
import { PayOSPaymentPage } from './features/checkout/pages/PayOSPaymentPage';
import {
  CheckoutFormValues,
  EmbeddedPaymentModalState,
} from './features/checkout/types/checkout.types';
import { fetchMembershipPointsApi } from './features/membership/api/membershipApi';
import { MembershipPage } from './features/membership/pages/MembershipPage';
import { MembershipPointsSummary } from './features/membership/types/membership.types';
import {
  fetchNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from './features/notifications/api/notificationsApi';
import {
  cancelOrderApi,
  confirmReceivedOrderApi,
  createReturnRequestApi,
  fetchOrderDetailApi,
  fetchOrderHistoryApi,
  fetchOrdersPageApi,
} from './features/orders/api/ordersApi';
import { OrdersPage } from './features/orders/pages/OrdersPage';
import { ORDERS_PAGE_SIZE } from './features/orders/types/orders.types';
import {
  fetchCategoriesApi,
  fetchProductDetailApi,
  fetchProductsPageApi,
} from './features/products/api/productsApi';
import { ProductCard } from './features/products/components/ProductCard';
import { HomePage } from './features/products/pages/HomePage';
import { ProductDetailPage } from './features/products/pages/ProductDetailPage';
import { ProductsPage } from './features/products/pages/ProductsPage';
import {
  CATALOG_PAGE_SIZE,
  HERO_SLIDES,
  PRICE_PRESETS,
  SortOrder,
} from './features/products/types/products.types';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { ShopLayout } from './layouts/ShopLayout';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_NOTIFICATIONS,
  FALLBACK_PRODUCTS,
  FALLBACK_VOUCHERS,
} from './mockData';
import { formatPrice } from './utils/formatters';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [authInitialized, setAuthInitialized] = useState(false);

  const productMatch = useMatch('/product/:id');
  const matchedProductId = productMatch?.params?.id;

  const paymentMatch = useMatch('/payment/:orderCode');
  const matchedPaymentOrderCode = paymentMatch?.params?.orderCode;

  const lastLoadedProductIdRef = useRef<string | null>(null);
  const pathnameRef = useRef(location.pathname);
  useEffect(() => {
    pathnameRef.current = location.pathname;
  }, [location.pathname]);

  // Catalog state
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [priceFromText, setPriceFromText] = useState('');
  const [priceToText, setPriceToText] = useState('');
  const [priceRange, setPriceRange] = useState<{ from: number | null; to: number | null }>({ from: null, to: null });
  const [priceFilterError, setPriceFilterError] = useState<string | null>(null);
  const [activePricePreset, setActivePricePreset] = useState<number | null>(null);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogHasNext, setCatalogHasNext] = useState(false);
  const [catalogKnownTotal, setCatalogKnownTotal] = useState<number | null>(null);
  const catalogRequestSeq = useRef(0);

  // Hero carousel & Flash sale timer
  const [heroSlide, setHeroSlide] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroSlide(prev => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  const [flashNow, setFlashNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setFlashNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Product Detail state
  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null);
  const [productDetailLoading, setProductDetailLoading] = useState(false);
  const [productNotFound, setProductNotFound] = useState(false);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [detailTab, setDetailTab] = useState<'desc' | 'ingredients' | 'policy'>('desc');
  const [profileSection, setProfileSection] = useState<'info' | 'addresses' | 'password'>('info');

  // Cart & Voucher state
  const [cart, setCart] = useState<CartItem[]>(() => readGuestCart());
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<AppliedVoucher | null>(null);
  const [voucherMessage, setVoucherMessage] = useState<string | null>(null);

  // Checkout state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [showPriceChangedNotice, setShowPriceChangedNotice] = useState(false);
  const [ackedPriceSignature, setAckedPriceSignature] = useState('');
  const [lastOrderAddress, setLastOrderAddress] = useState('');
  const checkoutIdemKeyRef = useRef<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string>('Pending');
  const [timeLeft, setTimeLeft] = useState<number>(15 * 60);
  const [embeddedPaymentModal, setEmbeddedPaymentModal] = useState<EmbeddedPaymentModalState | null>(null);

  // Orders state
  const [orderHistory, setOrderHistory] = useState<OrderHistory[]>([]);
  const [, setOrderHistoryLoading] = useState(false);
  const [ordersList, setOrdersList] = useState<OrderHistory[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersPageNum, setOrdersPageNum] = useState(1);
  const [ordersHasNext, setOrdersHasNext] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderHistory | null>(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<OrderHistory | null>(null);
  const [cancelReasonChoice, setCancelReasonChoice] = useState('Đổi ý, không muốn mua nữa');
  const [cancelReasonText, setCancelReasonText] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccessCode, setCancelSuccessCode] = useState<string | null>(null);
  const [confirmReceivedBusy, setConfirmReceivedBusy] = useState(false);
  const [returnTarget, setReturnTarget] = useState<OrderHistory | null>(null);
  const [returnProductId, setReturnProductId] = useState('');
  const [returnQty, setReturnQty] = useState(1);
  const [returnReason, setReturnReason] = useState('Sản phẩm lỗi / hư hỏng');
  const [returnNote, setReturnNote] = useState('');
  const [returnBusy, setReturnBusy] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);
  const ordersRequestSeq = useRef(0);

  // Profile & Password state
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNameError, setProfileNameError] = useState<string | null>(null);
  const [profilePhoneError, setProfilePhoneError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);

  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');
  const [cpErrors, setCpErrors] = useState<ChangePasswordErrors>({});
  const [cpSuccess, setCpSuccess] = useState(false);
  const [cpBusy, setCpBusy] = useState(false);

  const [setPasswordValue, setSetPasswordValue] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');
  const [setPasswordError, setSetPasswordError] = useState<string | null>(null);
  const [setPasswordDone, setSetPasswordDone] = useState(false);
  const [settingPassword, setSettingPassword] = useState(false);

  // Auth & Membership points state
  const [user, setUser] = useState<User | null>(null);
  const [pointsToUse, setPointsToUse] = useState(0);
  const [membershipPoints, setMembershipPoints] = useState<MembershipPointsSummary | null>(null);
  const [, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginEmailError, setLoginEmailError] = useState<string | null>(null);
  const [loginPasswordError, setLoginPasswordError] = useState<string | null>(null);
  const [registerFieldErrors, setRegisterFieldErrors] = useState<RegisterFieldErrors>({});
  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Account dropdown
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const accountDropdownRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target as Node)) {
        setIsAccountDropdownOpen(false);
      }
    };
    if (isAccountDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAccountDropdownOpen]);

  const { theme, toggleTheme } = useTheme();
  const { toastAlert, showToast } = useToast();

  // Notifications & SignalR
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const signalRConnection = useRef<signalR.HubConnection | null>(null);

  // Sync profile form with user session
  useEffect(() => {
    if (user) {
      setProfileFullName(user.fullName);
      if (user.phoneNumber) setProfilePhone(user.phoneNumber);
      if (user.email) setProfileEmail(user.email);
    } else {
      setProfileFullName('');
      setProfilePhone('');
      setProfileEmail('');
    }
  }, [user]);

  // Persist guest cart in localStorage when unauthenticated
  useEffect(() => {
    if (!authInitialized || user) return;
    try {
      window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* bỏ qua */
    }
  }, [cart, user, authInitialized]);

  // 401 handler (CN-02 E3)
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setCart(readGuestCart());
      setSessionExpired(true);
      const path = pathnameRef.current;
      if (path.startsWith('/cart') || path.startsWith('/orders') || path.startsWith('/profile') || path.startsWith('/payment')) {
        sessionStorage.setItem('dafl_return_route', path);
      }
      navigate('/login');
    });
    return () => setSessionExpiredHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initial load
  useEffect(() => {
    fetchCategories();
    fetchVouchers();
    fetchUserSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Admin check for Header
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      try {
        sessionStorage.removeItem('dafl_admin_checked');
        sessionStorage.removeItem('dafl_is_admin');
      } catch { /* bỏ qua */ }
      return;
    }
    try {
      if (sessionStorage.getItem('dafl_admin_checked') === '1') {
        setIsAdmin(sessionStorage.getItem('dafl_is_admin') === '1');
        return;
      }
    } catch { /* bỏ qua */ }
    let cancelled = false;
    (async () => {
      try {
        const { body } = await fetchAdminProfile();
        const ok = !!body?.success && body.data != null && (body.data.role === 'SuperAdmin' || body.data.role === 'Admin');
        if (cancelled) return;
        setIsAdmin(ok);
        try {
          sessionStorage.setItem('dafl_admin_checked', '1');
          sessionStorage.setItem('dafl_is_admin', ok ? '1' : '0');
        } catch { /* bỏ qua */ }
      } catch {
        /* offline */
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Orders synchronization
  useEffect(() => {
    if (user) {
      fetchOrdersPage(ordersPageNum, orderStatusFilter);
      fetchOrderHistory();
    } else {
      setOrdersList([]);
      setSelectedOrder(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, ordersPageNum, orderStatusFilter]);

  useEffect(() => {
    setOrdersPageNum(1);
    setCancelSuccessCode(null);
  }, [orderStatusFilter]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const applyPriceFilterNow = (fromText: string = priceFromText, toText: string = priceToText) => {
    const from = fromText.trim() === '' ? null : Number(fromText.replace(/[^\d]/g, ''));
    const to = toText.trim() === '' ? null : Number(toText.replace(/[^\d]/g, ''));
    if (from !== null && to !== null && from > to) {
      setPriceFilterError('Giá bắt đầu không được lớn hơn giá đến.');
      return;
    }
    setPriceFilterError(null);
    setPriceRange(prev => (prev.from === from && prev.to === to ? prev : { from, to }));
  };

  const applyPricePreset = (index: number) => {
    if (activePricePreset === index) {
      setActivePricePreset(null);
      setPriceFromText('');
      setPriceToText('');
      applyPriceFilterNow('', '');
      return;
    }
    const preset = PRICE_PRESETS[index];
    setPriceFromText(preset.from);
    setPriceToText(preset.to);
    setActivePricePreset(index);
    applyPriceFilterNow(preset.from, preset.to);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const from = priceFromText.trim() === '' ? null : Number(priceFromText.replace(/[^\d]/g, ''));
      const to = priceToText.trim() === '' ? null : Number(priceToText.replace(/[^\d]/g, ''));
      if (from !== null && to !== null && from > to) {
        setPriceFilterError('Giá bắt đầu không được lớn hơn giá đến.');
        return;
      }
      setPriceFilterError(null);
      setPriceRange(prev => (prev.from === from && prev.to === to ? prev : { from, to }));
    }, 500);
    return () => clearTimeout(timer);
  }, [priceFromText, priceToText]);

  useEffect(() => {
    setCatalogPage(1);
  }, [selectedCategory, debouncedSearch, sortOrder, priceRange]);

  useEffect(() => {
    fetchProductsPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, debouncedSearch, sortOrder, priceRange, catalogPage]);

  // Cart page synchronization
  useEffect(() => {
    if (location.pathname !== '/cart') return;
    if (!checkoutIdemKeyRef.current) {
      checkoutIdemKeyRef.current = newIdempotencyKey();
    }
    if (user) {
      loadServerCart();
    } else if (authInitialized) {
      syncGuestCartFromServer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, user?.id]);

  // SignalR Real-time WebSocket connection
  useEffect(() => {
    const hubUrl = `${API_BASE || 'http://localhost:5000'}/hubs/notifications`;
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => getToken() || '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    connection.on('ReceiveNotification', (notif: any) => {
      const newNotif: NotificationItem = {
        id: notif.id || 'notif-' + Date.now(),
        title: notif.title || 'Thông báo mới',
        message: notif.message || '',
        type: notif.type || 'System',
        isRead: false,
        createdAt: notif.createdAt || new Date().toISOString(),
      };
      setNotifications(prev => [newNotif, ...prev]);
      showToast(newNotif.title, newNotif.message, newNotif.type);
    });

    connection.on('ReceiveOrderStatusUpdate', (code: number, status: string, message: string) => {
      if (checkoutResult && checkoutResult.orderCode === code) {
        setOrderStatus(status);
      }
      if (embeddedPaymentModal && embeddedPaymentModal.orderCode === code && status === 'Paid') {
        setEmbeddedPaymentModal(null);
      }
      if (checkoutResult?.orderCode === code || embeddedPaymentModal?.orderCode === code) {
        showToast(`Đơn hàng #${code} cập nhật`, message, 'Order');
      }
      if (user) fetchOrderHistory();
    });

    connection.start()
      .then(() => {
        signalRConnection.current = connection;
      })
      .catch(err => {
        console.warn('[SignalR] NotificationHub not reachable, continuing in local mode:', err);
      });

    return () => {
      connection.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutResult, embeddedPaymentModal, user?.id]);

  // Timer countdown for PayOS stock reservation
  useEffect(() => {
    if (!checkoutResult || orderStatus === 'Paid') return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setOrderStatus('Expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [checkoutResult, orderStatus]);

  // Poll order payment status
  useEffect(() => {
    if (!checkoutResult || orderStatus === 'Paid' || orderStatus === 'Expired') return;
    const pollInterval = setInterval(async () => {
      try {
        const json = await fetchPaymentStatusApi(checkoutResult.orderCode);
        if (json.success && json.data.status === 'Paid') {
          setOrderStatus('Paid');
          fetchOrderHistory();
          clearInterval(pollInterval);
        }
      } catch (err) {
        console.error('Status poll error:', err);
      }
    }, 3000);
    return () => clearInterval(pollInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutResult, orderStatus]);

  // Data Fetching Helpers
  const fetchCategories = async () => {
    try {
      const json = await fetchCategoriesApi();
      if (json.success && json.data && json.data.length > 0) {
        setCategories(json.data);
      } else {
        setCategories(FALLBACK_CATEGORIES);
      }
    } catch {
      setCategories(FALLBACK_CATEGORIES);
    }
  };

  const fetchVouchers = async () => {
    try {
      const json = await fetchVouchersApi();
      if (json.success && json.data && json.data.length > 0) {
        setVouchers(json.data);
      } else {
        setVouchers(FALLBACK_VOUCHERS);
      }
    } catch {
      setVouchers(FALLBACK_VOUCHERS);
    }
  };

  const fetchProductsPage = async () => {
    const seq = ++catalogRequestSeq.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(catalogPage));
      params.append('pageSize', String(CATALOG_PAGE_SIZE + 1));
      if (selectedCategory) params.append('categoryId', selectedCategory);
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (priceRange.from !== null) params.append('priceFrom', String(priceRange.from));
      if (priceRange.to !== null) params.append('priceTo', String(priceRange.to));
      if (sortOrder !== 'newest') params.append('sort', sortOrder);

      const json = await fetchProductsPageApi(params);
      if (seq !== catalogRequestSeq.current) return;
      if (json.success && Array.isArray(json.data)) {
        setCatalogHasNext(json.data.length > CATALOG_PAGE_SIZE);
        setProducts(json.data.slice(0, CATALOG_PAGE_SIZE));
        setCatalogKnownTotal(null);
      } else {
        applyFallbackCatalog();
      }
    } catch {
      if (seq !== catalogRequestSeq.current) return;
      applyFallbackCatalog();
    } finally {
      if (seq === catalogRequestSeq.current) setLoading(false);
    }
  };

  const applyFallbackCatalog = () => {
    let filtered = [...FALLBACK_PRODUCTS];
    if (selectedCategory) filtered = filtered.filter(p => p.categoryId === selectedCategory);
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    if (priceRange.from !== null) filtered = filtered.filter(p => p.price >= (priceRange.from as number));
    if (priceRange.to !== null) filtered = filtered.filter(p => p.price <= (priceRange.to as number));
    if (sortOrder === 'price-asc') filtered.sort((a, b) => a.price - b.price);
    if (sortOrder === 'price-desc') filtered.sort((a, b) => b.price - a.price);
    setCatalogKnownTotal(filtered.length);
    setCatalogHasNext(catalogPage * CATALOG_PAGE_SIZE < filtered.length);
    const start = (catalogPage - 1) * CATALOG_PAGE_SIZE;
    setProducts(filtered.slice(start, start + CATALOG_PAGE_SIZE));
  };

  const clearCatalogFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setPriceFromText('');
    setPriceToText('');
    setPriceFilterError(null);
    setPriceRange({ from: null, to: null });
    setSortOrder('newest');
    setCatalogPage(1);
  };

  const applyAuthenticatedUser = (authUser: User) => {
    setUser(authUser);
    setCustomerName(authUser.fullName);
    setCustomerEmail(authUser.email);
    if (authUser.phoneNumber) setCustomerPhone(authUser.phoneNumber);
    if (authUser.address) setShippingAddress(authUser.address);
  };

  // Membership points balance
  useEffect(() => {
    if (!user?.id) {
      setMembershipPoints(null);
      setPointsToUse(0);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { body } = await fetchMembershipPointsApi();
        if (!cancelled && body?.success && body.data) {
          setMembershipPoints({
            availablePoints: body.data.availablePoints ?? 0,
            maxPointsPercent: body.data.maxPointsPercent ?? 0,
            tierLabel: body.data.tierLabel ?? '',
          });
        }
      } catch {
        if (!cancelled) setMembershipPoints(null);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const fetchUserSession = async () => {
    const token = getToken();
    if (!token) {
      setAuthInitialized(true);
      return;
    }
    try {
      const { body } = await fetchAuthMe();
      if (body?.success && body.data) {
        applyAuthenticatedUser(body.data);
        await loadServerCart();
      } else if (body) {
        clearToken();
        setSessionExpired(true);
      }
    } catch {
      console.warn('Auth check offline');
    } finally {
      setAuthInitialized(true);
    }
  };

  const fetchNotifications = async () => {
    try {
      const json = await fetchNotificationsApi(user?.id);
      if (json.success && json.data && json.data.length > 0) {
        setNotifications(json.data);
      } else {
        setNotifications(FALLBACK_NOTIFICATIONS);
      }
    } catch {
      setNotifications(FALLBACK_NOTIFICATIONS);
    }
  };

  // Product Detail
  const loadProductDetailById = async (productId: string) => {
    if (lastLoadedProductIdRef.current === productId && selectedProduct?.id === productId) {
      return;
    }
    lastLoadedProductIdRef.current = productId;
    setDetailQuantity(1);
    setProductDetailLoading(true);
    setProductNotFound(false);
    if (selectedProduct?.id !== productId) {
      setSelectedProduct(null);
    }
    try {
      const json = await fetchProductDetailApi(productId);
      if (json.success && json.data && typeof json.data === 'object' && 'id' in json.data) {
        setSelectedProduct({ ...json.data, evaluations: json.data.evaluations || [] });
      } else {
        setSelectedProduct(null);
        setProductNotFound(true);
      }
    } catch {
      const found = (products.length ? products : FALLBACK_PRODUCTS).find(p => p.id === productId);
      if (found) {
        setSelectedProduct({ ...found, evaluations: [] });
      } else {
        setSelectedProduct(null);
        setProductNotFound(true);
      }
    } finally {
      setProductDetailLoading(false);
    }
  };

  const openProductDetail = (product: Product) => {
    setSelectedProduct({ ...product, evaluations: [] });
    setDetailQuantity(1);
    navigateTo('product', product.id);
  };

  // Cart & Voucher
  const applyServerCart = useCallback((dto: ServerCartDto) => {
    setCart(prev => mapServerCart(dto, prev));
    if (dto.notice) {
      showToast('Số lượng đã được điều chỉnh', dto.notice, 'System');
    }
  }, [showToast]);

  const loadServerCart = useCallback(async () => {
    try {
      const { body } = await fetchServerCartApi();
      if (body?.success && body.data) {
        setCart(prev => mapServerCart(body.data as ServerCartDto, prev));
      }
    } catch {
      /* offline */
    }
  }, []);

  const syncGuestCartFromServer = async () => {
    const current = readGuestCart();
    if (current.length === 0) return;
    const synced = await Promise.all(current.map(async item => {
      try {
        const json = await fetchProductDetailApi(item.product.id);
        if (json.success && json.data && typeof json.data === 'object' && 'id' in json.data) {
          const fresh = json.data;
          const priceChanged = fresh.price !== item.product.price;
          return {
            ...item,
            product: {
              ...item.product,
              price: fresh.price,
              availableStock: fresh.availableStock,
              imageUrl: fresh.imageUrl || item.product.imageUrl,
              name: fresh.name,
            },
            isAvailable: fresh.availableStock > 0 ? item.isAvailable : false,
            priceChanged: priceChanged || item.priceChanged,
            previousPrice: priceChanged ? item.product.price : item.previousPrice,
          } as CartItem;
        }
        return { ...item, isAvailable: false };
      } catch {
        return item;
      }
    }));
    setCart(synced);
  };

  const toastAddedToCart = (product: Product) => {
    showToast('Đã thêm vào giỏ hàng', `Đã thêm ${product.name} vào giỏ hàng.`, 'Cart', 'cart-added-toast');
  };

  const addToGuestCart = (product: Product, qty: number) => {
    const stock = product.availableStock;
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        const requested = existing.quantity + qty;
        const clamped = typeof stock === 'number' && stock >= 0 ? Math.min(requested, stock) : requested;
        if (clamped < requested) {
          showToast('Số lượng đã được điều chỉnh', `Chỉ còn ${stock} sản phẩm.`, 'System');
        }
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: Math.max(1, clamped) } : item
        );
      }
      const initialQty = typeof stock === 'number' && stock > 0 ? Math.min(qty, stock) : qty;
      if (initialQty < qty) {
        showToast('Số lượng đã được điều chỉnh', `Chỉ còn ${stock} sản phẩm.`, 'System');
      }
      return [...prev, { product, quantity: Math.max(1, initialQty) }];
    });
    toastAddedToCart(product);
  };

  const addToCart = async (product: Product, qty: number = 1) => {
    setCheckoutResult(null);
    setOrderStatus('Pending');
    if (!user) {
      addToGuestCart(product, qty);
      return;
    }
    try {
      const { body } = await addServerCartItemApi(product.id, qty);
      if (body?.success && body.data) {
        applyServerCart(body.data);
        if (!body.data.notice) toastAddedToCart(product);
      } else if (body) {
        showToast('Không thêm được vào giỏ', body.message || 'Vui lòng thử lại.', 'System');
      } else {
        addToGuestCart(product, qty);
      }
    } catch {
      showToast('Không thêm được vào giỏ', 'Không thể kết nối đến máy chủ. Vui lòng thử lại.', 'System');
    }
  };

  const handleBuyNow = async (product: Product, qty: number = 1) => {
    setCheckoutResult(null);
    setOrderStatus('Pending');
    if (!user) {
      addToGuestCart(product, qty);
      sessionStorage.setItem('dafl_return_route', '/cart');
      navigate('/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    await addToCart(product, qty);
    navigateTo('cart');
  };

  const setCartQuantity = async (productId: string, nextQty: number) => {
    const item = cart.find(entry => entry.product.id === productId);
    if (!item || nextQty < 1) return;
    if (!user) {
      const stock = item.product.availableStock;
      const clamped = typeof stock === 'number' && stock >= 0 ? Math.min(nextQty, stock) : nextQty;
      if (clamped < nextQty) {
        showToast('Số lượng đã được điều chỉnh', `Chỉ còn ${stock} sản phẩm.`, 'System');
      }
      setCart(prev => prev.map(entry =>
        entry.product.id === productId ? { ...entry, quantity: Math.max(1, clamped) } : entry
      ));
      return;
    }
    if (!item.serverItemId) return;
    try {
      const { body } = await updateServerCartItemApi(item.serverItemId, nextQty);
      if (body?.success && body.data) applyServerCart(body.data);
      else if (body) showToast('Không cập nhật được giỏ', body.message || 'Vui lòng thử lại.', 'System');
    } catch {
      showToast('Không cập nhật được giỏ', 'Không thể kết nối đến máy chủ.', 'System');
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const item = cart.find(entry => entry.product.id === productId);
    if (!item) return;
    void setCartQuantity(productId, item.quantity + delta);
  };

  const removeCartItem = async (productId: string) => {
    const item = cart.find(entry => entry.product.id === productId);
    if (!item) return;
    if (!user) {
      setCart(prev => prev.filter(entry => entry.product.id !== productId));
      return;
    }
    if (!item.serverItemId) return;
    try {
      const { body } = await removeServerCartItemApi(item.serverItemId);
      if (body?.success && body.data) applyServerCart(body.data);
      else if (body) showToast('Không xóa được sản phẩm', body.message || 'Vui lòng thử lại.', 'System');
    } catch {
      showToast('Không xóa được sản phẩm', 'Không thể kết nối đến máy chủ.', 'System');
    }
  };

  // Cart & totals calculations
  const orderableItems = cart.filter(item => item.isAvailable !== false);
  const rawSubTotal = orderableItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const discountAmount = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const shippingFeeEstimate = orderableItems.length === 0 || rawSubTotal >= FREE_SHIPPING_THRESHOLD || appliedVoucher?.code === 'FREESHIP'
    ? 0
    : SHIPPING_FEE;
  const goodsAfterVoucher = Math.max(0, rawSubTotal - discountAmount);
  const maxPointsAllowed = membershipPoints && appliedVoucher?.code !== 'FORDEV'
    ? Math.min(
        membershipPoints.availablePoints,
        Math.floor((goodsAfterVoucher * membershipPoints.maxPointsPercent) / 100 / 1000),
      )
    : 0;
  const pointsToUseClamped = Math.max(0, Math.min(pointsToUse, maxPointsAllowed));
  const pointsDiscount = pointsToUseClamped * 1000;
  const finalTotal = Math.max(0, rawSubTotal - discountAmount - pointsDiscount) + shippingFeeEstimate;
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleApplyVoucher = async (codeToApply?: string) => {
    const code = (codeToApply || voucherCodeInput).trim().toUpperCase();
    if (!code) return;

    try {
      const json = await applyVoucherApi(code, rawSubTotal);
      if (json.success && json.data) {
        setAppliedVoucher({
          code: json.data.code,
          discountAmount: json.data.discountAmount,
        });
        setVoucherMessage(json.data.message);
      } else if (json && json.message) {
        setAppliedVoucher(null);
        setVoucherMessage(json.message);
      } else {
        applyLocalVoucher(code);
      }
    } catch {
      applyLocalVoucher(code);
    }
  };

  const applyLocalVoucher = (code: string) => {
    const v = (vouchers.length ? vouchers : FALLBACK_VOUCHERS).find(x => x.code === code);
    if (!v) {
      setVoucherMessage('Mã giảm giá không hợp lệ.');
      return;
    }
    if (rawSubTotal < v.minOrderAmount) {
      setVoucherMessage(`Đơn hàng tối thiểu cần đạt ${formatPrice(v.minOrderAmount)} để áp dụng mã này.`);
      return;
    }
    let disc = 0;
    if (v.code === 'FORDEV') {
      disc = Math.max(0, rawSubTotal - 2000);
    } else if (v.discountType === 'Percentage') {
      disc = rawSubTotal * (v.discountValue / 100);
      if (v.maxDiscountAmount && disc > v.maxDiscountAmount) disc = v.maxDiscountAmount;
    } else {
      disc = v.discountValue;
    }
    setAppliedVoucher({ code: v.code, discountAmount: disc });
    setVoucherMessage(v.code === 'FORDEV'
      ? 'Áp dụng thành công mã FORDEV! Đơn hàng chỉ còn 2.000đ để test PayOS.'
      : `Áp dụng thành công mã ${v.code}! Giảm ${formatPrice(disc)}.`);
  };

  // Checkout
  const handleRequireAuth = () => {
    sessionStorage.setItem('dafl_return_route', '/cart');
    showToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập tài khoản để tiến hành thanh toán đơn hàng.', 'System');
    navigate('/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const priceChangeSignature = cart
    .filter(item => item.priceChanged)
    .map(item => item.product.id)
    .sort()
    .join(',');

  const handleCheckout = async (e: React.FormEvent, values?: CheckoutFormValues) => {
    e.preventDefault();
    if (!user) {
      handleRequireAuth();
      return;
    }
    if (orderableItems.length === 0) {
      setCheckoutError('Giỏ hàng không có sản phẩm khả dụng để đặt hàng.');
      return;
    }
    if (priceChangeSignature && priceChangeSignature !== ackedPriceSignature) {
      setShowPriceChangedNotice(true);
      setAckedPriceSignature(priceChangeSignature);
      return;
    }
    setShowPriceChangedNotice(false);
    setCheckoutError(null);
    setIsCheckingOut(true);
    try {
      if (!checkoutIdemKeyRef.current) {
        checkoutIdemKeyRef.current = newIdempotencyKey();
      }
      const idemKey = checkoutIdemKeyRef.current;
      const shipping = values?.shipping;
      const payload = {
        customerName: shipping?.recipientName ?? values?.customerName ?? customerName,
        customerEmail: shipping?.email ?? values?.customerEmail ?? customerEmail,
        customerPhone: shipping?.phone ?? values?.customerPhone ?? customerPhone,
        shippingAddress: values?.shippingAddress ?? shippingAddress,
        voucherCode: appliedVoucher?.code,
        pointsToUse: pointsToUseClamped,
        userId: user?.id,
        items: orderableItems.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        paymentMethod: values?.paymentMethod ?? 'COD',
        orderNote: shipping?.note,
        idempotencyKey: idemKey,
        ...(shipping
          ? {
              shipping: {
                recipientName: shipping.recipientName,
                phone: shipping.phone,
                provinceCode: String(shipping.provinceCode),
                provinceName: shipping.provinceName,
                districtCode: String(shipping.districtCode),
                districtName: shipping.districtName,
                wardCode: String(shipping.wardCode),
                wardName: shipping.wardName,
                detailAddress: shipping.detailAddress,
                note: shipping.note,
                addressBookId: shipping.addressBookId,
              },
            }
          : {}),
      };

      const json = await checkoutOrderApi(payload, idemKey);
      if (json.success && json.data) {
        setCheckoutResult({
          ...json.data,
          paymentMethod: json.data.paymentMethod || values?.paymentMethod || 'COD',
        });
        setOrderStatus('Pending');
        setTimeLeft(15 * 60);
        setLastOrderAddress(values?.shippingAddress ?? shippingAddress);
        checkoutIdemKeyRef.current = null;
        setPointsToUse(0);
        setAckedPriceSignature('');
        await loadServerCart();
        fetchOrderHistory();
        if (shipping?.saveAsDefault) {
          try {
            await saveDefaultAddressApi({
              recipientName: shipping.recipientName,
              phone: shipping.phone,
              provinceCode: String(shipping.provinceCode),
              provinceName: shipping.provinceName,
              districtCode: String(shipping.districtCode),
              districtName: shipping.districtName,
              wardCode: String(shipping.wardCode),
              wardName: shipping.wardName,
              detailAddress: shipping.detailAddress,
              note: shipping.note,
              setAsDefault: true,
            });
          } catch (saveErr) {
            console.warn('Không lưu được địa chỉ vào sổ địa chỉ:', saveErr);
          }
        }
      } else {
        const message = json.message || 'Không thể tạo đơn hàng.';
        setCheckoutError(message);
        if (message.includes('Mã giảm giá')) {
          setAppliedVoucher(null);
          setVoucherMessage(message);
        }
        if (/tồn kho|ngừng bán|chỉ còn|không đủ/i.test(message)) {
          await loadServerCart();
        }
      }
    } catch (err) {
      console.error('API checkout error:', err);
      setCheckoutError('Không thể kết nối đến máy chủ thanh toán. Vui lòng kiểm tra kết nối mạng và thử lại sau.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleSimulatePaymentSuccess = async () => {
    if (!checkoutResult) return;
    try {
      const json = await fetchPaymentStatusApi(checkoutResult.orderCode);
      if (json.success && json.data?.status === 'Paid') {
        setOrderStatus('Paid');
        fetchOrderHistory();
        showToast('Thanh toán thành công', `Đơn hàng #${checkoutResult.orderCode} đã xác nhận thanh toán qua PayOS!`, 'Payment');
      } else {
        showToast('Đang chờ thanh toán', `Đơn hàng #${checkoutResult.orderCode} đang chờ giao dịch chuyển khoản...`, 'Payment');
      }
    } catch (err) {
      console.warn('Status check offline:', err);
      showToast('Thông báo', 'Chưa thể kết nối tới máy chủ thanh toán. Vui lòng thử lại sau.', 'Payment');
    }
  };

  // Authentication
  const updateLoginEmail = (value: string) => {
    setLoginEmail(value);
    if (loginEmailError) setLoginEmailError(null);
  };

  const updateLoginPassword = (value: string) => {
    setLoginPassword(value);
    if (loginPasswordError) setLoginPasswordError(null);
  };

  const getResponseError = (json: ApiResponse<any>, fallback: string) => {
    if (json.errors && json.errors.length > 0) return json.errors.join(' ');
    return json.message || fallback;
  };

  const clearAuthErrors = () => {
    setAuthError(null);
    setLoginEmailError(null);
    setLoginPasswordError(null);
    setRegisterFieldErrors({});
    setRegisterSuccess(false);
  };

  const completeAuthentication = async (
    auth: AuthResult,
    toastTitle = 'Đăng nhập thành công',
    toastMessage?: string
  ) => {
    setToken(auth.token);
    applyAuthenticatedUser(auth.user);
    clearAuthErrors();
    setSessionExpired(false);
    setRegisterSuccess(false);

    const guestItems = readGuestCart();
    if (guestItems.length > 0) {
      clearGuestCartStorage();
      try {
        const { body } = await mergeGuestCartApi(
          guestItems.map(i => ({ productId: i.product.id, quantity: i.quantity }))
        );
        if (body?.success && body.data) {
          applyServerCart(body.data);
        } else {
          await loadServerCart();
        }
      } catch {
        await loadServerCart();
      }
    } else {
      await loadServerCart();
    }

    fetchOrderHistory();
    showToast(toastTitle, toastMessage || `Xin chào mừng trở lại, ${auth.user.fullName}!`, 'System');

    const returnRoute = sessionStorage.getItem('dafl_return_route');
    if (returnRoute) {
      sessionStorage.removeItem('dafl_return_route');
      const clean = returnRoute.replace(/^#\/?/, '').replace(/^\/+/, '');
      const parts = clean.split('/');
      navigateTo((parts[0] || 'home') as AppRoute, parts[1]);
    } else if (pathnameRef.current === '/login' || pathnameRef.current === '/register') {
      navigateTo('home');
    }
  };

  const handleAuthClose = () => {
    sessionStorage.removeItem('dafl_return_route');
    if (pathnameRef.current === '/login' || pathnameRef.current === '/register') {
      navigateTo('home');
    }
  };

  const handleLogin = async (e: React.FormEvent, values?: { email: string; password: string }) => {
    e.preventDefault();
    clearAuthErrors();

    const rawEmail = (values?.email ?? loginEmail).trim().toLowerCase();
    const password = values?.password ?? loginPassword;
    if (rawEmail !== loginEmail) setLoginEmail(rawEmail);

    if (!rawEmail) {
      setLoginEmailError('Email không được để trống.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      setLoginEmailError('Email không đúng định dạng.');
      return;
    }
    if (!password) {
      setLoginPasswordError('Mật khẩu không được để trống.');
      return;
    }

    setAuthLoading(true);
    try {
      const { body } = await loginApi(rawEmail, password);
      if (body?.success && body.data && body.data.token && body.data.user) {
        await completeAuthentication(body.data);
      } else {
        setLoginPasswordError(body ? getResponseError(body, 'Email hoặc mật khẩu không đúng') : 'Email hoặc mật khẩu không đúng');
      }
    } catch {
      setAuthError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại sau.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent, values?: RegisterFormValues) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setRegisterFieldErrors({});
    setRegisterSuccess(false);

    const fullName = values?.fullName ?? registerName.trim();
    const email = values?.email ?? registerEmail.trim().toLowerCase();
    const password = values?.password ?? registerPassword;
    const phoneNumber = values?.phoneNumber ?? registerPhone.trim();
    const confirmPassword = registerConfirmPassword;

    try {
      const { body } = await registerApi({
        fullName,
        email,
        password,
        confirmPassword,
        phoneNumber,
      });
      if (body?.success) {
        setRegisterPassword('');
        setRegisterConfirmPassword('');
        setLoginEmail(email);
        setLoginPassword('');
        setRegisterSuccess(true);
        setAuthTab('login');
        if (pathnameRef.current === '/register') {
          navigate('/login');
        }
      } else {
        const message = body ? getResponseError(body, 'Không thể đăng ký tài khoản.') : 'Không thể đăng ký tài khoản.';
        if (message.includes('Email')) {
          setRegisterFieldErrors({ email: message });
        } else if (message.includes('Số điện thoại')) {
          setRegisterFieldErrors({ phone: message });
        } else if (message.includes('Họ tên')) {
          setRegisterFieldErrors({ name: message });
        } else if (message.includes('xác nhận')) {
          setRegisterFieldErrors({ confirmPassword: message });
        } else if (message.includes('Mật khẩu')) {
          setRegisterFieldErrors({ password: message });
        } else {
          setAuthError(message);
        }
      }
    } catch {
      setAuthError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetPasswordError(null);
    if (setPasswordValue.length < 8 || !/[A-Z]/.test(setPasswordValue) || !/\d/.test(setPasswordValue) || !/[^a-zA-Z0-9]/.test(setPasswordValue)) {
      setSetPasswordError('Mật khẩu chưa đáp ứng đủ các điều kiện bảo mật bên dưới.');
      return;
    }
    if (setPasswordValue !== setPasswordConfirm) {
      setSetPasswordError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setSettingPassword(true);
    try {
      const { body } = await setPasswordApi(setPasswordValue);
      if (body?.success) {
        setUser(prev => (prev ? { ...prev, hasPassword: true } : prev));
        setSetPasswordValue('');
        setSetPasswordConfirm('');
        setSetPasswordDone(true);
        showToast('Đặt mật khẩu thành công', 'Từ nay bạn có thể đăng nhập bằng email và mật khẩu.', 'System');
      } else {
        setSetPasswordError(body ? getResponseError(body, 'Không thể đặt mật khẩu. Vui lòng thử lại.') : 'Không thể đặt mật khẩu. Vui lòng thử lại.');
      }
    } catch {
      setSetPasswordError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại sau.');
    } finally {
      setSettingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.warn('Logout API offline:', err);
    } finally {
      clearToken();
      setUser(null);
      setProfileFullName('');
      setProfileEmail('');
      setProfilePhone('');
      setProfileNameError(null);
      setProfilePhoneError(null);
      setProfileSuccess(false);
      setCpCurrent('');
      setCpNew('');
      setCpConfirm('');
      setCpErrors({});
      setCpSuccess(false);
      setSetPasswordValue('');
      setSetPasswordConfirm('');
      setSetPasswordError(null);
      setSetPasswordDone(false);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setShippingAddress('');
      setOrderHistory([]);
      setOrdersList([]);
      setSelectedOrder(null);
      setAppliedVoucher(null);
      setVoucherMessage(null);
      setCheckoutResult(null);
      setCart(readGuestCart());
      showToast('Đã đăng xuất', 'Hẹn gặp lại bạn!', 'System');
      navigateTo('home');
    }
  };

  // Orders
  const fetchOrderHistory = async () => {
    if (!getToken()) {
      setOrderHistory([]);
      return;
    }
    setOrderHistoryLoading(true);
    try {
      const { body } = await fetchOrderHistoryApi();
      if (body?.success && Array.isArray(body.data)) {
        setOrderHistory(body.data);
      } else if (body) {
        setOrderHistory([]);
      }
    } catch {
      setOrderHistory([]);
    } finally {
      setOrderHistoryLoading(false);
    }
  };

  const fetchOrdersPage = async (page: number, statusLabel: string) => {
    if (!getToken()) return;
    const seq = ++ordersRequestSeq.current;
    setOrdersLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('pageSize', String(ORDERS_PAGE_SIZE + 1));
      if (statusLabel) params.append('status', statusLabel);
      const { body } = await fetchOrdersPageApi(params);
      if (seq !== ordersRequestSeq.current) return;
      if (body?.success && Array.isArray(body.data)) {
        setOrdersHasNext(body.data.length > ORDERS_PAGE_SIZE);
        setOrdersList(body.data.slice(0, ORDERS_PAGE_SIZE));
      }
    } finally {
      if (seq === ordersRequestSeq.current) setOrdersLoading(false);
    }
  };

  const openOrderDetail = async (order: OrderHistory) => {
    setSelectedOrder(order);
    setCancelSuccessCode(null);
    setOrderDetailLoading(true);
    try {
      const { body } = await fetchOrderDetailApi(order.id);
      if (body?.success && body.data) {
        setSelectedOrder(body.data);
      }
    } catch {
      /* giữ bản tóm tắt */
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    const reason = cancelReasonChoice === 'Khác' ? cancelReasonText.trim() : cancelReasonChoice;
    if (!reason) {
      setCancelError('Vui lòng nhập lý do hủy đơn.');
      return;
    }
    setCancelBusy(true);
    setCancelError(null);
    try {
      const { body } = await cancelOrderApi(cancelTarget.id, reason);
      if (body?.success) {
        const code = cancelTarget.orderDisplayCode || `#${cancelTarget.orderCode}`;
        setCancelTarget(null);
        setCancelReasonText('');
        await openOrderDetail(cancelTarget);
        setCancelSuccessCode(code);
        fetchOrdersPage(ordersPageNum, orderStatusFilter);
        fetchOrderHistory();
      } else {
        setCancelError(body?.message || 'Không thể hủy đơn hàng.');
        await openOrderDetail(cancelTarget);
      }
    } catch {
      setCancelError('Không thể kết nối đến máy chủ. Vui lòng thử lại.');
    } finally {
      setCancelBusy(false);
    }
  };

  const handleConfirmReceived = async (order: OrderHistory) => {
    setConfirmReceivedBusy(true);
    try {
      const { body } = await confirmReceivedOrderApi(order.id);
      if (body?.success) {
        showToast('Hoàn tất đơn hàng', body.message || 'Cảm ơn bạn đã xác nhận nhận hàng!', 'Order');
        await openOrderDetail(order);
        fetchOrdersPage(ordersPageNum, orderStatusFilter);
        fetchOrderHistory();
        const memRes = await fetchMembershipPointsApi();
        if (memRes.body?.success && memRes.body.data) {
          setMembershipPoints({
            availablePoints: memRes.body.data.availablePoints ?? 0,
            maxPointsPercent: memRes.body.data.maxPointsPercent ?? 0,
            tierLabel: memRes.body.data.tierLabel ?? '',
          });
        }
      } else {
        showToast('Không thể xác nhận', body?.message || 'Vui lòng thử lại sau.', 'System');
      }
    } catch {
      showToast('Lỗi kết nối', 'Không thể kết nối đến máy chủ.', 'System');
    } finally {
      setConfirmReceivedBusy(false);
    }
  };

  const handleCreateReturnRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    if (!returnProductId) {
      setReturnError('Vui lòng chọn sản phẩm cần trả.');
      return;
    }
    if (!returnReason.trim()) {
      setReturnError('Vui lòng nhập lý do trả hàng.');
      return;
    }
    setReturnBusy(true);
    setReturnError(null);
    try {
      const { body } = await createReturnRequestApi(returnTarget.id, {
        productId: returnProductId,
        quantity: Math.max(1, returnQty),
        reason: returnReason.trim(),
        note: returnNote.trim() || null,
      });
      if (body?.success) {
        const target = returnTarget;
        setReturnTarget(null);
        setReturnNote('');
        showToast('Đã gửi yêu cầu trả hàng', body.message || 'Quản trị viên sẽ xem xét và phản hồi.', 'Order');
        await openOrderDetail(target);
        fetchOrdersPage(ordersPageNum, orderStatusFilter);
        fetchOrderHistory();
      } else {
        setReturnError(body?.message || 'Không thể gửi yêu cầu trả hàng.');
      }
    } catch {
      setReturnError('Không thể kết nối đến máy chủ. Vui lòng thử lại.');
    } finally {
      setReturnBusy(false);
    }
  };

  const navigateTo = (route: AppRoute | string, param?: string | number, returnUrl?: string) => {
    if (returnUrl) {
      sessionStorage.setItem('dafl_return_route', returnUrl);
    }
    if (route === 'notifications') {
      setIsNotifOpen(true);
      return;
    }
    if ((route === 'orders' || route === 'profile' || route === 'membership') && !user) {
      sessionStorage.setItem('dafl_return_route', `/${route}`);
      showToast('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để truy cập trang này.', 'System');
      navigate('/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    let newUrl = '/';
    if (route === 'home') {
      newUrl = '/';
    } else if (param) {
      newUrl = `/${route}/${param}`;
    } else {
      newUrl = `/${route}`;
    }

    navigate(newUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (location.pathname === '/notifications') {
      setIsNotifOpen(true);
      navigate('/', { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (window.location.hash) {
      const cleanHash = window.location.hash.replace(/^#\/?/, '');
      if (cleanHash) {
        navigate('/' + cleanHash, { replace: true });
      }
    }
  }, [navigate]);

  useEffect(() => {
    if (matchedProductId) {
      loadProductDetailById(matchedProductId);
    } else {
      lastLoadedProductIdRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedProductId]);

  // Profile & Change Password
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = profileFullName.trim();
    const phone = profilePhone.trim();
    const nameError = name.length < 2 || name.length > 50 ? 'Họ tên không hợp lệ' : null;
    const phoneError = phone && !/^0\d{9}$/.test(phone) ? 'Số điện thoại không hợp lệ' : null;
    setProfileNameError(nameError);
    setProfilePhoneError(phoneError);
    setProfileSuccess(false);
    if (nameError || phoneError) return;

    setSavingProfile(true);
    try {
      const { body } = await updateProfileApi({
        fullName: name,
        phoneNumber: phone,
        address: user?.address,
      });
      if (body?.success && body.data) {
        setUser(body.data);
        setProfileSuccess(true);
        showToast('Cập nhật thành công', 'Thông tin hồ sơ của bạn đã được lưu.', 'System');
      } else {
        const message = body ? getResponseError(body, 'Không thể cập nhật hồ sơ.') : 'Không thể cập nhật hồ sơ.';
        if (message.includes('Số điện thoại')) setProfilePhoneError(message);
        else if (message.includes('Họ tên')) setProfileNameError(message);
        else showToast('Không cập nhật được hồ sơ', message, 'System');
      }
    } catch {
      showToast('Không cập nhật được hồ sơ', 'Không thể kết nối đến máy chủ.', 'System');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: ChangePasswordErrors = {};
    if (!cpCurrent) errors.current = 'Vui lòng nhập mật khẩu hiện tại.';
    if (!cpNew) {
      errors.next = 'Vui lòng nhập mật khẩu mới.';
    } else if (cpNew.length < 8 || !/[A-Z]/.test(cpNew) || !/\d/.test(cpNew) || !/[^a-zA-Z0-9]/.test(cpNew)) {
      errors.next = 'Mật khẩu chưa đáp ứng đủ các điều kiện bảo mật bên dưới.';
    } else if (cpCurrent && cpNew === cpCurrent) {
      errors.next = 'Mật khẩu mới không được trùng với mật khẩu cũ';
    }
    if (!cpConfirm) {
      errors.confirm = 'Vui lòng nhập lại mật khẩu mới.';
    } else if (cpConfirm !== cpNew) {
      errors.confirm = 'Mật khẩu xác nhận không khớp';
    }
    setCpErrors(errors);
    setCpSuccess(false);
    if (Object.values(errors).some(Boolean)) return;

    setCpBusy(true);
    try {
      const { body } = await changePasswordApi({
        currentPassword: cpCurrent,
        newPassword: cpNew,
        confirmNewPassword: cpConfirm,
      });
      if (body?.success) {
        setCpCurrent('');
        setCpNew('');
        setCpConfirm('');
        setCpSuccess(true);
        showToast('Đổi mật khẩu thành công', body.message || 'Mật khẩu của bạn đã được cập nhật.', 'System');
      } else {
        const message = body ? getResponseError(body, 'Không thể đổi mật khẩu.') : 'Không thể đổi mật khẩu.';
        if (message.includes('hiện tại')) setCpErrors({ current: message });
        else if (message.includes('xác nhận')) setCpErrors({ confirm: message });
        else if (message.includes('trùng')) setCpErrors({ next: message });
        else setCpErrors({ current: message });
      }
    } catch {
      setCpErrors({ current: 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.' });
    } finally {
      setCpBusy(false);
    }
  };

  const handleReorder = async (order: OrderHistory) => {
    if (!order.items || order.items.length === 0) return;
    if (user) {
      for (const it of order.items) {
        await addServerCartItemApi(it.productId, it.quantity).catch(() => null);
      }
      await loadServerCart();
    } else {
      const newItems: CartItem[] = order.items.map(it => {
        const existingProd = products.find(p => p.id === it.productId) || {
          id: it.productId,
          name: it.productName,
          slug: it.productName.toLowerCase().replace(/\s+/g, '-'),
          categoryId: 'cat-1',
          categoryName: 'Sản phẩm',
          description: `Sản phẩm từ đơn hàng #${order.orderCode}`,
          price: it.unitPrice,
          availableStock: 99,
          imageUrl: it.productImageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
        };
        return { product: existingProd, quantity: it.quantity };
      });
      setCart(prev => {
        const merged = [...prev];
        newItems.forEach(ni => {
          const ex = merged.find(m => m.product.id === ni.product.id);
          if (ex) ex.quantity += ni.quantity;
          else merged.push(ni);
        });
        return merged;
      });
    }
    navigate('/cart');
    showToast('Đã thêm vào giỏ', `Đã thêm ${order.items.length} món từ đơn ${order.orderDisplayCode || `#${order.orderCode}`} vào giỏ hàng!`, 'Promotion');
  };

  const handleSimulatePaymentForOrder = async (orderCode: number, _totalAmount?: number) => {
    try {
      const json = await fetchPaymentStatusApi(orderCode);
      if (json.success && json.data?.status === 'Paid') {
        if (checkoutResult && checkoutResult.orderCode === orderCode) {
          setOrderStatus('Paid');
        }
        if (embeddedPaymentModal && embeddedPaymentModal.orderCode === orderCode) {
          setEmbeddedPaymentModal(null);
        }
        fetchOrderHistory();
        showToast('Thanh toán thành công', `Đơn hàng #${orderCode} đã được ngân hàng xác nhận!`, 'Payment');
      } else {
        showToast('Đang chờ thanh toán', `Đơn hàng #${orderCode} đang chờ giao dịch chuyển khoản...`, 'Payment');
      }
    } catch (err) {
      console.warn('Payment check offline:', err);
      showToast('Thông báo', 'Chưa thể kết nối tới máy chủ thanh toán.', 'Payment');
    }
  };

  // Notifications
  const markNotificationAsRead = async (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
    try {
      await markNotificationReadApi(id);
    } catch (err) {
      console.warn('Mark read offline:', err);
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    try {
      await markAllNotificationsReadApi();
    } catch (err) {
      console.warn('Mark all read offline:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const commonAuthProps = {
    authError,
    authLoading,
    loginEmail,
    setLoginEmail: updateLoginEmail,
    loginPassword,
    setLoginPassword: updateLoginPassword,
    loginEmailError,
    loginPasswordError,
    registerName,
    setRegisterName,
    registerEmail,
    setRegisterEmail,
    registerPassword,
    setRegisterPassword,
    registerConfirmPassword,
    setRegisterConfirmPassword,
    registerPhone,
    setRegisterPhone,
    registerFieldErrors,
    registerSuccess,
    sessionExpired,
    onLogin: handleLogin,
    onRegister: handleRegister,
    onClearAuthErrors: clearAuthErrors,
  };

  const resolveCosmeticCategoryId = (slug: string): string | null =>
    categories.find(c => c.slug === slug)?.id ?? categories[0]?.id ?? null;

  const goToCosmeticCategory = (slug: string) => {
    const id = resolveCosmeticCategoryId(slug);
    if (!id) return;
    setSelectedCategory(prev => (prev === id ? null : id));
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const bestSellerProducts = [...products]
    .sort((a, b) => ((b.rating ?? 0) - (a.rating ?? 0)) || ((b.reviewCount ?? 0) - (a.reviewCount ?? 0)))
    .slice(0, 4);
  const bestSellerIds = new Set(bestSellerProducts.map(p => p.id));
  const suggestedProducts = products.filter(p => !bestSellerIds.has(p.id)).slice(0, 4);

  const flashSaleProducts = [...products]
    .filter(p => (p.originalPrice ?? 0) > p.price)
    .sort((a, b) => (((b.originalPrice ?? 0) - b.price) / (b.originalPrice ?? 1)) - (((a.originalPrice ?? 0) - a.price) / (a.originalPrice ?? 1)))
    .slice(0, 4);
  const flashSaleEnd = new Date(flashNow);
  flashSaleEnd.setHours(23, 59, 59, 999);
  const flashLeftMs = Math.max(0, flashSaleEnd.getTime() - flashNow.getTime());
  const flashCountdown = [
    Math.floor(flashLeftMs / 3600000),
    Math.floor((flashLeftMs % 3600000) / 60000),
    Math.floor((flashLeftMs % 60000) / 1000),
  ].map(n => String(n).padStart(2, '0')).join(':');

  const renderSectionCard = (product: Product, suffix: string) => (
    <ProductCard
      key={`${product.id}${suffix}`}
      product={{ ...product, id: `${product.id}${suffix}` }}
      onOpenDetail={() => openProductDetail(product)}
      onAddToCart={() => addToCart(product)}
    />
  );

  const isStandalone = location.pathname.startsWith('/mock-payos') || location.pathname.startsWith('/payment-success');

  return (
    <ShopLayout
      isStandalone={isStandalone}
      toastAlert={toastAlert}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      onNavigate={navigateTo}
      onNavigatePath={path => {
        navigate(path);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      activePath={location.pathname}
      theme={theme}
      onToggleTheme={toggleTheme}
      unreadCount={unreadCount}
      onToggleNotif={() => setIsNotifOpen(prev => !prev)}
      user={user}
      profileFullName={profileFullName}
      isAccountDropdownOpen={isAccountDropdownOpen}
      setIsAccountDropdownOpen={setIsAccountDropdownOpen}
      accountDropdownRef={accountDropdownRef}
      onLogout={handleLogout}
      onOpenAuth={() => navigateTo('login')}
      totalItemCount={totalItemCount}
      onOpenCart={() => navigateTo('cart')}
      isAdmin={isAdmin}
      isNotifOpen={isNotifOpen}
      notifications={notifications}
      onCloseNotif={() => setIsNotifOpen(false)}
      onMarkNotifRead={markNotificationAsRead}
      onMarkAllNotifRead={markAllNotificationsAsRead}
    >
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              heroSlide={heroSlide}
              setHeroSlide={setHeroSlide}
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onGoToCosmeticCategory={goToCosmeticCategory}
              products={products}
              loading={loading}
              sortOrder={sortOrder}
              onSortChange={setSortOrder}
              pricePresets={PRICE_PRESETS}
              activePricePreset={activePricePreset}
              onApplyPricePreset={applyPricePreset}
              priceFromText={priceFromText}
              onPriceFromChange={val => { setPriceFromText(val); setActivePricePreset(null); }}
              priceToText={priceToText}
              onPriceToChange={val => { setPriceToText(val); setActivePricePreset(null); }}
              priceFilterError={priceFilterError}
              onApplyPriceFilter={() => applyPriceFilterNow()}
              onClearFilters={clearCatalogFilters}
              catalogPage={catalogPage}
              catalogHasNext={catalogHasNext}
              catalogKnownTotal={catalogKnownTotal}
              onPageChange={setCatalogPage}
              onOpenDetail={openProductDetail}
              onAddToCart={addToCart}
              onViewAllProducts={() => {
                navigate('/products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigateAbout={() => {
                navigate('/about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              flashSaleProducts={flashSaleProducts}
              flashCountdown={flashCountdown}
              bestSellerProducts={bestSellerProducts}
              suggestedProducts={suggestedProducts}
              renderSectionCard={renderSectionCard}
            />
          }
        />

        <Route
          path="/products"
          element={
            <ProductsPage
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              products={products}
              loading={loading}
              sortOrder={sortOrder}
              onSortChange={setSortOrder}
              pricePresets={PRICE_PRESETS}
              activePricePreset={activePricePreset}
              onApplyPricePreset={applyPricePreset}
              priceFromText={priceFromText}
              onPriceFromChange={val => { setPriceFromText(val); setActivePricePreset(null); }}
              priceToText={priceToText}
              onPriceToChange={val => { setPriceToText(val); setActivePricePreset(null); }}
              priceFilterError={priceFilterError}
              onApplyPriceFilter={() => applyPriceFilterNow()}
              onClearFilters={clearCatalogFilters}
              catalogPage={catalogPage}
              catalogHasNext={catalogHasNext}
              catalogKnownTotal={catalogKnownTotal}
              onPageChange={setCatalogPage}
              onOpenDetail={openProductDetail}
              onAddToCart={addToCart}
            />
          }
        />

        <Route
          path="/promotions"
          element={
            <PromotionsPage
              vouchers={vouchers}
              products={products}
              onCopyCode={code => {
                navigator.clipboard?.writeText(code);
                showToast('Đã sao chép mã', `Mã giảm giá ${code} đã sẵn sàng sử dụng tại giỏ hàng.`, 'Promotion');
              }}
              onOpenDetail={openProductDetail}
              onAddToCart={addToCart}
              onGoShop={() => navigate('/products')}
            />
          }
        />

        <Route
          path="/about"
          element={<AboutPage onExploreProducts={() => navigate('/products')} />}
        />

        <Route
          path="/orders"
          element={
            authInitialized && !user ? (
              <Navigate to="/login" replace />
            ) : (
              <OrdersPage
                orderHistory={orderHistory}
                ordersList={ordersList}
                ordersLoading={ordersLoading}
                ordersPageNum={ordersPageNum}
                setOrdersPageNum={setOrdersPageNum}
                ordersHasNext={ordersHasNext}
                orderStatusFilter={orderStatusFilter}
                setOrderStatusFilter={setOrderStatusFilter}
                selectedOrder={selectedOrder}
                setSelectedOrder={setSelectedOrder}
                orderDetailLoading={orderDetailLoading}
                cancelSuccessCode={cancelSuccessCode}
                confirmReceivedBusy={confirmReceivedBusy}
                cancelTarget={cancelTarget}
                setCancelTarget={setCancelTarget}
                cancelReasonChoice={cancelReasonChoice}
                setCancelReasonChoice={setCancelReasonChoice}
                cancelReasonText={cancelReasonText}
                setCancelReasonText={setCancelReasonText}
                cancelBusy={cancelBusy}
                cancelError={cancelError}
                setCancelError={setCancelError}
                returnTarget={returnTarget}
                setReturnTarget={setReturnTarget}
                returnProductId={returnProductId}
                setReturnProductId={setReturnProductId}
                returnQty={returnQty}
                setReturnQty={setReturnQty}
                returnReason={returnReason}
                setReturnReason={setReturnReason}
                returnNote={returnNote}
                setReturnNote={setReturnNote}
                returnBusy={returnBusy}
                returnError={returnError}
                setReturnError={setReturnError}
                onNavigateHome={() => navigateTo('home')}
                onNavigateProfile={() => navigateTo('profile')}
                onNavigatePayment={orderCode => navigate(`/payment/${orderCode}`)}
                onRefresh={() => {
                  fetchOrdersPage(ordersPageNum, orderStatusFilter);
                  fetchOrderHistory();
                }}
                onOpenOrderDetail={openOrderDetail}
                onReorder={handleReorder}
                onCancelOrder={handleCancelOrder}
                onConfirmReceived={handleConfirmReceived}
                onCreateReturnRequest={handleCreateReturnRequest}
              />
            )
          }
        />

        <Route
          path="/membership"
          element={
            authInitialized && !user ? (
              <Navigate to="/login" replace />
            ) : (
              <MembershipPage onBack={() => navigateTo('home')} />
            )
          }
        />

        <Route
          path="/profile"
          element={
            authInitialized && !user ? (
              <Navigate to="/login" replace />
            ) : (
              <ProfilePage
                user={user}
                profileSection={profileSection}
                setProfileSection={setProfileSection}
                profileFullName={profileFullName}
                setProfileFullName={setProfileFullName}
                profilePhone={profilePhone}
                setProfilePhone={setProfilePhone}
                profileEmail={profileEmail}
                profileNameError={profileNameError}
                setProfileNameError={setProfileNameError}
                profilePhoneError={profilePhoneError}
                setProfilePhoneError={setProfilePhoneError}
                profileSuccess={profileSuccess}
                setProfileSuccess={setProfileSuccess}
                savingProfile={savingProfile}
                onSaveProfile={handleSaveProfile}
                cpCurrent={cpCurrent}
                setCpCurrent={setCpCurrent}
                cpNew={cpNew}
                setCpNew={setCpNew}
                cpConfirm={cpConfirm}
                setCpConfirm={setCpConfirm}
                cpErrors={cpErrors}
                setCpErrors={setCpErrors}
                cpSuccess={cpSuccess}
                setCpSuccess={setCpSuccess}
                cpBusy={cpBusy}
                onChangePassword={handleChangePassword}
                setPasswordValue={setPasswordValue}
                setSetPasswordValue={setSetPasswordValue}
                setPasswordConfirm={setPasswordConfirm}
                setSetPasswordConfirm={setSetPasswordConfirm}
                setPasswordError={setPasswordError}
                setSetPasswordError={setSetPasswordError}
                setPasswordDone={setPasswordDone}
                settingPassword={settingPassword}
                onSetPassword={handleSetPassword}
                onNavigateHome={() => navigateTo('home')}
                onNavigateMembership={() => navigateTo('membership')}
                onLogout={handleLogout}
              />
            )
          }
        />

        <Route
          path="/product/:id"
          element={
            <ProductDetailPage
              selectedProduct={selectedProduct}
              productDetailLoading={productDetailLoading}
              productNotFound={productNotFound}
              detailQuantity={detailQuantity}
              setDetailQuantity={setDetailQuantity}
              detailTab={detailTab}
              setDetailTab={setDetailTab}
              products={products}
              user={user}
              onNavigateHome={() => navigateTo('home')}
              onNavigateLogin={() => navigate('/login')}
              onAddToCart={addToCart}
              onBuyNow={handleBuyNow}
              onReviewSubmitted={productId => {
                lastLoadedProductIdRef.current = null;
                void loadProductDetailById(productId);
              }}
              renderSectionCard={renderSectionCard}
            />
          }
        />

        <Route
          path="/cart"
          element={
            <CartPage
              onClose={() => navigateTo('home')}
              cart={cart}
              vouchers={vouchers}
              voucherCodeInput={voucherCodeInput}
              setVoucherCodeInput={setVoucherCodeInput}
              appliedVoucher={appliedVoucher}
              voucherMessage={voucherMessage}
              rawSubTotal={rawSubTotal}
              shippingFee={shippingFeeEstimate}
              finalTotal={finalTotal}
              pointsAvailable={user ? membershipPoints?.availablePoints : undefined}
              pointsMaxPointsPercent={membershipPoints?.maxPointsPercent}
              pointsTierLabel={membershipPoints?.tierLabel}
              pointsMaxAllowed={maxPointsAllowed}
              pointsToUse={pointsToUseClamped}
              onPointsToUseChange={setPointsToUse}
              pointsDisabledReason={appliedVoucher?.code === 'FORDEV' ? 'Không dùng điểm cùng mã FORDEV.' : null}
              totalItemCount={totalItemCount}
              customerName={customerName}
              setCustomerName={setCustomerName}
              customerEmail={customerEmail}
              setCustomerEmail={setCustomerEmail}
              customerPhone={customerPhone}
              setCustomerPhone={setCustomerPhone}
              shippingAddress={shippingAddress}
              setShippingAddress={setShippingAddress}
              checkoutResult={checkoutResult}
              isCheckingOut={isCheckingOut}
              orderStatus={orderStatus}
              timeLeft={timeLeft}
              checkoutError={checkoutError}
              priceChangedPending={showPriceChangedNotice}
              lastOrderAddress={lastOrderAddress}
              onUpdateQuantity={updateQuantity}
              onSetQuantity={(productId, qty) => { void setCartQuantity(productId, qty); }}
              onRemoveItem={productId => { void removeCartItem(productId); }}
              onApplyVoucher={handleApplyVoucher}
              onRemoveVoucher={() => { setAppliedVoucher(null); setVoucherMessage(null); }}
              onCheckout={handleCheckout}
              onSimulateSuccess={handleSimulatePaymentSuccess}
              onResetCheckout={() => setCheckoutResult(null)}
              onNavigateToOrders={() => { setCheckoutResult(null); navigateTo('orders'); }}
              onNavigateToHome={() => { setCheckoutResult(null); navigateTo('home'); }}
              onCopyOrderCode={code => {
                navigator.clipboard?.writeText(String(code));
                showToast('Đã chép mã', `Mã đơn #${code}`, 'System');
              }}
              user={user}
              onRequireAuth={handleRequireAuth}
            />
          }
        />

        <Route path="/checkout" element={<Navigate to="/cart" replace />} />

        <Route
          path="/login"
          element={
            <AuthPage
              mode="login"
              commonAuthProps={commonAuthProps}
              onClose={handleAuthClose}
              onSwitchTab={tab => {
                setAuthTab(tab);
                clearAuthErrors();
                navigateTo(tab);
              }}
            />
          }
        />

        <Route
          path="/register"
          element={
            <AuthPage
              mode="register"
              commonAuthProps={commonAuthProps}
              onClose={handleAuthClose}
              onSwitchTab={tab => {
                setAuthTab(tab);
                clearAuthErrors();
                navigateTo(tab);
              }}
            />
          }
        />

        <Route path="/notifications" element={<Navigate to="/" replace />} />

        <Route
          path="/payment/:orderCode"
          element={
            authInitialized && !user ? (
              <Navigate to="/login" replace />
            ) : (
              <PayOSPaymentPage
                orderCodeNum={Number(matchedPaymentOrderCode || 0)}
                orderHistory={orderHistory}
                onBackToOrders={() => navigateTo('orders')}
                onCopyOrderCode={code => {
                  navigator.clipboard?.writeText(String(code));
                  showToast('Sao chép', `Đã chép mã đơn #${code}`, 'System');
                }}
                onSimulatePaymentForOrder={handleSimulatePaymentForOrder}
              />
            )
          }
        />

        <Route path="/mock-payos" element={<MockPayOSStandalonePage />} />
        <Route path="/payment-success" element={<PaymentSuccessPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ShopLayout>
  );
}
