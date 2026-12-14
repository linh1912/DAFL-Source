import React from 'react';
import { CartDrawer } from '../components/CartDrawer';
import { AppliedVoucher, CartItem, Voucher } from '../types/cart.types';
import { CheckoutFormValues } from '../../checkout/types/checkout.types';
import { CheckoutResult, User } from '../../../../../Shared/types';

interface CartPageProps {
  onClose: () => void;
  cart: CartItem[];
  vouchers: Voucher[];
  voucherCodeInput: string;
  setVoucherCodeInput: (code: string) => void;
  appliedVoucher: AppliedVoucher | null;
  voucherMessage: string | null;
  rawSubTotal: number;
  shippingFee: number;
  finalTotal: number;
  pointsAvailable?: number;
  pointsMaxPointsPercent?: number;
  pointsTierLabel?: string;
  pointsMaxAllowed: number;
  pointsToUse: number;
  onPointsToUseChange: (value: number) => void;
  pointsDisabledReason: string | null;
  totalItemCount: number;
  customerName: string;
  setCustomerName: (value: string) => void;
  customerEmail: string;
  setCustomerEmail: (value: string) => void;
  customerPhone: string;
  setCustomerPhone: (value: string) => void;
  shippingAddress: string;
  setShippingAddress: (value: string) => void;
  checkoutResult: CheckoutResult | null;
  isCheckingOut: boolean;
  orderStatus: string;
  timeLeft: number;
  checkoutError: string | null;
  priceChangedPending: boolean;
  lastOrderAddress: string;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onSetQuantity: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onApplyVoucher: (codeToApply?: string) => void;
  onRemoveVoucher: () => void;
  onCheckout: (e: React.FormEvent, values?: CheckoutFormValues) => void;
  onSimulateSuccess: () => void;
  onResetCheckout: () => void;
  onNavigateToOrders: () => void;
  onNavigateToHome: () => void;
  onCopyOrderCode: (code: number) => void;
  user: User | null;
  onRequireAuth: () => void;
}

export const CartPage: React.FC<CartPageProps> = (props) => {
  return <CartDrawer isOpen={true} isModal={false} {...props} />;
};
