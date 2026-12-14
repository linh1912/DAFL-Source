import type { AdminProfile } from '../utils/adminTypes';

export type Tab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'categories'
  | 'promotions'
  | 'customers'
  | 'reviews'
  | 'membership'
  | 'returns'
  | 'admins'
  | 'roles'
  | 'logs';

export const NAV: Array<{ key: Tab; label: string; testid: string }> = [
  { key: 'dashboard', label: 'Tổng quan', testid: 'admin-nav-dashboard' },
  { key: 'orders', label: 'Đơn hàng', testid: 'admin-nav-orders' },
  { key: 'products', label: 'Sản phẩm', testid: 'admin-nav-products' },
  { key: 'categories', label: 'Danh mục', testid: 'admin-nav-categories' },
  { key: 'promotions', label: 'Khuyến mãi', testid: 'admin-nav-promotions' },
  { key: 'customers', label: 'Khách hàng', testid: 'admin-nav-customers' },
  { key: 'reviews', label: 'Đánh giá', testid: 'admin-nav-reviews' },
  { key: 'membership', label: 'Hội viên', testid: 'admin-nav-membership' },
  { key: 'returns', label: 'Trả hàng', testid: 'admin-nav-returns' },
  { key: 'admins', label: 'Quản trị viên', testid: 'admin-nav-admins' },
  { key: 'roles', label: 'Vai trò & Phân quyền', testid: 'admin-nav-roles' },
  { key: 'logs', label: 'Nhật ký hệ thống', testid: 'admin-nav-logs' },
];

export const NAV_GROUPS: Array<{ key: string; title: string; keys: Tab[] }> = [
  { key: 'sales', title: 'Bán hàng', keys: ['orders', 'returns', 'promotions'] },
  { key: 'products', title: 'Quản lý sản phẩm', keys: ['products', 'categories', 'reviews'] },
  { key: 'customers', title: 'Quản trị', keys: ['customers', 'membership'] },
  { key: 'system', title: 'Hệ thống', keys: ['admins', 'roles', 'logs'] },
];

export const groupOfTab = (t: Tab): string | null =>
  (NAV_GROUPS.find(g => g.keys.includes(t)) ?? null)?.key ?? null;

export const defaultOpenGroups = (t: Tab): Record<string, boolean> => {
  const open: Record<string, boolean> = {};
  for (const g of NAV_GROUPS) open[g.key] = g.keys.includes(t);
  return open;
};

export const NAV_BY_KEY: Record<Tab, (typeof NAV)[number]> = Object.fromEntries(
  NAV.map(i => [i.key, i]),
) as Record<Tab, (typeof NAV)[number]>;

export const TAB_MODULE: Record<Tab, string> = {
  dashboard: 'dashboard',
  orders: 'orders',
  products: 'products',
  categories: 'categories',
  promotions: 'promotions',
  customers: 'customers',
  reviews: 'reviews',
  membership: 'membership',
  returns: 'returns',
  admins: 'admin_users',
  roles: 'admin_roles',
  logs: 'audit_logs',
};

export const TAB_META: Record<Tab, { title: string }> = {
  dashboard: { title: 'Tổng quan' },
  orders: { title: 'Đơn hàng' },
  products: { title: 'Sản phẩm' },
  categories: { title: 'Danh mục' },
  promotions: { title: 'Khuyến mãi' },
  customers: { title: 'Khách hàng' },
  reviews: { title: 'Đánh giá' },
  membership: { title: 'Hội viên' },
  returns: { title: 'Trả hàng' },
  admins: { title: 'Quản trị viên' },
  roles: { title: 'Vai trò & Phân quyền' },
  logs: { title: 'Nhật ký hệ thống' },
};

export function canAccessModule(profile: AdminProfile | null, moduleKey: string, action: string = 'view'): boolean {
  if (!profile) return false;
  if (profile.role === 'SuperAdmin' || profile.role === 'Admin') return true;
  const actions = profile.permissions?.[moduleKey];
  if (!Array.isArray(actions) || actions.length === 0) return false;
  if (action === 'view') return true;
  return actions.includes(action);
}

export function firstAllowedTabOf(profile: AdminProfile | null): Tab | null {
  if (!profile) return null;
  if (profile.role === 'SuperAdmin' || profile.role === 'Admin') return 'dashboard';
  return NAV.find(i => {
    const actions = profile.permissions?.[TAB_MODULE[i.key]];
    return Array.isArray(actions) && actions.length > 0;
  })?.key ?? null;
}
