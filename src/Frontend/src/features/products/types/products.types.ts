export type { Category, Product, ProductDetail } from '../../../../../Shared/types';

export type SortOrder = 'newest' | 'price-asc' | 'price-desc';

export interface PricePreset {
  label: string;
  from: string;
  to: string;
}

/** Số sản phẩm mỗi trang danh mục (CN-04). */
export const CATALOG_PAGE_SIZE = 12;

export const PRICE_PRESETS: PricePreset[] = [
  { label: 'Dưới 100.000đ', from: '', to: '100000' },
  { label: '100.000đ – 300.000đ', from: '100000', to: '300000' },
  { label: '300.000đ – 500.000đ', from: '300000', to: '500000' },
  { label: '500.000đ – 1.000.000đ', from: '500000', to: '1000000' },
  { label: 'Trên 1.000.000đ', from: '1000000', to: '' },
];

export const HERO_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=2000&h=1000&q=80';

export const HERO_SLIDES = [
  {
    badge: 'FLASH SALE • GIẢM ĐẾN 50%',
    title: 'Mỹ phẩm chính hãng',
    sub: 'Son, serum, kem chống nắng chính hãng từ nhiều shop.',
    cta: 'Mua ngay',
    image: '/images/hero-dafl.jpg',
  },
  {
    badge: 'FREESHIP ĐƠN TỪ 299K',
    title: 'Freeship đơn từ 299K',
    sub: 'Giao nhanh 2–4 ngày, đổi trả trong 30 ngày.',
    cta: 'Xem deal freeship',
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=2000&q=80',
  },
  {
    badge: 'HỘI VIÊN DAFL',
    title: 'Tích điểm lên hạng',
    sub: 'Thường • Bạc • Vàng • Kim cương.',
    cta: 'Khám phá hội viên',
    image: 'https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?auto=format&fit=crop&w=2000&q=80',
  },
];

export const COSMETIC_ICON_CATEGORIES = [
  { slug: 'son-moi', label: 'Son môi', thumb: '/images/products/lipstick-velvet.jpg' },
  { slug: 'cham-soc-da', label: 'Chăm sóc da', thumb: '/images/products/serum-hyalu.jpg' },
  { slug: 'trang-diem', label: 'Trang điểm', thumb: '/images/products/cushion-compact.jpg' },
  { slug: 'nuoc-hoa', label: 'Nước hoa', thumb: '/images/products/perfume-crystal.jpg' },
  { slug: 'cham-soc-co-the', label: 'Chăm sóc cơ thể', thumb: '/images/products/cleanser-pump.jpg' },
  { slug: 'cham-soc-toc', label: 'Chăm sóc tóc', thumb: '/images/products/hair-oil.jpg' },
];
