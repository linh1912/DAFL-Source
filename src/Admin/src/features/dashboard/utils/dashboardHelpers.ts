// ---------- Hằng số ----------
/** Múi giờ hiển thị: GMT+7 (Asia/Ho_Chi_Minh) — cố định để test ổn định. */
export const TZ = 'Asia/Ho_Chi_Minh';
/** BE kẹp pageSize tối đa 100 cho mọi danh sách admin. */
export const FETCH_PAGE_SIZE = 100;
/** Ngưỡng "sắp hết hàng" theo đúng BE (AdminDashboardDto: tồn khả dụng < 5). */
export const LOW_STOCK_THRESHOLD = 5;
/** "Đánh giá mới" = tạo trong 7 ngày qua (Evaluation không có cờ đã xử lý). */
export const NEW_REVIEW_DAYS = 7;
/** "Sắp hết hạn" = khuyến mãi hết hạn trong 7 ngày tới. */
export const EXPIRING_PROMO_DAYS = 7;
/** Tự làm mới mỗi 5 phút khi tab đang mở. */
export const AUTO_REFRESH_MS = 5 * 60 * 1000;
export const SESSION_KEY = 'dafl-admin-dashboard-range';
export const MAX_CUSTOM_DAYS = 365;
export const CHART_TABLE_PAGE_SIZE = 10;

// ---------- Props (coordinator tích hợp vào AdminPage.tsx) ----------
export type DashboardTab =
  | 'dashboard' | 'orders' | 'products' | 'categories' | 'promotions'
  | 'customers' | 'reviews' | 'membership' | 'returns' | 'logs';

export interface DashboardNavFilter {
  /** Lọc trạng thái (đơn: Pending/Confirmed/...; KH: tier qua `tier`). */
  status?: string;
  /** Từ khóa tìm kiếm của tab đích (tên SP, mã KM...). */
  search?: string;
  /** Hạng hội viên: Member | Silver | Gold | Diamond. */
  tier?: string;
  /** Khoảng ngày ISO (yyyy-mm-dd) để tab đích lọc theo kỳ — BE đã hỗ trợ
   *  from/to ở /api/admin/orders; AdminPage cần truyền xuống loader. */
  from?: string;
  to?: string;
}

export interface DashboardOrderRow {
  id: string;
  orderDisplayCode?: string | null;
  orderCode: number;
  customerName: string;
  customerEmail: string;
  status: string;
  statusLabel?: string;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
}

export interface AdminDashboardProps {
  /** Điều hướng sang tab khác + áp bộ lọc tương ứng (AdminPage: setTab +
   *  set các filter rồi gọi loader với overrides). */
  onNavigateTab: (tab: DashboardTab, filter?: DashboardNavFilter) => void;
  /** Bấm 1 đơn gần đây → mở form Xem chi tiết đơn (chỉ đọc, AdminPage:
   *  openOrderDetail(order.id)). */
  onOpenOrder: (order: DashboardOrderRow) => void;
  /** Bấm 1 SP (bán chạy / sắp hết hàng) → AdminPage: sang tab Sản phẩm +
   *  tìm theo tên SP (như nút 👁 cũ). Chỉ cần { id, name }. */
  onOpenProduct: (product: { id: string; name: string }) => void;
  /** Bấm 1 KM đang chạy → mặc định sang tab Khuyến mãi + tìm theo mã. */
  onOpenPromotion?: (promo: { code: string }) => void;
  /** Kỳ mặc định khi mở trang (mặc định '30d'). Chủ yếu phục vụ test. */
  initialRangeKey?: RangeKey;
  /** Kiểm tra quyền xem phân hệ để ẩn/chặn điều hướng khi AdminStaff không có quyền. */
  canView?: (moduleKey: string) => boolean;
}

// ---------- DTO (tên field theo đúng record C# — JSON camelCase) ----------
export interface OverviewData {
  revenueToday?: number;
  revenueThisMonth?: number;
  pendingOrders?: number;
  newCustomers30d?: number;
  ordersByStatus?: Record<string, number>;
  lowStockProducts?: Array<{ id: string; name: string; stock: number }>;
  expiringVouchers?: Array<{ code: string; usedCount: number; maxUses?: number | null; expiryDate?: string | null }>;
}
export interface RevenueReport {
  byDay?: Array<{ date: string; revenue: number; orders: number }>;
  topProducts?: Array<{ productId: string; productName: string; quantity: number; revenue: number }>;
  totalOrders?: number;
  cancelledOrders?: number;
  cancelRate?: number;
  voucherOrders?: number;
  voucherUsageRate?: number;
}
export interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  membershipTier?: string | null;
  createdAt?: string | null;
}
export interface PromoRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  expiryDate?: string | null;
  maxUses?: number | null;
  usedCount?: number;
  status: string;
}
export interface ReviewRow { id: string; createdAt: string }
export interface ReturnRow { id: string; status: string; createdAt: string }
export interface ProductRow {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageUrls?: string[] | null;
}

// ---------- Định dạng (xuất ra để Vitest kiểm tra trực tiếp) ----------
const trimNum = (v: number): string =>
  v.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** Tiền đầy đủ: 319.000₫ (không khoảng trắng trước ₫). */
export const formatMoney = (n?: number | null): string =>
  `${Math.round(n ?? 0).toLocaleString('vi-VN')}₫`;

/** Tiền rút gọn từ 1 triệu trở lên: 12,4 triệu ₫ / 1,2 tỷ ₫; dưới 1 triệu giữ đủ số. */
export const formatMoneyCompact = (n?: number | null): string => {
  const v = n ?? 0;
  const a = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}${trimNum(a / 1e9)} tỷ ₫`;
  if (a >= 1e6) return `${sign}${trimNum(a / 1e6)} triệu ₫`;
  return formatMoney(v);
};

/** Rút gọn cho trục Y biểu đồ (không kèm ₫): 500 nghìn / 1 triệu / 1,2 tỷ. */
export const formatAxisMoney = (n?: number | null): string => {
  const v = n ?? 0;
  const a = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}${trimNum(a / 1e9)} tỷ`;
  if (a >= 1e6) return `${sign}${trimNum(a / 1e6)} triệu`;
  if (a >= 1e3) return `${sign}${trimNum(a / 1e3)} nghìn`;
  return String(Math.round(v));
};

/** Số lượng: 1.250 (tabular-nums qua CSS). */
export const formatNumber = (n?: number | null): string => (n ?? 0).toLocaleString('vi-VN');

/** Phần trăm 1 thập phân: 12,5%. */
export const formatPercent = (n?: number | null): string =>
  `${(n ?? 0).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

const dtfDate = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const dtfTime = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const dtfDateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
});

/** dd/mm/yyyy (GMT+7); sai/rỗng → '—'. */
export const formatDateVn = (s?: string | null): string => {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '—' : dtfDate.format(d);
};

/** HH:mm (GMT+7). */
export const formatTimeVn = (d: Date): string => dtfTime.format(d);

/** dd/mm/yyyy HH:mm (GMT+7). */
export const formatDateTimeVn = (s?: string | null): string => {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '—' : dtfDateTime.format(d);
};

// ---------- So sánh kỳ trước (xuất ra để Vitest kiểm tra) ----------
export interface Comparison { text: string; tone: 'good' | 'bad' | 'neutral' }

/**
 * So sánh kỳ hiện tại với kỳ trước cùng độ dài.
 * - Không có dữ liệu kỳ trước → '—'.
 * - Kỳ trước = 0, kỳ này > 0 → 'Mới so với kỳ trước'.
 * - invert=true (tỷ lệ hủy/trả): tăng là xấu (đỏ), giảm là tốt (xanh).
 */
export function comparePeriods(
  current: number,
  previous: number | null | undefined,
  invert = false,
): Comparison {
  if (previous === null || previous === undefined) return { text: '—', tone: 'neutral' };
  if (previous === 0) {
    if (current === 0) return { text: '—', tone: 'neutral' };
    return { text: 'Mới so với kỳ trước', tone: invert ? 'bad' : 'good' };
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  if (pct === 0) return { text: 'Không đổi so với kỳ trước', tone: 'neutral' };
  const arrow = pct > 0 ? '↑' : '↓';
  const good = invert ? pct < 0 : pct > 0;
  return { text: `${arrow} ${formatPercent(Math.abs(pct))} so với kỳ trước`, tone: good ? 'good' : 'bad' };
}

// ---------- Khoảng thời gian ----------
export type RangeKey = 'today' | '7d' | '30d' | 'month' | 'custom';
export interface DateRange { key: RangeKey; from: Date; to: Date }

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number): Date => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};
export const dayCount = (from: Date, to: Date): number =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000) + 1;
/** yyyy-mm-dd theo giờ địa phương (tránh lệch ngày do toISOString dùng UTC). */
export const isoDateLocal = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISODate = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

/** Kỳ hiện tại từ key + khoảng tùy chọn đã áp dụng. */
export function resolveRange(key: RangeKey, custom?: { from: string; to: string } | null): DateRange {
  const today = startOfDay(new Date());
  switch (key) {
    case 'today':
      return { key, from: today, to: today };
    case '7d':
      return { key, from: addDays(today, -6), to: today };
    case 'month':
      return { key, from: new Date(today.getFullYear(), today.getMonth(), 1), to: today };
    case 'custom':
      if (custom?.from && custom?.to) {
        return { key, from: startOfDay(parseISODate(custom.from)), to: startOfDay(parseISODate(custom.to)) };
      }
      return { key, from: addDays(today, -29), to: today };
    case '30d':
    default:
      return { key, from: addDays(today, -29), to: today };
  }
}

/** Kỳ trước cùng độ dài, kết thúc ngay trước kỳ hiện tại. Tháng này → tháng trước
 *  (tháng lịch, độ dài có thể khác 1 ngày — ghi chú ở dòng so sánh). */
export function previousRange(r: DateRange): DateRange {
  if (r.key === 'month') {
    const first = new Date(r.from.getFullYear(), r.from.getMonth() - 1, 1);
    const last = new Date(r.from.getFullYear(), r.from.getMonth(), 0);
    return { key: 'month', from: first, to: last };
  }
  const days = dayCount(r.from, r.to);
  const to = addDays(r.from, -1);
  return { key: r.key, from: addDays(to, -(days - 1)), to };
}

/** Validate khoảng tùy chọn: không chọn tương lai, tối đa 365 ngày.
 *  Sai → đúng chuỗi spec: 'Khoảng thời gian không hợp lệ.' */
export function validateCustomRange(fromStr: string, toStr: string): string | null {
  if (!fromStr || !toStr) return 'Khoảng thời gian không hợp lệ.';
  const from = parseISODate(fromStr);
  const to = parseISODate(toStr);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 'Khoảng thời gian không hợp lệ.';
  const today = startOfDay(new Date());
  if (from > to || to > today || from > today) return 'Khoảng thời gian không hợp lệ.';
  if (dayCount(from, to) > MAX_CUSTOM_DAYS) return 'Khoảng thời gian không hợp lệ.';
  return null;
}

// ---------- Biểu đồ: lấp đủ ngày + gom nhóm ----------
export interface ChartPoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
  prevRevenue: number;
  prevOrders: number;
}

/** Lấp đủ ngày trong khoảng (ngày không có đơn → doanh thu 0, số đơn 0). */
export function buildDailySeries(
  byDay: Array<{ date: string; revenue: number; orders: number }>,
  from: Date,
  to: Date,
): Array<{ key: string; label: string; revenue: number; orders: number }> {
  const map = new Map((byDay ?? []).map(d => [String(d.date).slice(0, 10), d]));
  const out: Array<{ key: string; label: string; revenue: number; orders: number }> = [];
  const cur = startOfDay(from);
  const end = startOfDay(to);
  while (cur <= end) {
    const key = isoDateLocal(cur);
    const found = map.get(key);
    out.push({
      key,
      label: `${cur.getDate()}/${cur.getMonth() + 1}`,
      revenue: found?.revenue ?? 0,
      orders: found?.orders ?? 0,
    });
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export type BucketMode = 'day' | 'week' | 'month';

/** Gom nhóm điểm ngày: ≤31 ngày giữ ngày; dài hơn gom tuần (7 ngày từ đầu kỳ)
 *  hoặc tháng (tháng lịch) khi > 120 ngày. */
export function bucketizeDaily(
  daily: Array<{ key: string; label: string; revenue: number; orders: number }>,
  mode: BucketMode,
): Array<{ key: string; label: string; revenue: number; orders: number }> {
  if (mode === 'day' || daily.length === 0) return daily;
  if (mode === 'week') {
    const out: Array<{ key: string; label: string; revenue: number; orders: number }> = [];
    for (let i = 0; i < daily.length; i += 7) {
      const chunk = daily.slice(i, i + 7);
      out.push({
        key: chunk[0].key,
        label: `Tuần ${chunk[0].label}`,
        revenue: chunk.reduce((s, p) => s + p.revenue, 0),
        orders: chunk.reduce((s, p) => s + p.orders, 0),
      });
    }
    return out;
  }
  // month: gom theo tháng lịch (key yyyy-mm-dd → yyyy-mm)
  const byMonth = new Map<string, { key: string; label: string; revenue: number; orders: number }>();
  for (const p of daily) {
    const ym = p.key.slice(0, 7);
    const cur = byMonth.get(ym);
    if (!cur) {
      const [y, m] = ym.split('-').map(Number);
      byMonth.set(ym, { key: `${ym}-01`, label: `${m}/${y}`, revenue: p.revenue, orders: p.orders });
    } else {
      cur.revenue += p.revenue;
      cur.orders += p.orders;
    }
  }
  return [...byMonth.values()];
}

// ---------- Donut trạng thái đơn ----------
export type DonutKey = 'pending' | 'processing' | 'completed' | 'cancelled' | 'returns';
export const DONUT_GROUPS: Array<{
  key: DonutKey;
  label: string;
  statuses: string[];
  color: string;
  /** Trạng thái đại diện để lọc tab Đơn hàng khi bấm vào dòng legend. */
  navStatus: string;
}> = [
  { key: 'pending', label: 'Chờ xác nhận', statuses: ['Pending', 'Paid'], color: '#d97706', navStatus: 'Pending' },
  { key: 'processing', label: 'Đang xử lý – giao hàng', statuses: ['Confirmed', 'Preparing', 'Shipping', 'Delivered'], color: '#2563eb', navStatus: 'Confirmed' },
  { key: 'completed', label: 'Hoàn thành', statuses: ['Completed'], color: '#16a34a', navStatus: 'Completed' },
  { key: 'cancelled', label: 'Đã hủy', statuses: ['Cancelled', 'Expired'], color: '#dc2626', navStatus: 'Cancelled' },
  { key: 'returns', label: 'Trả hàng', statuses: ['ReturnRequested'], color: '#4b5563', navStatus: 'ReturnRequested' },
];

/** Gom đơn theo 5 nhóm trạng thái (trạng thái lạ không thuộc nhóm nào thì bỏ
 *  qua — không bịa vào nhóm khác; tổng donut = tổng 5 nhóm). */
export function groupOrdersByStatus(
  orders: Array<{ status: string }>,
): Array<{ key: DonutKey; label: string; color: string; count: number; navStatus: string }> {
  return DONUT_GROUPS.map(g => ({
    key: g.key,
    label: g.label,
    color: g.color,
    navStatus: g.navStatus,
    count: orders.filter(o => g.statuses.includes(o.status)).length,
  }));
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  Pending: 'Chờ xử lý', Paid: 'Đã thanh toán', Confirmed: 'Đã xác nhận', Preparing: 'Đang chuẩn bị',
  Shipping: 'Đang giao', Delivered: 'Đã giao', Completed: 'Hoàn tất', ReturnRequested: 'Yêu cầu trả hàng',
  Cancelled: 'Đã hủy', Expired: 'Đã hết hạn',
};
export const orderStatusLabel = (s: string): string => ORDER_STATUS_LABELS[s] ?? s;

export const TIER_LABELS: Record<string, string> = { Member: 'Thường', Silver: 'Bạc', Gold: 'Vàng', Diamond: 'Kim cương' };
export const TIER_COLORS: Record<string, string> = { Member: '#6b7280', Silver: '#9ca3af', Gold: '#d97706', Diamond: '#2563eb' };

/** Màu nền avatar chữ cái: hash tên → 1 trong 8 màu, ổn định theo tên. */
const AVATAR_COLORS = ['#051c12', '#0e7490', '#b45309', '#be185d', '#4d7c0f', '#1d4ed8', '#7c3aed', '#9f1239'];
export const avatarColor = (name: string): string => {
  let h = 0;
  for (const ch of name || '?') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};
export const avatarInitial = (name: string): string => (name?.trim()?.[0] ?? '?').toUpperCase();
