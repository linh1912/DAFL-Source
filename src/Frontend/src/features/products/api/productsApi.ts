import { ApiResponse } from '../../../../../Shared/types';
import { Category, Product, ProductDetail } from '../types/products.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function fetchCategoriesApi(): Promise<ApiResponse<Category[]>> {
  const res = await fetch(`${API_BASE}/api/categories`);
  return res.json();
}

export async function fetchProductsPageApi(params: URLSearchParams): Promise<ApiResponse<Product[]>> {
  const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
  return res.json();
}

export async function fetchProductDetailApi(productId: string): Promise<ApiResponse<ProductDetail>> {
  const res = await fetch(`${API_BASE}/api/products/${productId}`);
  return res.json();
}
