import { api } from '@/lib/api-client';
import type { PaymentMethodType } from '@/types/order';

export interface CreateOrderRequest {
  variantIds?: number[];
  shippingFee: number;
  discount: number;
  paymentAmount?: number;
  voucherCode?: string | null;
  note?: string;
  simulateQrPayment?: boolean;
  paymentMethod: 'COD' | 'BANK_TRANSFER' | 'STRIPE';
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    fulfillmentMode: 'HOME_DELIVERY' | 'STORE_PICKUP';
    storeAddress?: string;
    appointmentTime?: string;
  };
}

export interface CustomerOrderPayload {
  id: number;
  createdAt: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';
  shippingAddress: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    fulfillmentMode?: 'HOME_DELIVERY' | 'STORE_PICKUP';
    storeAddress?: string;
    appointmentTime?: string;
  } | null;
  paymentMethod: 'COD' | 'BANK_TRANSFER' | 'STRIPE';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  shippingFee: number | string;
  discount: number | string;
  voucherCode?: string | null;
  note?: string | null;
  items: Array<{
    id: number;
    productId: number;
    productName: string;
    color?: string | null;
    storage?: string | null;
    imageUrl?: string | null;
    quantity: number;
    unitPrice: number | string;
  }>;
}

export const ordersService = {
  create: (
    request: CreateOrderRequest,
    accessToken: string,
    idempotencyKey: string,
  ) =>
    api.post<{ id: number; paymentStatus: 'PENDING' | 'PAID' }>('/orders', request, {
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Idempotency-Key': idempotencyKey,
      },
    }),

  findMyOrders: () =>
    api.get<CustomerOrderPayload[]>('/orders'),

  findById: (orderId: number) =>
    api.get<CustomerOrderPayload>(`/orders/${orderId}`),

  createStripeCheckout: (orderId: number, accessToken: string) =>
    api.post<{ checkoutUrl: string | null }>(
      `/orders/${orderId}/stripe-checkout`,
      undefined,
      { headers: { Authorization: 'Bearer ' + accessToken } },
    ),
};

export function toOrderPaymentMethod(
  method: PaymentMethodType,
): CreateOrderRequest['paymentMethod'] {
  if (method === 'STRIPE') return 'STRIPE';
  return method === 'COD' || method === 'PAY_AT_STORE' ? 'COD' : 'BANK_TRANSFER';
}
