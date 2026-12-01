import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product, PublicConfig } from '../types';
import { formatMoney } from '../types';

interface StorefrontHeroProps {
  featuredProduct?: Product;
  config: PublicConfig;
  onExploreCatalog: () => void;
  onBrowseBooks: () => void;
  onSelectProduct: (product: Product) => void;
}

export function StorefrontHero({
  featuredProduct,
  config,
  onExploreCatalog,
  onBrowseBooks,
  onSelectProduct,
}: StorefrontHeroProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-6 py-12 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:py-2">
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
              Books · Electronics · Handloom &amp; Home
            </p>
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#18181B] sm:text-5xl [text-wrap:balance]">
              Curated essentials delivered across Bangladesh.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              From collector Bengali hardcover editions and authentic Sonargaon Jamdani weaves to warranty-backed electronics—ordered in seconds with nationwide Cash on Delivery and bKash.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                <span>Shop All Products</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onBrowseBooks}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:border-[#18181B]"
              >
                <span>Browse Book Fair Editions</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span>Cash on Delivery</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Dhaka Delivery {formatMoney(config.insideDhakaFeeCents, config.currency)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Free Delivery Over {formatMoney(config.freeShippingThresholdCents, config.currency)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <button
            type="button"
            onClick={() => featuredProduct && onSelectProduct(featuredProduct)}
            className="group relative block h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
          >
            {featuredProduct && !imgError ? (
              <img
                src={featuredProduct.imageUrl}
                alt={featuredProduct.name}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="aspect-[4/3] h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex aspect-[4/3] h-full w-full flex-col justify-between bg-gradient-to-br from-slate-100 to-slate-200 p-8">
                <span className="font-mono text-xs text-slate-500">E-SHOP BANGLADESH</span>
                <span className="font-display text-2xl font-semibold text-slate-800">
                  {featuredProduct?.name || 'Bangla Sahitya Heritage Box Set'}
                </span>
              </div>
            )}
            {featuredProduct && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 text-white">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      {featuredProduct.category} · {featuredProduct.brandOrAuthor}
                    </p>
                    <p className="font-display text-lg font-semibold">{featuredProduct.name}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatMoney(featuredProduct.priceCents, config.currency)}
                  </span>
                </div>
              </div>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
