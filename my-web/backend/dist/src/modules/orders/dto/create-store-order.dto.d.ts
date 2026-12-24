import { PaymentMethod, PaymentStatus } from '@prisma/client';
declare class StoreOrderItemDto {
    variantId: number;
    quantity: number;
}
export declare class CreateStoreOrderDto {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    discount?: number;
    note?: string;
    items: StoreOrderItemDto[];
}
export {};
