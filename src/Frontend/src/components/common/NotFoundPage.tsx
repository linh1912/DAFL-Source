import React from 'react';
import { useNavigate } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ padding: '3rem 1rem', maxWidth: 720, margin: '0 auto', textAlign: 'center' }} data-testid="not-found-page">
      <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }} aria-hidden="true">🔍</div>
      <h1 style={{ fontSize: '1.9rem', color: '#d81b60', margin: '0 0 0.5rem' }}>Không tìm thấy trang</h1>
      <p style={{ color: '#555', margin: '0 0 1.5rem' }}>Trang bạn vừa mở không tồn tại hoặc đã được chuyển đi nơi khác.</p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>Về trang chủ</button>
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Quay lại</button>
      </div>
    </div>
  );
};
