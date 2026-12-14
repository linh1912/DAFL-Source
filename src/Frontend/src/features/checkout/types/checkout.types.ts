export type { CheckoutResult, ShippingInfo } from '../../../../../Shared/types';
export type { CheckoutFormValues, PaymentMethodChoice } from '../components/CheckoutForm';

export interface EmbeddedPaymentModalState {
  orderCode: number;
  checkoutUrl: string;
  totalAmount: number;
}
