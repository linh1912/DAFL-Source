import { duplicateFieldOf, formatDateTimeVN } from './formUtils';

export const PAGE_SIZE = 10;

export const ORDER_STATUS_GROUPS: Array<{ value: string; label: string; statuses: string[] }> = [
  { value: 'awaiting', label: 'Chờ xác nhận', statuses: ['Pending', 'Paid'] },
  { value: 'Confirmed', label: 'Đã xác nhận', statuses: ['Confirmed'] },
  { value: 'Shipping', label: 'Đang giao', statuses: ['Shipping'] },
  { value: 'Completed', label: 'Hoàn thành', statuses: ['Completed'] },
  { value: 'Cancelled', label: 'Đã hủy', statuses: ['Cancelled'] },
  { value: 'Expired', label: 'Hết hạn thanh toán', statuses: ['Expired'] },
];

export const orderGroupValueForStatus = (s: string): string => {
  if (['Pending', 'Paid'].includes(s)) return 'awaiting';
  return ORDER_STATUS_GROUPS.some(g => g.value === s) ? s : '';
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  Pending: 'Chờ xử lý', Paid: 'Đã thanh toán', Confirmed: 'Đã xác nhận', Preparing: 'Đang chuẩn bị',
  Shipping: 'Đang giao', Delivered: 'Đã giao', Completed: 'Hoàn tất', ReturnRequested: 'Yêu cầu trả hàng',
  Cancelled: 'Đã hủy', Expired: 'Đã hết hạn',
};

export const ORDER_STATUS_BY_INDEX = [
  'Pending', 'Paid', 'Cancelled', 'Expired', 'Preparing', 'Shipping', 'Delivered', 'Confirmed', 'Completed', 'ReturnRequested',
];

export const TIER_LABELS: Record<string, string> = {
  Member: 'Thường', Silver: 'Bạc', Gold: 'Vàng', Diamond: 'Kim cương',
};

export const PROMO_STATUS_LABELS: Record<string, string> = {
  Draft: 'Nháp', Active: 'Đang chạy', Disabled: 'Đã tắt', Expired: 'Hết hạn',
};

export const RETURN_STATUS_LABELS: Record<string, string> = {
  Pending: 'Chờ duyệt', Approved: 'Đã duyệt', Rejected: 'Đã từ chối',
};

export const fmtMoney = (n?: number | null) => `${(n ?? 0).toLocaleString('vi-VN')}₫`;

export const foldVietnamese = (s?: string | null): string =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export const fmtDate = (s?: string | null) => formatDateTimeVN(s ?? '');

export const fmtDateShort = (s?: string | null): string => {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? String(s) : d.toLocaleDateString('vi-VN');
};

export const fmtTimeShort = (s?: string | null): string => {
  if (!s) return '';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

export const statusName = (v: string | number | undefined | null): string => {
  if (v === undefined || v === null) return '';
  if (typeof v === 'number') return ORDER_STATUS_BY_INDEX[v] ?? String(v);
  return v;
};

export const statusLabel = (v: string | number | undefined | null) =>
  ORDER_STATUS_LABELS[statusName(v)] ?? statusName(v) ?? '—';

export const orderStatusTone = (v: string | number | undefined | null): 'yellow' | 'blue' | 'green' | 'red' | 'gray' | 'orange' => {
  const n = statusName(v);
  if (['Paid', 'Delivered', 'Completed'].includes(n)) return 'green';
  if (['Cancelled', 'Expired'].includes(n)) return 'red';
  if (n === 'Shipping') return 'blue';
  if (n === 'ReturnRequested') return 'orange';
  return 'yellow';
};

export const returnStatusTone = (v: string): 'yellow' | 'green' | 'red' | 'gray' =>
  v === 'Approved' ? 'green' : v === 'Rejected' ? 'red' : v === 'Pending' ? 'yellow' : 'gray';

export const discountPct = (price: number, originalPrice?: number | null): number | null => {
  if (!originalPrice || originalPrice <= price) return null;
  return Math.round((1 - price / originalPrice) * 100);
};

export const toLocalInput = (s?: string | null) => (s ? new Date(s).toISOString().slice(0, 16) : '');

export const badgeText = (n: number | null | undefined): string | null =>
  n == null || n <= 0 ? null : n > 99 ? '99+' : String(n);

export const apiErr = (body: { message?: string; errors?: string[] } | null, fallback: string) => {
  if (body?.errors?.length) return body.errors.join(' ');
  return body?.message || fallback;
};

export const toFormSaveError = (
  message: string,
  allowedFields: string[],
): { error: string; fieldErrors?: Record<string, string> } => {
  const field = duplicateFieldOf(message);
  if (field && allowedFields.includes(field)) return { error: message, fieldErrors: { [field]: message } };
  return { error: message };
};

export const shortComment = (comment?: string | null) => {
  const s = comment ?? '';
  return s.length > 80 ? `${s.slice(0, 80)}...` : s;
};

const AVATAR_COLORS = ['#051c12', '#0e7490', '#b45309', '#be185d', '#4d7c0f', '#1d4ed8', '#7c3aed', '#9f1239'];
export const avatarColor = (name: string) => {
  let h = 0;
  for (const ch of (name || '?')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};
export const avatarInitial = (name: string) => (name?.trim()?.[0] ?? '?').toUpperCase();

export const orderListPillClass = (s: string | number | undefined | null): string => {
  const n = statusName(s);
  if (n === 'Pending' || n === 'Paid') return 'sa-pill sa-pill-amber';
  if (n === 'Confirmed') return 'sa-pill sa-pill-blue';
  if (n === 'Preparing') return 'sa-pill sa-pill-sky';
  if (n === 'Shipping') return 'sa-pill sa-pill-purple';
  if (n === 'Delivered' || n === 'Completed') return 'sa-pill sa-pill-green';
  if (n === 'Cancelled') return 'sa-pill sa-pill-gray';
  if (n === 'Expired') return 'sa-pill sa-pill-red';
  if (n === 'ReturnRequested') return 'sa-pill sa-pill-orange';
  return 'sa-pill sa-pill-amber';
};

export const promoPillClass = (s: string) =>
  s === 'Active' ? 'sa-pill sa-pill-green'
  : s === 'Draft' ? 'sa-pill sa-pill-amber'
  : s === 'Disabled' ? 'sa-pill sa-pill-red' : 'sa-pill sa-pill-gray';

export const returnPillClass = (s: string) =>
  s === 'Approved' ? 'sa-pill sa-pill-green'
  : s === 'Rejected' ? 'sa-pill sa-pill-red' : 'sa-pill sa-pill-amber';

export const auditActionTone = (action: string): 'red' | 'green' | 'gray' =>
  /UNLOCK/i.test(action) ? 'green' : /LOCK|DELETE/i.test(action) ? 'red' : 'gray';

export const paginate = <T,>(rows: T[], page: number) => {
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  return { totalPages, safePage, paged: rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE) };
};
