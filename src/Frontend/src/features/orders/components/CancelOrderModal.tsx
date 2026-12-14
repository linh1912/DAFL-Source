import React from 'react';
import { X } from 'lucide-react';
import { OrderHistory } from '../types/orders.types';

interface CancelOrderModalProps {
  cancelTarget: OrderHistory | null;
  cancelReasonChoice: string;
  setCancelReasonChoice: (val: string) => void;
  cancelReasonText: string;
  setCancelReasonText: (val: string) => void;
  cancelBusy: boolean;
  cancelError: string | null;
  onClose: () => void;
  onConfirmCancel: () => void;
}

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  cancelTarget,
  cancelReasonChoice,
  setCancelReasonChoice,
  cancelReasonText,
  setCancelReasonText,
  cancelBusy,
  cancelError,
  onClose,
  onConfirmCancel,
}) => {
  if (!cancelTarget) return null;

  return (
    <div className="modal-overlay" onClick={() => !cancelBusy && onClose()}>
      <div className="modal-content cancel-dialog" onClick={e => e.stopPropagation()} data-testid="cancel-order-dialog">
        <div className="modal-header">
          <h2 className="modal-title" style={{ margin: 0 }}>
            Hủy đơn {cancelTarget.orderDisplayCode || `#${cancelTarget.orderCode}`}?
          </h2>
          <button className="close-btn" onClick={onClose} disabled={cancelBusy} title="Đóng">
            <X size={20} />
          </button>
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: 14 }}>
          Đơn hàng sẽ bị hủy và số lượng sản phẩm được hoàn về kho. Thao tác này không thể hoàn tác.
        </p>
        <div className="form-group">
          <label className="form-label" htmlFor="cancel-reason-select">Lý do hủy đơn</label>
          <select
            id="cancel-reason-select"
            className="form-input"
            value={cancelReasonChoice}
            onChange={e => setCancelReasonChoice(e.target.value)}
            data-testid="cancel-reason-select"
          >
            <option value="Đổi ý, không muốn mua nữa">Đổi ý, không muốn mua nữa</option>
            <option value="Đặt nhầm sản phẩm">Đặt nhầm sản phẩm</option>
            <option value="Tìm được giá tốt hơn">Tìm được giá tốt hơn</option>
            <option value="Thời gian giao hàng quá lâu">Thời gian giao hàng quá lâu</option>
            <option value="Khác">Khác</option>
          </select>
        </div>
        {cancelReasonChoice === 'Khác' && (
          <div className="form-group">
            <label className="form-label" htmlFor="cancel-reason-input">Nhập lý do của bạn</label>
            <input
              id="cancel-reason-input"
              className="form-input"
              value={cancelReasonText}
              onChange={e => setCancelReasonText(e.target.value)}
              placeholder="Ví dụ: Tôi muốn đổi sang sản phẩm khác"
              data-testid="cancel-reason-input"
            />
          </div>
        )}
        {cancelError && (
          <div style={{ color: '#d81b60', fontSize: '0.85rem', marginBottom: 12 }}>{cancelError}</div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={cancelBusy}
            data-testid="cancel-cancel-btn"
          >
            Không hủy nữa
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onConfirmCancel}
            disabled={cancelBusy}
            data-testid="cancel-confirm-btn"
          >
            {cancelBusy ? 'Đang hủy đơn...' : 'Xác nhận hủy đơn'}
          </button>
        </div>
      </div>
    </div>
  );
};
