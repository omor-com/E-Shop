import { useState } from 'react';
import { Search, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatMoney } from '../types';

interface ProductGridProps {
  products: Product[];
  currency: string;
  loading: boolean;
  error: string | null;
  selectedCategory: string;
  searchQuery: string;
  onCategoryChange: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORIES = ['All', 'Books', 'Electronics', 'Fashion', 'Home & Living'];

function ProductCardImage({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col justify-between bg-slate-100 p-5">
        <span className="font-mono text-xs text-slate-500">{product.category}</span>
        <span className="font-display text-base font-semibold text-slate-800">{product.name}</span>
      </div>
    );
  }

  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
    />
  );
}

export function ProductGrid({
  products,
  currency,
  loading,
  error,
  selectedCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onSelectProduct,
  onQuickAdd,
}: ProductGridProps) {
  return (
    <section id="catalog" className="mx-auto max-w-6xl px-6 py-14">
      <div className="flex flex-col gap-6 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
            Verified Marketplace
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
            Featured Departments
          </h2>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Filter products by department"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                    active
                      ? 'bg-white text-[#18181B] shadow-xs'
                      : 'text-slate-600 hover:text-[#18181B]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search books, gadgets, Jamdani..."
              aria-label="Search catalog"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-slate-400 focus:border-[#EA580C] focus:outline-none sm:w-64"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse rounded-xl border border-slate-200 bg-white p-4">
              <div className="aspect-[4/3] w-full rounded-lg bg-slate-200" />
              <div className="mt-4 h-4 w-1/3 rounded bg-slate-200" />
              <div className="mt-2 h-5 w-2/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-lg font-medium text-[#18181B]">No matching products found</p>
          <p className="mt-1 text-sm text-slate-500">
            Clear your search query or explore another department.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('All');
              onSearchChange('');
            }}
            className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer hover:border-[#18181B]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
                >
                  <ProductCardImage product={product} />
                </button>

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="uppercase tracking-wider">{product.category}</span>
                    <span className="font-medium text-emerald-700 tabular-nums">
                      {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-1.5 block text-left font-display text-base font-semibold text-[#18181B] cursor-pointer hover:text-[#EA580C]"
                  >
                    {product.name}
                  </button>

                  <p className="mt-1 text-xs text-slate-500">{product.brandOrAuthor}</p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5">
                <span className="font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                  {formatMoney(product.priceCents, currency)}
                </span>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => onQuickAdd(product)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:border-[#EA580C] hover:bg-[#EA580C] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add to Bag</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
