export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  address?: string | null;
  role: string;
  adminRoleId?: string | null;
  adminRoleCode?: string | null;
  adminRoleName?: string | null;
  permissions?: Record<string, string[]>;
  createdAt?: string | null;
  lastLoginAt?: string | null;
}

export interface DashboardData {
  revenueToday?: number;
  revenueThisMonth?: number;
  pendingOrders?: number;
  newCustomers30d?: number;
  ordersByStatus?: Record<string, number>;
  lowStockProducts?: Array<{ id: string; name: string; stock: number }>;
  expiringVouchers?: Array<{ code: string; usedCount: number; maxUses?: number | null; expiryDate?: string | null }>;
}

export interface AdminOrderRow {
  id: string;
  orderDisplayCode?: string | null;
  orderCode: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  status: string;
  statusLabel?: string;
  paymentMethod: string;
  totalAmount: number;
  subTotal?: number;
  discountAmount?: number;
  voucherCode?: string | null;
  pointsUsed?: number;
  createdAt: string;
}

export interface PublicProduct {
  id: string;
  code?: string | null;
  categoryId: string;
  categoryName?: string;
  name: string;
  slug?: string;
  description?: string;
  price: number;
  originalPrice?: number | null;
  availableStock?: number;
  stock?: number;
  isActive?: boolean;
  imageUrl?: string;
  images?: string[];
  rating?: number;
  reviewCount?: number;
}

export interface AdminCategory {
  id: string;
  code?: string | null;
  name: string;
  slug?: string;
  description?: string | null;
  isActive: boolean;
  sortOrder?: number;
  productCount?: number;
  iconUrl?: string;
}

export interface Promotion {
  id: string;
  code: string;
  description?: string;
  discountType: string;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  startDate?: string | null;
  expiryDate?: string | null;
  maxUses?: number | null;
  usedCount?: number;
  maxUsesPerUser?: number | null;
  minTier?: string | null;
  scopeType?: string;
  status: string;
  isActive?: boolean;
  disabledReason?: string | null;
  createdAt?: string;
}

export interface Customer {
  id: string;
  code?: string | null;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  role?: string;
  isLocked?: boolean;
  membershipTier?: string;
  totalSpent12m?: number;
  orderCount?: number;
  availablePoints?: number;
  address?: string | null;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface MembershipTier {
  tier: string;
  minSpent: number;
  spendPerPoint: number;
  maxPointsPercent: number;
  freeShipThreshold?: number | null;
}

export interface ReturnReq {
  id: string;
  orderId: string;
  orderDisplayCode?: string | null;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  note?: string | null;
  status: string;
  adminNote?: string | null;
  refundAmount?: number;
  refundStatus?: string | null;
  refundId?: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  oldValueJson?: string | null;
  newValueJson?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface AdminReview {
  id: string;
  productId: string;
  productName?: string | null;
  userId?: string | null;
  userName?: string | null;
  rating: number;
  comment?: string | null;
  createdAt: string;
  isHidden?: boolean;
  adminReply?: string | null;
  adminRepliedAt?: string | null;
}
