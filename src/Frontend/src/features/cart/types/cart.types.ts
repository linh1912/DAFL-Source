export type { CartItem, ServerCartDto, Voucher } from '../../../../../Shared/types';

export interface AppliedVoucher {
  code: string;
  discountAmount: number;
}

/** Phí ship hiện hành của app (O1): 25.000đ, miễn phí khi tạm tính (trước giảm) ≥ 299.000đ. */
export const SHIPPING_FEE = 25000;
export const FREE_SHIPPING_THRESHOLD = 299000;
