export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  shortSpec: string;
  description: string;
  dimensions: string;
  materials: string;
  variants: string[];
  featured: boolean;
}

export interface CartItem {
  product: Product;
  variant: string;
  quantity: number;
}

export type OrderStatus = 'confirmed' | 'preparing' | 'shipped' | 'delivered';
export type PaymentMethod = 'card' | 'cod';

export interface OrderItem {
  productId: string;
  productName: string;
  variant: string;
  quantity: number;
  unitPriceCents: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  items: OrderItem[];
  createdAt: string;
}

export interface PublicConfig {
  storeName: string;
  canonicalUrl: string;
  currency: string;
  freeShippingThresholdCents: number;
  shippingFeeCents: number;
  supportEmail: string;
  initialized: boolean;
  envAdminConfigured: boolean;
}

export function formatMoney(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}
