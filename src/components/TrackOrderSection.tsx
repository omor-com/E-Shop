import { useState } from 'react';
import { STATIC_SAMPLE_ORDER } from '../data/catalog';
import type { Order, PublicConfig } from '../types';
import { formatMoney } from '../types';

interface TrackOrderSectionProps {
  config: PublicConfig;
  initialOrder?: Order | null;
  sessionOrders?: Order[];
}

const STEPS = ['confirmed', 'preparing', 'shipped', 'delivered'] as const;

export function TrackOrderSection({ config, initialOrder, sessionOrders = [] }: TrackOrderSectionProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrder?.orderNumber || 'ES-1042');
  const [email, setEmail] = useState(initialOrder?.customerEmail || 'demo@e-commerce.asf.run');
  const [order, setOrder] = useState<Order | null>(initialOrder || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber.trim())}?email=${encodeURIComponent(email.trim())}`,
      );
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const pool = [...sessionOrders, STATIC_SAMPLE_ORDER];
        const match = pool.find(
          (o) =>
            o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase() &&
            o.customerEmail.toLowerCase() === email.trim().toLowerCase(),
        );
        if (!match) {
          setOrder(null);
          setError('No matching order found for that order number and email.');
          return;
        }
        setOrder(match);
        return;
      }
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setOrder(null);
        setError(data.error || 'Order not found.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Unable to reach order verification service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="craftsmanship" className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 py-16 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
            Nationwide Fulfillment
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl [text-wrap:balance]">
            Authentic products, verified before dispatch.
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Every book edition, handloom weave, and electronics unit is inspected at our Dhaka hub before courier dispatch. Pay conveniently at your doorstep via Cash on Delivery or settle instantly with bKash, Nagad, or Card.
          </p>

          <dl className="grid grid-cols-3 gap-6 border-t border-slate-200 pt-6">
            <div>
              <dt className="text-xs text-slate-500">Inside Dhaka</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#18181B] tabular-nums">
                {formatMoney(config.insideDhakaFeeCents, config.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Outside Dhaka</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#18181B] tabular-nums">
                {formatMoney(config.outsideDhakaFeeCents, config.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Free Delivery</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#18181B] tabular-nums">
                {formatMoney(config.freeShippingThresholdCents, config.currency)}+
              </dd>
            </div>
          </dl>
        </div>

        <div id="track-order" className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-6 lg:col-span-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
            Courier Verification
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-[#18181B]">
            Track Your Order
          </h3>

          <form onSubmit={handleLookup} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              required
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Order # (e.g. ES-1042)"
              aria-label="Order number"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm sm:col-span-4 focus:border-[#EA580C] focus:outline-none"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Order email"
              aria-label="Order email"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-5 focus:border-[#EA580C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors hover:bg-[#EA580C] sm:col-span-3"
            >
              {loading ? 'Checking...' : 'Track Order'}
            </button>
          </form>

          {error && <p className="mt-3 text-xs text-red-700">{error}</p>}

          {order && (
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-mono font-semibold text-[#18181B]">
                  {order.orderNumber} · {order.district}
                </span>
                <span className="font-mono text-xs uppercase text-[#EA580C]">
                  {order.status}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((step, idx) => {
                  const activeIdx = STEPS.indexOf(order.status);
                  const reached = idx <= activeIdx;
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full ${
                          reached ? 'bg-[#EA580C]' : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`block text-[11px] capitalize ${
                          reached ? 'font-medium text-[#18181B]' : 'text-slate-400'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  {order.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                </span>
                <span className="font-mono font-medium text-[#18181B] tabular-nums">
                  {formatMoney(order.totalCents, config.currency)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
