import React from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { KvRow, SparkModal, TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { fmtMoney, TIER_LABELS } from '../../../utils/adminFormatters';
import type { MembershipTier } from '../../../utils/adminTypes';

export function MembershipAdminPage({
  tiersLoading,
  tiersError,
  tierDraft,
  setTierDraft,
  selectedTier,
  setSelectedTier,
  canEdit,
  resetMembers,
  loadTiers,
  saveTiers,
  adjustId,
  setAdjustId,
  adjustPointsValue,
  setAdjustPointsValue,
  adjustReason,
  setAdjustReason,
  adjustError,
  adjustBusy,
  adjustPoints,
}: {
  tiersLoading: boolean;
  tiersError: string | null;
  tierDraft: MembershipTier[];
  setTierDraft: React.Dispatch<React.SetStateAction<MembershipTier[]>>;
  selectedTier: MembershipTier | null;
  setSelectedTier: React.Dispatch<React.SetStateAction<MembershipTier | null>>;
  canEdit: boolean;
  resetMembers: () => void;
  loadTiers: () => Promise<void>;
  saveTiers: () => Promise<void>;
  adjustId: string;
  setAdjustId: (v: string) => void;
  adjustPointsValue: string;
  setAdjustPointsValue: (v: string) => void;
  adjustReason: string;
  setAdjustReason: (v: string) => void;
  adjustError: string | null;
  adjustBusy: boolean;
  adjustPoints: (e: React.FormEvent) => Promise<void>;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <div className="sa-toolbar">
          <div className="sa-toolbar-right">
            <button type="button" className="sa-page-toolbar-icon-btn" title="Đặt lại cấu hình (hủy thay đổi chưa lưu)" aria-label="Đặt lại cấu hình" onClick={resetMembers} data-testid="admin-members-reset-btn"><RotateCcw size={18} strokeWidth={2} /></button>
            <button type="button" className="sa-page-toolbar-icon-btn" title="Làm mới" aria-label="Làm mới" onClick={() => void loadTiers()} data-testid="admin-members-refresh-btn"><RotateCcw size={18} strokeWidth={2} /></button>
          </div>
        </div>
        {tiersLoading ? (
          <TableSkeleton />
        ) : tierDraft.length === 0 ? (
          <>
            {tiersError && <p className="sa-error">{tiersError}</p>}
            <EmptyState title="Chưa có cấu hình hạng" desc="Cấu hình hạng hội viên sẽ hiển thị tại đây." />
          </>
        ) : (
          <>
            {tiersError && <p className="sa-error">{tiersError}</p>}
            <div className="sa-table-wrap" style={{ marginBottom: '1rem' }}>
              <table>
                <thead><tr><th>STT</th><th>Hạng</th><th>Ngưỡng chi tiêu</th><th>Chi tiêu / 1 điểm</th><th>Trần dùng điểm (%)</th><th>Ngưỡng freeship</th><th>Thao tác</th></tr></thead>
                <tbody>
                  {tierDraft.map((t, i) => (
                    <tr key={t.tier}>
                      <td>{i + 1}</td>
                      <td>{TIER_LABELS[t.tier] ?? t.tier} ({t.tier})</td>
                      <td><input className="sa-input" type="number" min={0} value={t.minSpent} onChange={e => setTierDraft(prev => prev.map((x, j) => j === i ? { ...x, minSpent: Number(e.target.value) || 0 } : x))} aria-label={`Ngưỡng ${t.tier}`} /></td>
                      <td><input className="sa-input" type="number" min={1} value={t.spendPerPoint} onChange={e => setTierDraft(prev => prev.map((x, j) => j === i ? { ...x, spendPerPoint: Number(e.target.value) || 1 } : x))} aria-label={`Tích điểm ${t.tier}`} /></td>
                      <td><input className="sa-input" type="number" min={0} max={100} value={t.maxPointsPercent} onChange={e => setTierDraft(prev => prev.map((x, j) => j === i ? { ...x, maxPointsPercent: Number(e.target.value) || 0 } : x))} aria-label={`Trần điểm ${t.tier}`} /></td>
                      <td><input className="sa-input" type="number" min={0} value={t.freeShipThreshold ?? ''} placeholder="Không đặt" onChange={e => setTierDraft(prev => prev.map((x, j) => j === i ? { ...x, freeShipThreshold: e.target.value === '' ? null : Number(e.target.value) } : x))} aria-label={`Freeship ${t.tier}`} /></td>
                      <td className="sa-actions">
                        <button type="button" className="sa-icon-btn" title="Xem chi tiết hạng" aria-label={`Xem chi tiết hạng ${TIER_LABELS[t.tier] ?? t.tier}`} onClick={() => setSelectedTier(t)}><Eye size={16} strokeWidth={2} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="sa-muted-text">Lưu ý: ngưỡng chi tiêu phải tăng dần theo thứ tự Thường → Bạc → Vàng → Kim cương; thay đổi chỉ áp dụng cho đơn phát sinh sau thời điểm sửa.</p>
            {canEdit && (
              <div className="sa-actions-right">
                <button type="button" onClick={() => void saveTiers()} className="sa-btn" data-testid="admin-save-tiers-btn">Lưu cấu hình hạng</button>
              </div>
            )}
          </>
        )}
      </div>
      {canEdit && (
        <div className="sa-list-card">
          <h3 className="sa-section-title">Điều chỉnh điểm cho 1 khách</h3>
          <form onSubmit={e => void adjustPoints(e)} data-testid="admin-adjust-points-form" noValidate>
            {adjustError && <p className="sa-error">{adjustError}</p>}
            <div className="sa-form-grid">
              <label className="sa-field"><span>Email hoặc ID khách hàng</span>
                <input className="sa-input" value={adjustId} onChange={e => setAdjustId(e.target.value)} data-testid="admin-adjust-user-input" />
              </label>
              <label className="sa-field"><span>Số điểm (dương = cộng, âm = trừ; tối đa 1000/lần)</span>
                <input className="sa-input" type="number" value={adjustPointsValue} onChange={e => setAdjustPointsValue(e.target.value)} data-testid="admin-adjust-points-input" />
              </label>
              <label className="sa-field sa-field-wide"><span>Lý do (bắt buộc)</span>
                <input className="sa-input" value={adjustReason} onChange={e => setAdjustReason(e.target.value)} data-testid="admin-adjust-reason-input" />
              </label>
            </div>
            <div className="sa-actions-right">
              <button type="submit" disabled={adjustBusy} className="sa-btn" data-testid="admin-adjust-points-btn">Điều chỉnh điểm</button>
            </div>
          </form>
        </div>
      )}

      {selectedTier && (
        <SparkModal
          testid="admin-tier-detail"
          title={`Hạng ${TIER_LABELS[selectedTier.tier] ?? selectedTier.tier}`}
          onClose={() => setSelectedTier(null)}
        >
          <KvRow label="Mã hạng" value={selectedTier.tier} />
          <KvRow label="Ngưỡng chi tiêu" value={fmtMoney(selectedTier.minSpent)} />
          <KvRow label="Chi tiêu / 1 điểm" value={fmtMoney(selectedTier.spendPerPoint)} />
          <KvRow label="Trần dùng điểm" value={`${selectedTier.maxPointsPercent}%`} />
          <KvRow label="Ngưỡng freeship" value={selectedTier.freeShipThreshold != null ? fmtMoney(selectedTier.freeShipThreshold) : 'Không đặt'} />
          <p className="sa-muted-text">Ngưỡng chi tiêu tăng dần theo thứ tự Thường → Bạc → Vàng → Kim cương.</p>
        </SparkModal>
      )}
    </section>
  );
}
