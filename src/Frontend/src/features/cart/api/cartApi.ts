import { ApiResponse, Product } from '../../../../../Shared/types';
import { apiJson, GUEST_CART_STORAGE_KEY } from '../../../../../Shared/utils/api';
import { CartItem, ServerCartDto, Voucher } from '../types/cart.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/** Đọc giỏ khách (localStorage) — giỏ của khách chưa đăng nhập (CN-06.1). */
export const readGuestCart = (): CartItem[] => {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i: any) => i && i.product && typeof i.product.id === 'string')
      .map((i: any) => ({
        product: i.product as Product,
        quantity: Math.max(1, Number(i.quantity) || 1),
      }));
  } catch {
    return [];
  }
};

export const clearGuestCartStorage = () => {
  try {
    window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    /* bỏ qua */
  }
};

/** Map giỏ server (CartDto của BE) sang CartItem của FE, giữ cờ giá thay đổi từ lần đồng bộ trước. */
export const mapServerCart = (dto: ServerCartDto, prev: CartItem[]): CartItem[] =>
  (dto.items || []).map(si => {
    const prevItem = prev.find(p => p.product.id === si.productId);
    let priceChanged = false;
    let previousPrice: number | undefined;
    if (prevItem) {
      if (prevItem.priceChanged) {
        priceChanged = true;
        previousPrice = prevItem.previousPrice;
      } else if (prevItem.product.price !== si.unitPrice) {
        priceChanged = true;
        previousPrice = prevItem.product.price;
      }
    }
    return {
      product: {
        id: si.productId,
        categoryId: prevItem?.product.categoryId || '',
        categoryName: prevItem?.product.categoryName || '',
        name: si.productName,
        slug: prevItem?.product.slug || '',
        description: prevItem?.product.description || '',
        price: si.unitPrice,
        originalPrice: prevItem?.product.originalPrice,
        availableStock: si.availableStock,
        imageUrl: si.productImageUrl || prevItem?.product.imageUrl || '',
        rating: prevItem?.product.rating,
        reviewCount: prevItem?.product.reviewCount,
      },
      quantity: si.quantity,
      serverItemId: si.id,
      isAvailable: si.isAvailable,
      priceChanged,
      previousPrice,
    };
  });

export function fetchServerCartApi() {
  return apiJson<ServerCartDto>('/api/cart');
}

export function addServerCartItemApi(productId: string, quantity: number) {
  return apiJson<ServerCartDto>('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });
}

export function updateServerCartItemApi(serverItemId: string, quantity: number) {
  return apiJson<ServerCartDto>(`/api/cart/items/${serverItemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity }),
  });
}

export function removeServerCartItemApi(serverItemId: string) {
  return apiJson<ServerCartDto>(`/api/cart/items/${serverItemId}`, {
    method: 'DELETE',
  });
}

export function mergeGuestCartApi(items: Array<{ productId: string; quantity: number }>) {
  return apiJson<ServerCartDto>('/api/cart/merge', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function fetchVouchersApi(): Promise<ApiResponse<Voucher[]>> {
  const res = await fetch(`${API_BASE}/api/vouchers`);
  return res.json();
}

export async function applyVoucherApi(code: string, cartAmount: number) {
  const res = await fetch(`${API_BASE}/api/vouchers/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, cartAmount }),
  });
  return res.json();
}
