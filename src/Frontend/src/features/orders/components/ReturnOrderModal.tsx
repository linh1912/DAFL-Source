import React from 'react';
import { X } from 'lucide-react';
import { OrderHistory } from '../types/orders.types';

interface ReturnOrderModalProps {
  returnTarget: OrderHistory | null;
  returnProductId: string;
  setReturnProductId: (val: string) => void;
  returnQty: number;
  setReturnQty: (val: number) => void;
  returnReason: string;
  setReturnReason: (val: string) => void;
  returnNote: string;
  setReturnNote: (val: string) => void;
  returnBusy: boolean;
  returnError: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ReturnOrderModal: React.FC<ReturnOrderModalProps> = ({
  returnTarget,
  returnProductId,
  setReturnProductId,
  returnQty,
  setReturnQty,
  returnReason,
  setReturnReason,
  returnNote,
  setReturnNote,
  returnBusy,
  returnError,
  onClose,
  onSubmit,
}) => {
  if (!returnTarget) return null;

  return (
    <div className="modal-overlay" onClick={() => !returnBusy && onClose()}>
      <div className="modal-content cancel-dialog" onClick={e => e.stopPropagation()} data-testid="return-order-dialog">
        <div className="modal-header">
          <h2 className="modal-title" style={{ margin: 0 }}>
            Yêu cầu trả hàng {returnTarget.orderDisplayCode || `#${returnTarget.orderCode}`}
          </h2>
          <button className="close-btn" onClick={onClose} disabled={returnBusy} title="Đóng">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="return-product-select">Sản phẩm cần trả</label>
            <select
              id="return-product-select"
              className="form-input"
              value={returnProductId}
              onChange={e => { setReturnProductId(e.target.value); setReturnQty(1); }}
              data-testid="return-product-select"
            >
              {returnTarget.items.map(it => (
                <option key={it.id} value={it.productId}>
                  {it.productName} (đã mua: {it.quantity})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="return-qty-input">Số lượng trả</label>
            <input
              id="return-qty-input"
              type="number"
              min={1}
              max={returnTarget.items.find(it => it.productId === returnProductId)?.quantity || 1}
              className="form-input"
              value={returnQty}
              onChange={e => setReturnQty(Math.max(1, Number(e.target.value) || 1))}
              data-testid="return-qty-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="return-reason-select">Lý do trả hàng</label>
            <select
              id="return-reason-select"
              className="form-input"
              value={returnReason}
              onChange={e => setReturnReason(e.target.value)}
              data-testid="return-reason-select"
            >
              <option value="Sản phẩm lỗi / hư hỏng">Sản phẩm lỗi / hư hỏng</option>
              <option value="Giao sai sản phẩm / thiếu hàng">Giao sai sản phẩm / thiếu hàng</option>
              <option value="Không đúng mô tả">Không đúng mô tả</option>
              <option value="Đổi ý / không phù hợp">Đổi ý / không phù hợp</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="return-note-input">Ghi chú thêm (không bắt buộc)</label>
            <textarea
              id="return-note-input"
              rows={2}
              className="form-input"
              placeholder="Mô tả chi tiết tình trạng sản phẩm..."
              value={returnNote}
              onChange={e => setReturnNote(e.target.value)}
              data-testid="return-note-input"
            />
          </div>
          {returnError && (
            <div style={{ color: '#d81b60', fontSize: '0.85rem', marginBottom: 12 }}>{returnError}</div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={returnBusy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={returnBusy} data-testid="return-submit-btn">
              {returnBusy ? 'Đang gửi...' : 'Gửi yêu cầu trả hàng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
