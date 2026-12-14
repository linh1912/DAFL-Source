import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import AdminShell from './layouts/AdminShell';
import { AdminLoginPage } from './features/auth/pages/AdminLoginPage';
import { setSessionExpiredHandler } from '../../Shared/utils/api';

export default function App() {
  const navigate = useNavigate();
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    document.title = 'DAFL Admin — Quản trị';
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setSessionExpired(true);
      navigate('/login');
    });
    return () => setSessionExpiredHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="admin-app" data-testid="admin-app">
      <Routes>
        <Route path="/admin" element={<AdminShell />} />
        <Route path="/orders/:code" element={<AdminShell />} />
        <Route path="/promotions/new" element={<AdminShell />} />
        <Route path="/promotions/:code/usages" element={<AdminShell />} />
        <Route path="/promotions/:code/edit" element={<AdminShell />} />
        <Route path="/promotions/:code" element={<AdminShell />} />
        <Route path="/products/new" element={<AdminShell />} />
        <Route path="/products/:code/edit" element={<AdminShell />} />
        <Route path="/products/:code" element={<AdminShell />} />
        <Route path="/categories/new" element={<AdminShell />} />
        <Route path="/categories/:code/edit" element={<AdminShell />} />
        <Route path="/categories/:code" element={<AdminShell />} />
        <Route path="/customers/:code/edit" element={<AdminShell />} />
        <Route path="/customers/:code" element={<AdminShell />} />
        <Route path="/roles/new" element={<AdminShell />} />
        <Route path="/roles/:id/edit" element={<AdminShell />} />
        <Route path="/roles" element={<AdminShell />} />
        <Route path="/admins" element={<AdminShell />} />
        <Route path="/permissions" element={<Navigate to="/roles" replace />} />
        <Route path="/returns/:code" element={<AdminShell />} />
        <Route path="/reviews/:id" element={<AdminShell />} />
        <Route
          path="/login"
          element={
            <AdminLoginPage
              sessionExpired={sessionExpired}
              onClearSessionExpired={() => setSessionExpired(false)}
            />
          }
        />
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </div>
  );
}
