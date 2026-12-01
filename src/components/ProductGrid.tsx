import { useMemo, useState } from 'react';
import { Search, Plus, Heart, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatMoney } from '../types';

interface ProductGridProps {
  products: Product[];
  currency: string;
  loading: boolean;
  error: string | null;
  selectedCategory: string;
  searchQuery: string;
  wishlistIds: string[];
  onCategoryChange: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORIES = ['All', 'Books', 'Electronics', 'Fashion', 'Home & Living', 'Saved'];
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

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
  wishlistIds,
  onCategoryChange,
  onSearchChange,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: ProductGridProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const visibleProducts = useMemo(() => {
    const base =
      selectedCategory === 'Saved'
        ? products.filter((p) => wishlistIds.includes(p.id))
        : products;

    const sorted = [...base];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.priceCents - b.priceCents);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.priceCents - a.priceCents);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [products, selectedCategory, wishlistIds, sortBy]);

  return (
    <section id="catalog" className="mx-auto max-w-6xl px-6 py-14">
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
              Verified Marketplace · {visibleProducts.length} Items
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
              Featured Departments
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#18181B] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter products by department"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            const label = cat === 'Saved' ? `Saved (${wishlistIds.length})` : cat;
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
                {label}
              </button>
            );
          })}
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
      ) : visibleProducts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-lg font-medium text-[#18181B]">
            {selectedCategory === 'Saved' ? 'No saved items yet' : 'No matching products found'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {selectedCategory === 'Saved'
              ? 'Save products with the bookmark icon to compare them later.'
              : 'Clear your search query or explore another department.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('All');
              onSearchChange('');
            }}
            className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer hover:border-[#18181B]"
          >
            Browse All Products
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product) => {
            const isSaved = wishlistIds.includes(product.id);
            return (
              <article
                key={product.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5"
              >
                <div>
                  <div className="relative bg-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="block w-full overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
                    >
                      <ProductCardImage product={product} />
                    </button>
                    <button
                      type="button"
                      aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                      onClick={() => onToggleWishlist(product.id)}
                      className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border bg-white/95 cursor-pointer transition-colors ${
                        isSaved
                          ? 'border-[#EA580C] text-[#EA580C]'
                          : 'border-slate-200 text-slate-500 hover:text-[#18181B]'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#EA580C]' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="uppercase tracking-wider">{product.category}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-slate-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span>{product.rating.toFixed(1)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.reviewCount}</span>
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
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                      {formatMoney(product.priceCents, currency)}
                    </span>
                    {product.compareAtCents && product.compareAtCents > product.priceCents && (
                      <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                        {formatMoney(product.compareAtCents, currency)}
                      </span>
                    )}
                  </div>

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
            );
          })}
        </div>
      )}
    </section>
  );
}
