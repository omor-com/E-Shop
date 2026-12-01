import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { StorefrontHero } from './components/StorefrontHero';
import { ProductGrid } from './components/ProductGrid';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { TrackOrderSection } from './components/TrackOrderSection';
import { AdminConsole } from './components/AdminConsole';
import { STATIC_CATALOG, STATIC_CONFIG } from './data/catalog';
import type { CartItem, Order, Product, PublicConfig } from './types';

function isAdminPath(): boolean {
  const normalized = window.location.pathname.replace(/\/+$/, '');
  return normalized === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminPath());
  const [config, setConfig] = useState<PublicConfig>(STATIC_CONFIG);
  const [products, setProducts] = useState<Product[]>(STATIC_CATALOG);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);
  const [demoOrders, setDemoOrders] = useState<Order[]>([]);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  useEffect(() => {
    const onPopState = () => setIsAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const filterStaticProducts = useCallback((category: string, query: string) => {
    let items = STATIC_CATALOG;
    if (category && category !== 'All') {
      items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brandOrAuthor.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.shortSpec.toLowerCase().includes(q),
      );
    }
    return items;
  }, []);

  const fetchProducts = useCallback(
    async (category: string, query: string) => {
      setError(null);
      try {
        const params = new URLSearchParams();
        if (category && category !== 'All') params.set('category', category);
        if (query.trim()) params.set('q', query.trim());
        const res = await fetch(`/api/products?${params.toString()}`);
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          setProducts(filterStaticProducts(category, query));
          return;
        }
        const data = (await res.json()) as { products: Product[] };
        setProducts(data.products);
      } catch {
        setProducts(filterStaticProducts(category, query));
      } finally {
        setLoading(false);
      }
    },
    [filterStaticProducts],
  );

  useEffect(() => {
    fetch('/api/config/public')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          return (await res.json()) as PublicConfig;
        }
        return STATIC_CONFIG;
      })
      .then((data: PublicConfig) => setConfig(data))
      .catch(() => setConfig(STATIC_CONFIG));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(selectedCategory, searchQuery);
    }, 120);
    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery, fetchProducts]);

  const scrollToSection = (sectionId: string) => {
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const returnToStorefront = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  const addToBag = (product: Product, variant?: string, quantity = 1) => {
    const chosenVariant = variant || product.variants[0] || 'Standard';
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.variant === chosenVariant,
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.variant === chosenVariant
            ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity) }
            : item,
        );
      }
      return [...prev, { product, variant: chosenVariant, quantity }];
    });
  };

  const updateCartQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeCartItem = (productId: string, variant: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.variant === variant)),
    );
  };

  const handleOrderConfirmed = (order: Order) => {
    setCart([]);
    setRecentOrder(order);
    setDemoOrders((prev) => [order, ...prev]);
    fetchProducts(selectedCategory, searchQuery);
  };

  // Hidden Admin Portal accessible only via /admin (e.g. example.com/admin)
  if (isAdminRoute) {
    return (
      <AdminConsole
        onReturnToStore={returnToStorefront}
        onConfigUpdated={(next) => setConfig(next)}
        onCatalogUpdated={() => fetchProducts(selectedCategory, searchQuery)}
      />
    );
  }

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const flagshipProduct = products.find((p) => p.featured) || products[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-[#18181B]">
      <Header
        storeName={config.storeName}
        bagCount={bagCount}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
        onScrollTo={scrollToSection}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        <StorefrontHero
          featuredProduct={flagshipProduct}
          config={config}
          onExploreCatalog={() => {
            setSelectedCategory('All');
            scrollToSection('catalog');
          }}
          onBrowseBooks={() => {
            setSelectedCategory('Books');
            scrollToSection('catalog');
          }}
          onSelectProduct={(product) => setActiveProduct(product)}
        />

        <ProductGrid
          products={products}
          currency={config.currency}
          loading={loading}
          error={error}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          wishlistIds={wishlistIds}
          onCategoryChange={setSelectedCategory}
          onSearchChange={setSearchQuery}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={(product) => setActiveProduct(product)}
          onQuickAdd={(product) => {
            addToBag(product, product.variants[0], 1);
            setBagOpen(true);
          }}
        />

        <TrackOrderSection
          config={config}
          initialOrder={recentOrder}
          sessionOrders={demoOrders}
        />
      </main>

      {/* Public storefront footer strictly omits /admin links */}
      <footer className="border-t border-slate-200 bg-[#F8F9FA]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {config.storeName} ·{' '}
            <a
              href={config.canonicalUrl}
              className="font-mono text-slate-700 hover:text-[#18181B] hover:underline"
            >
              {config.canonicalUrl.replace(/^https?:\/\//, '')}
            </a>
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                scrollToSection('catalog');
              }}
              className="cursor-pointer hover:text-[#18181B]"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Books');
                scrollToSection('catalog');
              }}
              className="cursor-pointer hover:text-[#18181B]"
            >
              Books
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('track-order')}
              className="cursor-pointer hover:text-[#18181B]"
            >
              Track Order
            </button>
          </div>
        </div>
      </footer>

      <ProductModal
        key={activeProduct?.id || 'closed'}
        product={activeProduct}
        currency={config.currency}
        isSaved={Boolean(activeProduct && wishlistIds.includes(activeProduct.id))}
        onToggleWishlist={toggleWishlist}
        onClose={() => setActiveProduct(null)}
        onAddToBag={addToBag}
      />

      <CartDrawer
        open={bagOpen}
        items={cart}
        config={config}
        onClose={() => setBagOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onOrderConfirmed={handleOrderConfirmed}
      />
    </div>
  );
}
