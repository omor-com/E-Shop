import { useState } from 'react';
import { X, Trash2, CheckCircle2 } from 'lucide-react';
import type { CartItem, Order, PaymentMethod, PublicConfig } from '../types';
import { formatMoney } from '../types';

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
  const [shippingAddress, setShippingAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0,
  );
  const qualifiesFreeShipping = subtotalCents >= config.freeShippingThresholdCents;
  const shippingCents = items.length === 0 || qualifiesFreeShipping ? 0 : config.shippingFeeCents;
  const totalCents = subtotalCents + shippingCents;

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
          shippingAddress,
          postalCode,
          paymentMethod,
          items: items.map((i) => ({
            productId: i.product.id,
            variant: i.variant,
            quantity: i.quantity,
          })),
        }),
      });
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

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#111315]">
            {confirmedOrder ? 'Order Confirmation' : 'Your Bag'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="rounded-lg p-2 text-slate-500 cursor-pointer hover:bg-slate-100 hover:text-[#111315]"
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
                      Confirmation recorded for {confirmedOrder.customerEmail}. Use your order number and email in Track Order to check fulfillment progress.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Payment Method</span>
                  <span className="font-medium text-[#111315]">
                    {confirmedOrder.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Card'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping Address</span>
                  <span className="max-w-xs text-right text-[#111315]">
                    {confirmedOrder.shippingAddress}, {confirmedOrder.postalCode}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {confirmedOrder.items.map((item) => (
                  <li key={`${item.productId}-${item.variant}`} className="flex justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#111315]">{item.productName}</p>
                      <p className="text-xs text-slate-500">
                        {item.variant} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-[#111315] tabular-nums">
                      {formatMoney(item.unitPriceCents * item.quantity, config.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between text-base font-semibold text-[#111315]">
                <span>Total Paid / Due</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(confirmedOrder.totalCents, config.currency)}
                </span>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-medium text-[#111315]">Your bag is empty</p>
              <p className="mt-1 text-sm text-slate-500">
                Select studio objects from the catalog to begin an order.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600">
                {qualifiesFreeShipping ? (
                  <span>Complimentary express shipping unlocked on this order.</span>
                ) : (
                  <span>
                    Add{' '}
                    <span className="font-mono font-medium text-[#111315] tabular-nums">
                      {formatMoney(config.freeShippingThresholdCents - subtotalCents, config.currency)}
                    </span>{' '}
                    more for complimentary shipping.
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
                          <p className="font-display text-sm font-semibold text-[#111315]">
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
                            className="px-2 py-0.5 text-xs text-slate-600 cursor-pointer hover:text-[#111315]"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-mono text-xs tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.variant, 1)}
                            className="px-2 py-0.5 text-xs text-slate-600 cursor-pointer hover:text-[#111315]"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium text-[#111315] tabular-nums">
                          {formatMoney(item.product.priceCents * item.quantity, config.currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCheckout} className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-display text-sm font-semibold text-[#111315]">
                  Shipping &amp; Payment Verification
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email address"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone number"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal code"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <input
                  required
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Street address, city, state"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#111315] bg-[#111315] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Card Checkout
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#111315] bg-[#111315] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Cash on Delivery
                  </button>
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
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span className="font-mono tabular-nums">
                      {shippingCents === 0 ? 'Complimentary' : formatMoney(shippingCents, config.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 font-semibold text-[#111315]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(totalCents, config.currency)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#111315] py-3 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Place Order · ${formatMoney(totalCents, config.currency)}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
