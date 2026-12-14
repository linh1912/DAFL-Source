import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, RefreshCw, Tag, CheckCircle2, Gift, Calendar, Sparkles } from 'lucide-react';
import { apiJson } from '../../../../../Shared/utils/api';
import { formatPrice } from '../../../utils/formatters';

/**
 * Trang Hội viên riêng (/membership).
 * Dùng 3 endpoint đã có ở backend (Program.cs § Membership):
 *  - GET /api/membership/me — hạng, số dư điểm, chi tiêu 12 tháng, hạng tiếp theo
 *  - GET /api/membership/points — sổ cái điểm (lịch sử tích/dùng điểm)
 *  - GET /api/membership/vouchers — voucher của tôi (công khai đúng hạng + cá nhân)
 * 1 điểm = 1.000đ khi thanh toán (MembershipService.PointsValueVnd).
 */

export interface MembershipInfo {
  tier: string;
  tierLabel: string;
  availablePoints: number;
  expiringSoonPoints: number;
  totalSpent12m: number;
  nextTierSpent: number;
  nextTier?: string | null;
  nextTierLabel?: string | null;
  spendPerPoint: number;
  maxPointsPercent: number;
  freeShipThreshold?: number | null;
  autoUsePoints: boolean;
  defaultPaymentMethod?: string | null;
  birthDate?: string | null;
}

export interface PointLedgerEntry {
  id: string;
  type: string;
  points: number;
  expiresAt?: string | null;
  reason?: string | null;
  orderId?: string | null;
  createdAt: string;
}

export interface MyVoucher {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  expiryDate?: string | null;
  minTier?: string | null;
  isPersonal: boolean;
}

/** 1 điểm = 1.000đ (khớp MembershipService.PointsValueVnd). */
export const POINTS_VALUE_VND = 1000;

export const TIER_LABELS: Record<string, string> = {
  Member: 'Thường',
  Silver: 'Bạc',
  Gold: 'Vàng',
  Diamond: 'Kim cương',
};

const TIER_ORDER = ['Member', 'Silver', 'Gold', 'Diamond'];

const LEDGER_TYPE_LABELS: Record<string, string> = {
  EARN: 'Tích điểm',
  USE: 'Dùng điểm',
  REFUND: 'Hoàn điểm',
  REVOKE: 'Thu hồi điểm',
  EXPIRED: 'Điểm hết hạn',
  ADMIN_ADJUST: 'Quản trị viên điều chỉnh',
};

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('vi-VN') : '—';

const freeShipText = (threshold?: number | null) => {
  if (threshold == null) return 'Chưa có ưu đãi freeship riêng theo hạng';
  if (threshold === 0) return 'Miễn phí vận chuyển mọi đơn hàng';
  return `Miễn phí vận chuyển cho đơn từ ${formatPrice(threshold)}`;
};

export interface MembershipPageProps {
  onBack: () => void;
}

export const MembershipPage: React.FC<MembershipPageProps> = ({ onBack }) => {
  const [info, setInfo] = useState<MembershipInfo | null>(null);
  const [history, setHistory] = useState<PointLedgerEntry[]>([]);
  const [vouchers, setVouchers] = useState<MyVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [birthDateInput, setBirthDateInput] = useState('');
  const [birthDateError, setBirthDateError] = useState<string | null>(null);
  const [birthDateSuccess, setBirthDateSuccess] = useState<string | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [voucherSuccess, setVoucherSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [me, points, voucherRes] = await Promise.all([
        apiJson<MembershipInfo>('/api/membership/me'),
        apiJson<PointLedgerEntry[]>('/api/membership/points?page=1&pageSize=20'),
        apiJson<MyVoucher[]>('/api/membership/vouchers'),
      ]);
      if (me.body?.success && me.body.data) setInfo(me.body.data);
      else {
        setError(me.body?.message || 'Không tải được thông tin hội viên. Vui lòng đăng nhập lại.');
        setLoading(false);
        return;
      }
      if (points.body?.success && Array.isArray(points.body.data)) setHistory(points.body.data);
      if (voucherRes.body?.success && Array.isArray(voucherRes.body.data)) setVouchers(voucherRes.body.data);
    } catch {
      setError('Không thể kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (info?.birthDate) setBirthDateInput(info.birthDate.slice(0, 10));
  }, [info?.birthDate]);

  /** Lưu ngày sinh — PUT /api/membership/preferences (BE validate tuổi 10–120, sửa 1 lần/90 ngày). */
  const saveBirthDate = async () => {
    setBirthDateError(null);
    setBirthDateSuccess(null);
    if (!birthDateInput) return;
    try {
      const res = await apiJson('/api/membership/preferences', {
        method: 'PUT',
        body: JSON.stringify({ birthDate: birthDateInput || null }),
      });
      if (res.body?.success) {
        setBirthDateSuccess('Đã cập nhật ngày sinh.');
        await load();
      } else {
        setBirthDateError(res.body?.message || 'Không thể cập nhật ngày sinh.');
      }
    } catch {
      setBirthDateError('Không thể kết nối đến máy chủ.');
    }
  };

  /** Nhận voucher sinh nhật — POST /api/membership/birthday-voucher. Nút luôn bấm được để BE trả lỗi thật. */
  const claimBirthdayVoucher = async () => {
    setVoucherError(null);
    setVoucherSuccess(null);
    try {
      const res = await apiJson('/api/membership/birthday-voucher', { method: 'POST' });
      if (res.body?.success) {
        setVoucherSuccess(res.body.message);
        await load();
      } else {
        setVoucherError(res.body?.message || 'Không thể nhận voucher sinh nhật.');
      }
    } catch {
      setVoucherError('Không thể kết nối đến máy chủ.');
    }
  };

  const pointsValue = (info?.availablePoints ?? 0) * POINTS_VALUE_VND;
  const nextGoal = info?.nextTierSpent ?? 0;
  const spent = info?.totalSpent12m ?? 0;
  const progress = nextGoal > 0 ? Math.min(100, Math.round((spent / nextGoal) * 100)) : 100;

  return (
    <section className="membership-page orders-page" data-testid="membership-page">
      <div className="membership-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 14px', fontSize: '0.84rem' }}
              onClick={onBack}
            >
              <ArrowLeft size={15} /> Tiếp tục mua sắm
            </button>
            <h1 className="page-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Award size={26} color="var(--primary)" /> Hội viên của tôi
            </h1>
          </div>
          <p className="page-subtitle" style={{ margin: '8px 0 0' }}>
            Hạng hội viên, số dư điểm và ưu đãi của bạn — 1 điểm = 1.000đ khi thanh toán.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void load()}
          disabled={loading}
          style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          data-testid="membership-refresh-btn"
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          Làm mới
        </button>
      </div>

      {loading && (
        <div className="membership-panel" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          Đang tải thông tin hội viên...
        </div>
      )}

      {error && !loading && (
        <div className="empty-state-card" data-testid="membership-login-required">
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && info && (
        <>
          {/* Khung tổng quan hạng & điểm hội viên */}
          <div className="membership-hero-card" data-testid="membership-tier">
            <div className="membership-tier-col">
              <span className="membership-kicker">Hạng hiện tại</span>
              <div className="membership-tier-name">{info.tierLabel}</div>
              <div className="membership-tier-spend">
                Chi tiêu 12 tháng: <strong>{formatPrice(spent)}</strong>
                {info.nextTierLabel ? (
                  <> — còn <strong>{formatPrice(Math.max(0, nextGoal - spent))}</strong> nữa để lên hạng {info.nextTierLabel}</>
                ) : (
                  <> — bạn đang ở hạng cao nhất</>
                )}
              </div>
              {info.nextTierLabel && (
                <div
                  className="membership-progress-track"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="membership-progress-fill" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>

            <div className="membership-points-wallet">
              <span className="membership-kicker">Số dư điểm khả dụng</span>
              <div className="membership-points-value" data-testid="membership-points-balance">
                {info.availablePoints.toLocaleString('vi-VN')} điểm
              </div>
              <div className="membership-points-equiv">
                Tương đương <strong>{formatPrice(pointsValue)}</strong> khi thanh toán
                {info.expiringSoonPoints > 0 && (
                  <span className="membership-expiring-note">
                    {' '}— sắp hết hạn: {info.expiringSoonPoints.toLocaleString('vi-VN')} điểm
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="membership-grid">
            {/* Cột trái: Quyền lợi & Ngày sinh */}
            <div className="membership-col">
              <section className="membership-panel" data-testid="membership-benefits">
                <div className="membership-panel-head">
                  <Sparkles size={18} color="var(--primary)" />
                  <h2>Quyền lợi hạng {info.tierLabel}</h2>
                </div>

                <div className="membership-tier-stepper">
                  {TIER_ORDER.map(t => {
                    const active = t === info.tier;
                    return (
                      <span
                        key={t}
                        data-testid={`membership-tier-badge-${t}`}
                        className={`membership-tier-pill ${active ? 'active' : ''}`}
                      >
                        {TIER_LABELS[t]}
                        {active ? ' • Hạng của bạn' : ''}
                      </span>
                    );
                  })}
                </div>

                <ul className="membership-benefit-list">
                  <li>
                    <CheckCircle2 size={16} color="var(--primary)" />
                    <span>Tích 1 điểm cho mỗi {info.spendPerPoint.toLocaleString('vi-VN')}đ chi tiêu.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} color="var(--primary)" />
                    <span>Dùng điểm giảm tối đa {info.maxPointsPercent}% giá trị đơn hàng.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} color="var(--primary)" />
                    <span>{freeShipText(info.freeShipThreshold)}.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} color="var(--primary)" />
                    <span>1 điểm = 1.000đ khi thanh toán; điểm hết hạn sau 12 tháng.</span>
                  </li>
                  {(info.tier === 'Gold' || info.tier === 'Diamond') && (
                    <li>
                      <CheckCircle2 size={16} color="var(--primary)" />
                      <span>Voucher sinh nhật hằng năm (nhận trong 30 ngày quanh ngày sinh).</span>
                    </li>
                  )}
                </ul>
              </section>

              <section className="membership-panel" data-testid="birthdate-section">
                <div className="membership-panel-head">
                  <Gift size={18} color="var(--primary)" />
                  <h2>Ngày sinh &amp; voucher sinh nhật</h2>
                </div>

                <div className="membership-birthdate-row">
                  <label htmlFor="birthdate-input" className="form-label" style={{ margin: 0 }}>
                    Ngày sinh
                  </label>
                  <input
                    id="birthdate-input"
                    type="date"
                    className="form-input membership-date-input"
                    data-testid="birthdate-input"
                    value={birthDateInput}
                    onChange={e => setBirthDateInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="birthdate-save-btn"
                    onClick={() => void saveBirthDate()}
                  >
                    Lưu ngày sinh
                  </button>
                </div>

                {birthDateError && (
                  <p data-testid="birthdate-error-msg" className="membership-feedback error">
                    {birthDateError}
                  </p>
                )}
                {birthDateSuccess && (
                  <p data-testid="birthdate-success-msg" className="membership-feedback success">
                    {birthDateSuccess}
                  </p>
                )}

                <div className="membership-birthday-box">
                  <p>
                    <Calendar size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                    Chỉ hạng Vàng trở lên, trong 30 ngày quanh ngày sinh, mỗi năm 1 lần.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    data-testid="claim-birthday-voucher-btn"
                    onClick={() => void claimBirthdayVoucher()}
                  >
                    Nhận voucher sinh nhật
                  </button>
                </div>

                {voucherError && (
                  <p data-testid="birthday-voucher-error-msg" className="membership-feedback error">
                    {voucherError}
                  </p>
                )}
                {voucherSuccess && (
                  <p data-testid="birthday-voucher-success-msg" className="membership-feedback success">
                    {voucherSuccess}
                  </p>
                )}
              </section>
            </div>

            {/* Cột phải: Ưu đãi & Lịch sử điểm */}
            <div className="membership-col">
              <section className="membership-panel">
                <div className="membership-panel-head">
                  <Tag size={18} color="var(--primary)" />
                  <h2>Ưu đãi của tôi</h2>
                </div>

                {vouchers.length === 0 ? (
                  <div className="membership-empty-inline">Bạn chưa có voucher nào.</div>
                ) : (
                  <div className="membership-list" data-testid="membership-vouchers">
                    {vouchers.map(v => (
                      <div key={v.id} className="membership-voucher-ticket" data-testid={`membership-voucher-${v.code}`}>
                        <div className="membership-voucher-head">
                          <span className="membership-voucher-code">{v.code}</span>
                          {v.isPersonal && <span className="membership-personal-tag">Cá nhân</span>}
                        </div>
                        <div className="membership-voucher-desc">{v.description}</div>
                        <div className="membership-voucher-meta">
                          Giảm {v.discountType === 'Percentage' ? `${v.discountValue}%` : formatPrice(v.discountValue)}
                          {v.maxDiscountAmount ? `, tối đa ${formatPrice(v.maxDiscountAmount)}` : ''}
                          {v.minOrderAmount > 0 ? `, đơn tối thiểu ${formatPrice(v.minOrderAmount)}` : ''}
                          {v.expiryDate ? ` — hết hạn ${fmtDate(v.expiryDate)}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="membership-panel" data-testid="membership-history">
                <div className="membership-panel-head">
                  <Award size={18} color="var(--primary)" />
                  <h2>Lịch sử điểm</h2>
                </div>

                {history.length === 0 ? (
                  <div className="membership-empty-inline">Chưa có giao dịch điểm nào.</div>
                ) : (
                  <div className="membership-list">
                    {history.map(h => (
                      <div key={h.id} className="membership-history-row" data-testid={`membership-history-item-${h.id}`}>
                        <div>
                          <div className="membership-history-title">
                            <strong>{LEDGER_TYPE_LABELS[h.type] ?? h.type}</strong>
                            {h.reason ? ` — ${h.reason}` : ''}
                          </div>
                          <div className="membership-history-date">
                            {fmtDate(h.createdAt)}
                            {h.expiresAt ? ` — hết hạn ${fmtDate(h.expiresAt)}` : ''}
                          </div>
                        </div>
                        <span className={`membership-history-delta ${h.points >= 0 ? 'plus' : 'minus'}`}>
                          {h.points >= 0 ? `+${h.points}` : h.points} điểm
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default MembershipPage;
