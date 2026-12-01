export interface Product {
  id: string;
  slug: string;
  name: string;
  brandOrAuthor: string;
  category: string;
  priceCents: number;
  compareAtCents?: number;
  rating: number;
  reviewCount: number;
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
export type PaymentMethod = 'cod' | 'bkash' | 'card';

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
  district: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  discountCents?: number;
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
  insideDhakaFeeCents: number;
  outsideDhakaFeeCents: number;
  supportEmail: string;
  initialized: boolean;
  envAdminConfigured: boolean;
}

export const BD_DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
] as const;

export function formatMoney(cents: number, currency = 'BDT'): string {
  const amount = Math.round(cents / 100);
  if (currency.toUpperCase() === 'BDT') {
    return `৳ ${new Intl.NumberFormat('en-IN').format(amount)}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}
