import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

describe('AdminStaff RBAC dynamic permissions', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    localStorage.setItem('token', 'staff-jwt');

    globalThis.fetch = vi.fn((url: unknown) => {
      const urlStr = typeof url === 'string' ? url : (url as { url: string }).url;
      if (urlStr.includes('/api/admin/profile')) {
        return Promise.resolve({
          status: 200,
          json: () => Promise.resolve({
            success: true,
            data: {
              id: 'staff-1',
              email: 'staff@dafl.vn',
              fullName: 'Nhân viên Vận hành',
              role: 'AdminStaff',
              adminRoleId: 'role-ops',
              adminRoleCode: 'ROLE_OPS',
              adminRoleName: 'Vận hành đơn & xem SP',
              permissions: {
                orders: ['view', 'detail'],
                returns: ['view'],
                products: ['view'],
              },
            },
          }),
        } as unknown as Response);
      }
      if (urlStr.includes('/api/admin/products')) {
        return Promise.resolve({
          status: 200,
          json: () => Promise.resolve({
            success: true,
            data: [
              {
                id: 'p1',
                code: 'SP-001',
                categoryId: 'c1',
                categoryName: 'Son môi',
                name: 'Son Kem Lì Test',
                price: 250000,
                originalPrice: 300000,
                stock: 15,
                availableStock: 15,
                isActive: true,
              },
            ],
          }),
        } as unknown as Response);
      }
      if (urlStr.includes('/api/admin/orders') || urlStr.includes('/api/admin/returns')) {
        return Promise.resolve({
          status: 200,
          json: () => Promise.resolve({ success: true, data: [] }),
        } as unknown as Response);
      }
      return Promise.resolve({
        status: 403,
        json: () => Promise.resolve({ success: false, message: 'Forbidden' }),
      } as unknown as Response);
    });
  });

  it('AdminStaff vào được /admin, tự mở tab được cấp đầu tiên, ẩn menu ngoài quyền và khóa nút không được phép', async () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-nav-orders')).toBeInTheDocument();
    });

    expect(screen.queryByText('Chưa có tài khoản Super Admin')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-nav-returns')).toBeInTheDocument();
    expect(screen.getByTestId('admin-nav-products')).toBeInTheDocument();

    // Các module không có trong permissions của vai trò phải bị ẩn khỏi sidebar
    expect(screen.queryByTestId('admin-nav-dashboard')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-promotions')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-categories')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-reviews')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-customers')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-membership')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-admins')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-roles')).not.toBeInTheDocument();
    expect(screen.queryByTestId('admin-nav-logs')).not.toBeInTheDocument();

    // Tự động chọn tab Đơn hàng (tab đầu tiên được cấp)
    expect(screen.getByRole('heading', { level: 1, name: 'Đơn hàng' })).toBeInTheDocument();

    // Chuyển sang Sản phẩm (chỉ có quyền 'view'): ẩn Thêm mới / Sửa / Xóa, switch disabled
    fireEvent.click(screen.getByTestId('admin-nav-products'));
    await waitFor(() => {
      expect(screen.getByText('Son Kem Lì Test')).toBeInTheDocument();
    });

    expect(screen.queryByText('Thêm mới')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Sửa sản phẩm')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Xóa sản phẩm')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Xem chi tiết sản phẩm')).not.toBeInTheDocument();
    expect(screen.getByTestId('admin-product-status-switch-p1')).toBeDisabled();
  });

  it('AdminStaff vào thẳng URL /roles ngoài quyền bị chặn hiển thị trang phân quyền', async () => {
    render(
      <MemoryRouter initialEntries={['/roles']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-no-permission')).toBeInTheDocument();
    });
    expect(screen.getByText('Bạn không có quyền truy cập chức năng này')).toBeInTheDocument();
  });
});
