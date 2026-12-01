import { useState } from 'react';
import { X, Check, Star, Heart } from 'lucide-react';
import type { Product } from '../types';
import { formatMoney } from '../types';

interface ProductModalProps {
  product: Product | null;
  currency: string;
  isSaved: boolean;
  onToggleWishlist: (productId: string) => void;
  onClose: () => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
}

export function ProductModal({
  product,
  currency,
  isSaved,
  onToggleWishlist,
  onClose,
  onAddToBag,
}: ProductModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  if (!product) return null;

  const activeVariant =
    selectedVariant && product.variants.includes(selectedVariant)
      ? selectedVariant
      : product.variants[0] || 'Standard';

  const handleAdd = () => {
    onAddToBag(product, activeVariant, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-xl border border-slate-200 bg-white md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 cursor-pointer hover:text-[#18181B]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="bg-slate-100 md:col-span-6">
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="aspect-[4/3] h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between gap-6 p-6 md:col-span-6 md:p-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="uppercase tracking-wider">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brandOrAuthor}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#18181B]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.reviewCount} reviews)
              </span>
            </div>

            <div>
              <h2 id="pdp-title" className="font-display text-2xl font-semibold text-[#18181B]">
                {product.name}
              </h2>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  {formatMoney(product.priceCents, currency)}
                </span>
                {product.compareAtCents && product.compareAtCents > product.priceCents && (
                  <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                    {formatMoney(product.compareAtCents, currency)}
                  </span>
                )}
                <span className="text-xs font-medium text-emerald-700 tabular-nums">
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>

            <dl className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 text-xs">
              <div>
                <dt className="text-slate-500">Dimensions / Sizing</dt>
                <dd className="mt-0.5 font-mono text-[#18181B]">{product.dimensions}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Materials / Binding</dt>
                <dd className="mt-0.5 text-[#18181B]">{product.materials}</dd>
              </div>
            </dl>

            <div>
              <span className="block text-xs font-medium text-slate-700">Edition / Option</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant === activeVariant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#18181B] bg-[#18181B] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-medium text-[#18181B]">Verified Customer Highlight</p>
              <p className="mt-1">
                &ldquo;Delivered in Dhaka within 24 hours in protective packaging. Authentic quality exactly as described.&rdquo; —{' '}
                <span className="text-slate-500">Mahmudul Hasan, Dhanmondi</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2.5 text-sm text-slate-600 cursor-pointer hover:text-[#18181B]"
              >
                -
              </button>
              <span className="w-8 text-center font-mono text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="px-3 py-2.5 text-sm text-slate-600 cursor-pointer hover:text-[#18181B]"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isSaved ? 'Remove from saved' : 'Save item'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                isSaved
                  ? 'border-[#EA580C] text-[#EA580C]'
                  : 'border-slate-300 text-slate-600 hover:border-[#18181B]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#EA580C]' : ''}`} />
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleAdd}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-colors duration-150 hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <span>{product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
