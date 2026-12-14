import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { apiJson } from '../../../../../Shared/utils/api';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { DISCOUNT_TYPE_LABEL } from '../components/PromoForm';
import { formatDateTimeVN } from '../../../utils/formUtils';
import '../styles/promo-value.css';
import { PromoBreadcrumb, type PromoSummary, type PromoUsageRow } from './PromoDetailPage';
export type { PromoSummary, PromoUsageRow };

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

const Kv = ({ label, value, testid }: { label: string; value: React.ReactNode; testid?: string }) => (
  <div className="sa-promo-kv" data-testid={testid}>
    <span className="sa-promo-kv-label">{label}</span>
    <span className="sa-promo-kv-value">{value}</span>
  </div>
);

// ============================================================================
// TRANG LỊCH SỬ SỬ DỤNG — /promotions/:code/usages
// ============================================================================

const USAGE_PAGE_SIZE = 10;

export function PromoUsagesPage({ promo, onBackToList }: {
  promo: PromoSummary;
  onBackToList: () => void;
}) {
  const [rows, setRows] = useState<PromoUsageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadUsages = useCallback(async (p: number) => {
    setLoading(true); setError(null);
    try {
      const { body } = await apiJson<PromoUsageRow[] | { items?: PromoUsageRow[]; total?: number }>(
        `/api/admin/promotions/${promo.id}/usage?page=${p}&pageSize=${USAGE_PAGE_SIZE}`,
        { skipAuthHandler: true },
      );
      const raw = body?.data;
      const list = Array.isArray(raw) ? raw : (raw?.items ?? null);
      if (body?.success && Array.isArray(list)) {
        setRows(list);
        setHasNext(list.length === USAGE_PAGE_SIZE);
      } else {
        setError((body as { message?: string } | null)?.message || 'Không tải được lịch sử sử dụng.');
        setRows([]);
      }
    } catch {
      setError('Không thể kết nối đến máy chủ.');
      setRows([]);
    } finally { setLoading(false); }
  }, [promo.id]);

  useEffect(() => { void loadUsages(page); }, [page, loadUsages]);
  useEffect(() => { setPage(1); }, [promo.id]);

  // Lọc client-side TRÊN TRANG HIỆN TẠI (endpoint không có tham số tìm/lọc):
  // mã đơn hoặc email khách chứa từ khóa (không phân biệt hoa/thường),
  // ngày sử dụng trong khoảng đã chọn (so theo ngày YYYY-MM-DD).
  const q = search.trim().toLowerCase();
  const filtered = rows.filter(u => {
    if (q) {
      const orderCode = (u.orderDisplayCode ?? u.orderId ?? '').toLowerCase();
      if (!orderCode.includes(q) && !(u.userEmail ?? '').toLowerCase().includes(q)) return false;
    }
    const day = (u.createdAt || '').slice(0, 10);
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  });

  // Phân trang kiểu reviews: tổng = số dòng đã thấy (+1 dòng ảo khi còn trang sau).
  const totalPages = hasNext ? page + 1 : page;
  const totalForPager = (page - 1) * USAGE_PAGE_SIZE + rows.length + (hasNext ? 1 : 0);

  return (
    <section className="sa-promo-page" data-testid="admin-promo-usages-page">
      <PromoBreadcrumb current="Lượt sử dụng" onBackToList={onBackToList} />
      <div className="sa-promo-page-head sa-page-sticky-head">
        <div className="sa-promo-page-head-text">
          <h2>Lịch sử sử dụng khuyến mãi</h2>
          <p>Mã <span className="sa-coupon-tag">{promo.code}</span></p>
        </div>
        <div className="sa-promo-page-head-actions">
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-usages-back-btn" onClick={onBackToList}>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Quay lại
          </button>
        </div>
      </div>

      <div className="sa-list-card sa-promo-usages-overview" data-testid="admin-promo-usages-overview">
        <Kv label="Mã khuyến mãi" value={<span className="sa-coupon-tag">{promo.code}</span>} />
        <Kv label="Mô tả" value={promo.description || '—'} />
        <Kv label="Loại giảm" value={DISCOUNT_TYPE_LABEL[promo.discountType] ?? promo.discountType} />
        <Kv label="Giá trị" value={discountValueText(promo)} />
        <Kv label="Tổng lượt đã dùng" value={String(promo.usedCount ?? 0)} testid="admin-promo-usages-total" />
      </div>

      <div className="sa-list-card">
        <div className="sa-promo-usages-toolbar">
          <input
            type="search"
            className="sa-input"
            placeholder="Tìm theo mã đơn, email khách..."
            value={search}
            data-testid="admin-promo-usages-search-input"
            aria-label="Tìm theo mã đơn, email khách"
            onChange={e => setSearch(e.target.value)}
          />
          <label className="sa-promo-usages-date">
            <span>Từ ngày</span>
            <input type="date" className="sa-input" value={dateFrom} data-testid="admin-promo-usages-date-from" aria-label="Lọc từ ngày" onChange={e => setDateFrom(e.target.value)} />
          </label>
          <label className="sa-promo-usages-date">
            <span>Đến ngày</span>
            <input type="date" className="sa-input" value={dateTo} data-testid="admin-promo-usages-date-to" aria-label="Lọc đến ngày" onChange={e => setDateTo(e.target.value)} />
          </label>
        </div>
        {loading ? (
          <p className="sa-muted-text">Đang tải lịch sử sử dụng...</p>
        ) : error ? (
          <p className="sa-error">{error}</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={q || dateFrom || dateTo ? 'Không tìm thấy lượt sử dụng' : 'Chưa có lượt sử dụng nào'}
            desc={q || dateFrom || dateTo ? 'Thử đổi từ khóa hoặc khoảng ngày khác.' : 'Mã này chưa được khách hàng sử dụng.'}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Số tiền giảm</th><th>Thời gian sử dụng</th></tr></thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td><span className="sa-code">{u.orderDisplayCode ?? u.orderId}</span></td>
                    <td>{u.userEmail}</td>
                    <td className="sa-cell-money"><span className="sa-money">{fmtMoney(u.discountAmount)}</span></td>
                    <td>{fmtDateTime(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 0 && (
          <Pagination page={page} totalPages={totalPages} total={totalForPager} pageSize={USAGE_PAGE_SIZE} testid="admin-promo-usages-pagination" onPage={setPage} />
        )}
      </div>
    </section>
  );
}