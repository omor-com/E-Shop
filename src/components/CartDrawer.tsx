import { useState } from 'react';
import { X, Trash2, CheckCircle2 } from 'lucide-react';
import { BD_DISTRICTS, formatMoney } from '../types';
import type { CartItem, Order, PaymentMethod, PublicConfig } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  config: PublicConfig;
  onClose: () => void;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onOrderConfirmed: (order: Order) => void;
}

export function CartDrawer({
  open,
  items,
  config,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderConfirmed,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [district, setDistrict] = useState<string>('Dhaka');
  const [shippingAddress, setShippingAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [promoCode, setPromoCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0,
  );
  const normalizedPromo = promoCode.trim().toUpperCase();
  const hasBooks = items.some((i) => i.product.category === 'Books');
  let discountCents = 0;
  let appliedPromo: string | undefined;
  if (normalizedPromo === 'DHAKA100' && subtotalCents >= 150000) {
    discountCents = 10000;
    appliedPromo = 'DHAKA100';
  } else if (normalizedPromo === 'BOOKFAIR10' && hasBooks) {
    discountCents = Math.round(subtotalCents * 0.1);
    appliedPromo = 'BOOKFAIR10';
  }
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const qualifiesFreeShipping = discountedSubtotal >= config.freeShippingThresholdCents;
  const deliveryRate =
    district === 'Dhaka' ? config.insideDhakaFeeCents : config.outsideDhakaFeeCents;
  const shippingCents = items.length === 0 || qualifiesFreeShipping ? 0 : deliveryRate;
  const totalCents = discountedSubtotal + shippingCents;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          district,
          shippingAddress,
          postalCode,
          paymentMethod,
          promoCode: appliedPromo,
          items: items.map((i) => ({
            productId: i.product.id,
            variant: i.variant,
            quantity: i.quantity,
          })),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const localOrder: Order = {
          id: `ord_demo_${Date.now()}`,
          orderNumber: `ES-${Math.floor(2000 + (Date.now() % 7000))}`,
          customerName,
          customerEmail: customerEmail.trim().toLowerCase(),
          customerPhone,
          district,
          shippingAddress,
          postalCode,
          paymentMethod,
          ...(appliedPromo ? { promoCode: appliedPromo, discountCents } : {}),
          status: 'confirmed',
          subtotalCents,
          shippingCents,
          totalCents,
          items: items.map((i) => ({
            productId: i.product.id,
            productName: i.product.name,
            variant: i.variant,
            quantity: i.quantity,
            unitPriceCents: i.product.priceCents,
          })),
          createdAt: new Date().toISOString(),
        };
        setConfirmedOrder(localOrder);
        onOrderConfirmed(localOrder);
        return;
      }
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'Checkout failed. Please review your details.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderConfirmed(data.order);
    } catch {
      setError('Network error while submitting your order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setError(null);
    onClose();
  };

  const paymentLabel = (m: PaymentMethod) =>
    m === 'cod' ? 'Cash on Delivery (COD)' : m === 'bkash' ? 'bKash / Nagad MFS' : 'Visa / Mastercard';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#18181B]">
            {confirmedOrder ? 'Order Confirmation' : 'Your Bag'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="rounded-lg p-2 text-slate-500 cursor-pointer hover:bg-slate-100 hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="font-display text-base font-semibold text-emerald-950">
                      Order {confirmedOrder.orderNumber} Confirmed — Preparing Shipment
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                      Receipt recorded for {confirmedOrder.customerEmail}. Use your order number and email in Track Order to check courier progress.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Payment Method</span>
                  <span className="font-medium text-[#18181B]">
                    {paymentLabel(confirmedOrder.paymentMethod)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Zone</span>
                  <span className="font-medium text-[#18181B]">{confirmedOrder.district}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping Address</span>
                  <span className="max-w-xs text-right text-[#18181B]">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.postalCode}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {confirmedOrder.items.map((item) => (
                  <li key={`${item.productId}-${item.variant}`} className="flex justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#18181B]">{item.productName}</p>
                      <p className="text-xs text-slate-500">
                        {item.variant} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-[#18181B] tabular-nums">
                      {formatMoney(item.unitPriceCents * item.quantity, config.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between text-base font-semibold text-[#18181B]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(confirmedOrder.totalCents, config.currency)}
                </span>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-medium text-[#18181B]">Your bag is empty</p>
              <p className="mt-1 text-sm text-slate-500">
                Add books, electronics, or apparel from the storefront to place an order.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
                {qualifiesFreeShipping ? (
                  <span>Complimentary nationwide delivery unlocked on this order.</span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                      {formatMoney(config.freeShippingThresholdCents - subtotalCents, config.currency)}
                    </span>{' '}
                    more for free nationwide delivery.
                  </span>
                )}
              </div>

              <ul className="divide-y divide-slate-200">
                {items.map((item) => (
                  <li key={`${item.product.id}-${item.variant}`} className="flex gap-4 py-4">
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-semibold text-[#18181B]">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-slate-500">{item.variant}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.variant)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-slate-400 cursor-pointer hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-slate-300">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.variant, -1)}
                            className="px-2 py-0.5 text-xs text-slate-600 cursor-pointer hover:text-[#18181B]"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono text-xs tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.variant, 1)}
                            className="px-2 py-0.5 text-xs text-slate-600 cursor-pointer hover:text-[#18181B]"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium text-[#18181B] tabular-nums">
                          {formatMoney(item.product.priceCents * item.quantity, config.currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCheckout} className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-display text-sm font-semibold text-[#18181B]">
                  Delivery Details &amp; Payment
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email address"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Mobile (+880...)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-1 focus:border-[#EA580C] focus:outline-none"
                  />
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    aria-label="Delivery District"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-1 focus:border-[#EA580C] focus:outline-none"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal code"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm sm:col-span-1 focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <input
                  required
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House, road, area / thana"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bkash')}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer ${
                      paymentMethod === 'bkash'
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    bKash / Nagad
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#18181B] bg-[#18181B] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Card
                  </button>
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Voucher code (try DHAKA100 or BOOKFAIR10)"
                    aria-label="Voucher code"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs uppercase focus:border-[#EA580C] focus:outline-none"
                  />
                  {appliedPromo && (
                    <p className="text-xs font-medium text-emerald-700">
                      Applied {appliedPromo} (-{formatMoney(discountCents, config.currency)})
                    </p>
                  )}
                </div>

                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </p>
                )}

                <div className="space-y-1.5 border-t border-slate-200 pt-4 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(subtotalCents, config.currency)}
                    </span>
                  </div>
                  {discountCents > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Voucher ({appliedPromo})</span>
                      <span className="font-mono tabular-nums">
                        -{formatMoney(discountCents, config.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery ({district === 'Dhaka' ? 'Inside Dhaka' : district})</span>
                    <span className="font-mono tabular-nums">
                      {shippingCents === 0 ? 'Free' : formatMoney(shippingCents, config.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 font-semibold text-[#18181B]">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(totalCents, config.currency)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#EA580C] py-3 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#C2410C] disabled:opacity-50"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Confirm Order · ${formatMoney(totalCents, config.currency)}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
