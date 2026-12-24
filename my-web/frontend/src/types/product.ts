/**
 * Product-related Types and Interfaces
 * Defines structures for smartphone products, variants, and specifications.
 *
 * Related: src/data/mock-products.ts, src/components/features/product/ProductCard.tsx
 * Pattern: Shared Domain Types
 */

export interface ProductVariant {
  id?: number;
  productId?: number;
  sku?: string;
  color?: string;
  storage: string;
  price: number;
  oldPrice?: number;
  imageUrl?: string | null;
  ram?: string | null;
  stock?: number;
  inventory?: {
    stock: number;
    reserved?: number;
    status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | string;
  };
}

export interface ProductSpecs {
  screen: string;
  chip: string;
  ram: string;
  camera?: string;
  battery?: string;
  operatingSystem?: string;
  specSource?: string;
  [key: string]: string | undefined;
}

export interface MockProduct {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  badge: string;
  badgeType: 'success' | 'warning' | 'danger' | 'info';
  image: string;
  images?: string[];
  brand: string;
  category: string;
  tags: string[];
  rating: number;
  reviewCount: number;
  soldCount: string;
  promotionText: string;
  installment: boolean;
  fastDelivery: boolean;
  stock?: number;
  inStock?: boolean;
  specs: ProductSpecs;
  variants: ProductVariant[];
}
