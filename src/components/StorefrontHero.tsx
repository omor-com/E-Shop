import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product } from '../types';
import { formatMoney } from '../types';

interface StorefrontHeroProps {
  featuredProduct?: Product;
  currency: string;
  onExploreCatalog: () => void;
  onSelectProduct: (product: Product) => void;
}

export function StorefrontHero({
  featuredProduct,
  currency,
  onExploreCatalog,
  onSelectProduct,
}: StorefrontHeroProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-8 px-6 py-12 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:py-4">
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
              Architectural Objects · Studio Hardware
            </p>
            <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#111315] sm:text-5xl [text-wrap:balance]">
              Precision tools built for quiet work.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              Milled aluminum audio monitors, brass-pivoted studio lighting, and tactile everyday instruments crafted in limited batches with traceable materials.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111315] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {featuredProduct && (
              <button
                type="button"
                onClick={() => onSelectProduct(featuredProduct)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-[#111315] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:border-[#111315]"
              >
                <span>View {featuredProduct.name}</span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {formatMoney(featuredProduct.priceCents, currency)}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <button
            type="button"
            onClick={() => featuredProduct && onSelectProduct(featuredProduct)}
            className="group relative block h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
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
                <span className="font-mono text-xs text-slate-500">E-SHOP STUDIO EDITION</span>
                <span className="font-display text-2xl font-semibold text-slate-800">
                  {featuredProduct?.name || 'Monolith Nearfield Monitor'}
                </span>
              </div>
            )}
            {featuredProduct && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6 text-white">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      {featuredProduct.category} · {featuredProduct.shortSpec}
                    </p>
                    <p className="font-display text-lg font-semibold">{featuredProduct.name}</p>
                  </div>
                  <span className="font-mono text-sm font-medium tabular-nums">
                    {formatMoney(featuredProduct.priceCents, currency)}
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
