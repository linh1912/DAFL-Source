import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { formatPrice } from '../../../utils/formatters';

export const PaymentSuccessPage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const orderCode = params.get('orderCode');
  const [totalAmount, setTotalAmount] = useState<number | null>(null);

  useEffect(() => {
    if (orderCode) {
      fetch(`/api/payments/status/${orderCode}`)
        .then(r => r.json())
        .then((res: { data?: { totalAmount?: number; TotalAmount?: number } }) => {
          const amount = res?.data?.totalAmount ?? res?.data?.TotalAmount;
          if (typeof amount === 'number') setTotalAmount(amount);
        })
        .catch(console.warn);
    }
  }, [orderCode]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(155deg, #FFF7F9 0%, #FFFFFF 55%, #FFF1F4 100%)',
        padding: 24,
        fontFamily: "'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        className="order-success-celebration"
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF7F9 100%)',
          maxWidth: 680,
          width: '100%',
          borderRadius: 28,
          padding: '54px 36px',
          textAlign: 'center',
          boxShadow: '0 20px 50px -14px rgba(200, 70, 100, 0.14)',
          border: '1px solid #F3DCE3',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 12% 88%, rgba(244, 178, 196, 0.28) 0%, transparent 32%), radial-gradient(circle at 88% 86%, rgba(244, 178, 196, 0.28) 0%, transparent 34%), radial-gradient(circle at 22% 24%, rgba(247, 198, 212, 0.22) 0%, transparent 18%)',
          }}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div
            className="success-tick-wrap scale-in"
            style={{
              width: 96,
              height: 96,
              borderRadius: '50%',
              background: '#6ED4AF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
              boxShadow: '0 12px 26px rgba(110, 212, 175, 0.28)',
            }}
          >
            <Check size={48} strokeWidth={3.2} color="#FFFFFF" />
          </div>
          <h2
            style={{
              fontSize: '1.9rem',
              fontWeight: 800,
              color: '#23181C',
              margin: '0 0 8px',
              lineHeight: 1.25,
            }}
          >
            Thanh toán thành công!
          </h2>
          <p
            style={{
              color: '#5C4B51',
              fontSize: '1rem',
              margin: '0 auto 20px',
              maxWidth: 440,
            }}
          >
            Cảm ơn bạn đã mua sắm tại DAFL
          </p>
          {orderCode && (
            <div
              style={{
                display: 'inline-block',
                background: '#FBE6EC',
                color: '#A8334F',
                border: '1px solid #F4CED9',
                borderRadius: 999,
                padding: '9px 22px',
                fontSize: '0.94rem',
                fontWeight: 700,
                marginBottom: 14,
              }}
            >
              Mã đơn hàng: #{orderCode}
            </div>
          )}
          {totalAmount !== null && (
            <div style={{ fontSize: '0.98rem', color: '#4A3B40', marginBottom: 26 }}>
              Tổng thanh toán:{' '}
              <strong style={{ color: '#A8334F', fontWeight: 800, fontSize: '1.08rem' }}>
                {formatPrice(totalAmount)}
              </strong>
            </div>
          )}
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
            <a
              href="/orders"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 168,
                background: '#FFFFFF',
                color: '#A8334F',
                border: '1.5px solid #EBC4D0',
                textDecoration: 'none',
                padding: '12px 24px',
                borderRadius: 999,
                fontWeight: 700,
                fontSize: '0.92rem',
              }}
            >
              Xem đơn hàng
            </a>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 184,
                background: '#FBE6EC',
                color: '#23181C',
                border: '1.5px solid #F3CBD7',
                textDecoration: 'none',
                padding: '12px 24px',
                borderRadius: 999,
                fontWeight: 700,
                fontSize: '0.92rem',
              }}
            >
              Tiếp tục mua sắm
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
