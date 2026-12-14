import React from 'react';
import { Bell, CreditCard, Package, Tag, X } from 'lucide-react';
import { timeAgoVi } from '../../../utils/shops';
import { NotificationItem } from '../types/notifications.types';

interface NotificationsModalProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  notifications,
  unreadCount,
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="notifications-modal">
      <div className="modal-content notif-modal" onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 520 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={20} color="var(--primary)" />
            <h2 className="modal-title">Thông báo</h2>
            {unreadCount > 0 && (
              <span className="badge-count" style={{ position: 'static' }}>{unreadCount} mới</span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="notif-mark-all-btn"
              onClick={onMarkAllAsRead}
              data-testid="mark-all-read-btn"
            >
              Đánh dấu đã đọc tất cả
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              data-testid="close-notif-btn"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="notif-list" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px 0' }}>
              <Bell size={40} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
              <p>Chưa có thông báo</p>
            </div>
          ) : (
            notifications.map(n => {
              const NotifIcon = n.type === 'Payment' ? CreditCard : n.type === 'Order' ? Package : n.type === 'Promotion' ? Tag : Bell;
              return (
                <div
                  key={n.id}
                  className={`notification-item notif-compact ${!n.isRead ? 'unread' : ''}`}
                  onClick={() => onMarkAsRead(n.id)}
                  style={{ cursor: 'pointer' }}
                  data-testid={`notification-item-${n.id}`}
                >
                  <span className="notif-icon">
                    <NotifIcon size={16} />
                  </span>
                  <span className="notif-body">
                    <span className="notif-title-row">
                      <strong>{n.title}</strong>
                      <span className="notif-time">{timeAgoVi(n.createdAt)}</span>
                    </span>
                    <span className="notif-message">{n.message}</span>
                  </span>
                  {!n.isRead && <span className="unread-dot" />}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
