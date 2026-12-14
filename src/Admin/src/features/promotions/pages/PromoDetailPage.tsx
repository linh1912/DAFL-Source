import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { apiJson } from '../../../../../Shared/utils/api';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { DISCOUNT_TYPE_LABEL } from '../components/PromoForm';
import { formatDateTimeVN } from '../../../utils/formUtils';
import '../styles/promo-value.css';

/** Tóm tắt KM dùng cho các trang con (cấu trúc khớp Promotion ở AdminPage). */
export interface PromoSummary {
  id: string; code: string; description?: string; discountType: string; discountValue: number;
  minOrderAmount?: number; maxDiscountAmount?: number | null; startDate?: string | null;
  expiryDate?: string | null; maxUses?: number | null; usedCount?: number; maxUsesPerUser?: number | null;
  minTier?: string | null; scopeType?: string; status: string; disabledReason?: string | null; createdAt?: string;
}

/** 1 lượt dùng — đúng DTO PromotionUsageDto (AdminPromotionFeatures.cs:260). */
export interface PromoUsageRow {
  id: string; userId: string; userEmail: string; orderId: string;
  orderDisplayCode?: string | null; discountAmount: number; createdAt: string;
}

const PROMO_STATUS_LABELS: Record<string, string> = { Draft: 'Nháp', Active: 'Đang chạy', Disabled: 'Đã tắt', Expired: 'Hết hạn' };
const PROMO_STATUS_TONE: Record<string, 'yellow' | 'green' | 'red' | 'gray'> = {
  Draft: 'yellow', Active: 'green', Disabled: 'red', Expired: 'gray',
};
const TIER_LABELS: Record<string, string> = { Member: 'Thường', Silver: 'Bạc', Gold: 'Vàng', Diamond: 'Kim cương' };
const SCOPE_LABELS: Record<string, string> = { All: 'Toàn sàn', Category: 'Theo danh mục', Product: 'Theo sản phẩm' };

const fmtMoney = (n?: number | null) => `${(n ?? 0).toLocaleString('vi-VN')}₫`;
const fmtDateShort = (s?: string | null): string => {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? String(s) : d.toLocaleDateString('vi-VN');
};
// Đợt 26 — ngày-giờ dd/mm/yyyy HH:mm (dùng sẵn formatDateTimeVN; toLocaleString cũ kèm giây).
const fmtDateTime = (s?: string | null): string => formatDateTimeVN(s ?? '');
const discountValueText = (p: PromoSummary): string =>
  p.discountType === 'Percentage' ? `${p.discountValue}%`
  : p.discountType === 'FreeShip' ? 'Miễn phí ship'
  : fmtMoney(p.discountValue);

/** Breadcrumb "Quản lý khuyến mãi / <trang hiện tại>" — bấm mục đầu về danh sách. */
/** Breadcrumb "Quản lý khuyến mãi / <trang hiện tại>" — chữ thường (đợt 26):
 *  mục đầu là <span>, không còn là nút. Prop onBackToList giữ lại vì nút
 *  "Quay lại" ở header trang chi tiết vẫn dùng nó. */
export function PromoBreadcrumb({ current, onBackToList }: { current: string; onBackToList: () => void }) {
  void onBackToList;
  return (
    <nav className="sa-breadcrumb" aria-label="Breadcrumb" data-testid="admin-promo-breadcrumb">
      <span className="sa-breadcrumb-link">Quản lý khuyến mãi</span>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}

const Kv = ({ label, value, testid }: { label: string; value: React.ReactNode; testid?: string }) => (
  <div className="sa-promo-kv" data-testid={testid}>
    <span className="sa-promo-kv-label">{label}</span>
    <span className="sa-promo-kv-value">{value}</span>
  </div>
);

// ============================================================================
// TRANG CHI TIẾT — /promotions/:code (chỉ xem, không sửa tại đây)
// ============================================================================

export function PromoDetailPage({ promo, onBackToList, onEdit }: {
  promo: PromoSummary;
  onBackToList: () => void;
  onEdit?: () => void;
}) {
  // Chỉ sửa được voucher Nháp (quy tắc Draft-only hiện có — BE cũng chặn sửa
  // voucher không còn Nháp); voucher khác trạng thái thì ẩn nút Chỉnh sửa.
  const canEdit = Boolean(onEdit) && promo.status === 'Draft';
  const remaining = promo.maxUses != null ? Math.max(0, promo.maxUses - (promo.usedCount ?? 0)) : null;
  return (
    <section className="sa-promo-page" data-testid="admin-promo-detail-page">
      <PromoBreadcrumb current="Chi tiết" onBackToList={onBackToList} />
      <div className="sa-promo-page-head sa-page-sticky-head">
        <div className="sa-promo-page-head-text">
          <h2>Chi tiết khuyến mãi</h2>
          <p>Mã <span className="sa-coupon-tag">{promo.code}</span></p>
        </div>
        <div className="sa-promo-page-head-actions">
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-detail-back-btn" onClick={onBackToList}>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Quay lại
          </button>
          {canEdit && (
            <button type="button" className="sa-btn" data-testid="admin-promo-detail-edit-btn" onClick={onEdit}>
              <Pencil size={16} strokeWidth={2} aria-hidden="true" /> Chỉnh sửa
            </button>
          )}
        </div>
      </div>

      <div className="sa-promo-detail-grid">
        <div className="sa-list-card sa-promo-detail-card" data-testid="admin-promo-detail-general">
          <h3>Thông tin chung</h3>
          <Kv label="Mã khuyến mãi" value={<span className="sa-coupon-tag">{promo.code}</span>} testid="admin-promo-detail-code" />
          <Kv label="Mô tả" value={promo.description || '—'} />
          <Kv label="Loại giảm" value={DISCOUNT_TYPE_LABEL[promo.discountType] ?? promo.discountType} />
          <Kv label="Giá trị" value={discountValueText(promo)} />
          <Kv
            label="Trạng thái"
            value={<Badge tone={PROMO_STATUS_TONE[promo.status] ?? 'gray'}>{PROMO_STATUS_LABELS[promo.status] ?? promo.status}</Badge>}
          />
          {promo.disabledReason && <Kv label="Lý do tắt" value={promo.disabledReason} />}
        </div>

        <div className="sa-list-card sa-promo-detail-card" data-testid="admin-promo-detail-conditions">
          <h3>Điều kiện áp dụng</h3>
          <Kv label="Đơn hàng tối thiểu" value={fmtMoney(promo.minOrderAmount)} />
          <Kv label="Giảm tối đa" value={promo.maxDiscountAmount != null ? fmtMoney(promo.maxDiscountAmount) : '—'} />
          <Kv label="Số lượt dùng tối đa" value={promo.maxUses != null ? String(promo.maxUses) : 'Không giới hạn'} />
          <Kv label="Lượt dùng / người" value={promo.maxUsesPerUser != null ? String(promo.maxUsesPerUser) : '—'} />
          <Kv label="Phạm vi áp dụng" value={SCOPE_LABELS[promo.scopeType ?? 'All'] ?? (promo.scopeType ?? '—')} />
          <Kv label="Đối tượng áp dụng" value={promo.minTier ? `Hạng ${TIER_LABELS[promo.minTier] ?? promo.minTier} trở lên` : 'Mọi khách hàng'} />
        </div>

        <div className="sa-list-card sa-promo-detail-card" data-testid="admin-promo-detail-time">
          <h3>Thời gian</h3>
          <Kv label="Ngày bắt đầu" value={fmtDateTime(promo.startDate)} />
          <Kv label="Ngày hết hạn" value={fmtDateTime(promo.expiryDate)} />
          <Kv label="Ngày tạo" value={fmtDateTime(promo.createdAt)} />
        </div>

        <div className="sa-list-card sa-promo-detail-card" data-testid="admin-promo-detail-stats">
          <h3>Thống kê sử dụng</h3>
          <Kv label="Tổng lượt đã dùng" value={String(promo.usedCount ?? 0)} testid="admin-promo-detail-used-count" />
          <Kv label="Lượt còn lại" value={remaining != null ? String(remaining) : 'Không giới hạn'} />
          <Kv label="Giới hạn lượt dùng" value={promo.maxUses != null ? String(promo.maxUses) : 'Không giới hạn'} />
        </div>
      </div>
    </section>
  );
}