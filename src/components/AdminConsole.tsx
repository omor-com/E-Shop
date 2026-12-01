import { useEffect, useState } from 'react';
import { Lock, LogOut, Plus, Trash2, Check, ArrowLeft } from 'lucide-react';
import type { Order, OrderStatus, Product, PublicConfig } from '../types';
import { formatMoney } from '../types';

interface AdminConsoleProps {
  onReturnToStore: () => void;
  onConfigUpdated: (config: PublicConfig) => void;
  onCatalogUpdated: () => void;
}

interface SetupStatus {
  initialized: boolean;
  envAdminConfigured: boolean;
}

const IMAGE_PRESETS = [
  { label: 'Bangla Books Box Set', url: '/src/assets/images/bd_books_boxset_1796092546258.jpg' },
  { label: 'Mystery Trilogy Books', url: '/src/assets/images/bd_misir_ali_books_1796093437645.jpg' },
  { label: 'Startup Playbook Book', url: '/src/assets/images/bd_tech_playbook_1796092547736.jpg' },
  { label: 'ANC Wireless Earbuds', url: '/src/assets/images/bd_anc_earbuds_1796092546217.jpg' },
  { label: 'AMOLED Smartwatch Pro', url: '/src/assets/images/bd_smartwatch_pro_1796093437659.jpg' },
  { label: 'K75 Wireless Keyboard', url: '/src/assets/images/bd_compact_keyboard_1796093439307.jpg' },
  { label: '65W GaN Fast Charger', url: '/src/assets/images/bd_gan_charger_1796092547160.jpg' },
  { label: 'Jamdani Panjabi', url: '/src/assets/images/bd_jamdani_panjabi_1796092547494.jpg' },
  { label: 'Emerald Muslin Jamdani Saree', url: '/src/assets/images/bd_muslin_saree_1796093438172.jpg' },
  { label: 'Sylhet Cane Brass Lamp', url: '/src/assets/images/bd_cane_lamp_1796093439107.jpg' },
  { label: 'Nakshi Kantha Throw', url: '/src/assets/images/bd_nakshi_throw_1796092547585.jpg' },
  { label: 'Bogura Terracotta Tea Set', url: '/src/assets/images/bd_terracotta_tea_1796093439728.jpg' },
];

export function AdminConsole({
  onReturnToStore,
  onConfigUpdated,
  onCatalogUpdated,
}: AdminConsoleProps) {
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // First-run buyer setup state
  const [setupStoreName, setSetupStoreName] = useState('E-Shop');
  const [setupCanonicalUrl, setSetupCanonicalUrl] = useState('https://e-commerce.asf.run');
  const [setupCurrency, setSetupCurrency] = useState('BDT');
  const [setupSupportEmail, setSetupSupportEmail] = useState('');
  const [setupAdminEmail, setSetupAdminEmail] = useState('');
  const [setupAdminPassword, setSetupAdminPassword] = useState('');

  // Authenticated admin data
  const [activeTab, setActiveTab] = useState<'orders' | 'catalog' | 'settings'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<PublicConfig | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // New product form
  const [newName, setNewName] = useState('');
  const [newBrandOrAuthor, setNewBrandOrAuthor] = useState('');
  const [newCategory, setNewCategory] = useState('Books');
  const [newPriceMajor, setNewPriceMajor] = useState('1250');
  const [newStock, setNewStock] = useState('25');
  const [newSpec, setNewSpec] = useState('Authentic Edition · Nationwide COD');
  const [newImageUrl, setNewImageUrl] = useState(IMAGE_PRESETS[0].url);

  const fetchSetupStatus = async () => {
    const res = await fetch('/api/setup/status');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      setBackendUnavailable(true);
      setSetupStatus({ initialized: true, envAdminConfigured: false });
      return;
    }
    const data = (await res.json()) as SetupStatus;
    setSetupStatus(data);
  };

  useEffect(() => {
    fetchSetupStatus().catch(() => {
      setBackendUnavailable(true);
      setSetupStatus({ initialized: true, envAdminConfigured: false });
    });
  }, []);

  const loadOverview = async (bearerToken: string) => {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${bearerToken}` },
    });
    if (!res.ok) {
      setToken(null);
      return;
    }
    const data = (await res.json()) as {
      settings: PublicConfig;
      products: Product[];
      orders: Order[];
    };
    setSettings(data.settings);
    setProducts(data.products);
    setOrders(data.orders);
  };

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/setup/initialize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: setupStoreName,
        canonicalUrl: setupCanonicalUrl,
        currency: setupCurrency,
        supportEmail: setupSupportEmail || setupAdminEmail,
        adminEmail: setupAdminEmail,
        adminPassword: setupAdminPassword,
      }),
    });
    const data = (await res.json()) as {
      token?: string;
      settings?: PublicConfig;
      error?: string;
    };
    if (!res.ok || !data.token) {
      setAuthError(data.error || 'Unable to complete initial setup.');
      return;
    }
    setToken(data.token);
    setSetupStatus({ initialized: true, envAdminConfigured: false });
    if (data.settings) onConfigUpdated(data.settings);
    await loadOverview(data.token);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password }),
    });
    const data = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      setAuthError(data.error || 'Invalid credentials.');
      return;
    }
    setToken(data.token);
    setPassword('');
    await loadOverview(data.token);
  };

  const handleOrderStatusChange = async (orderNumber: string, status: OrderStatus) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview(token);
      setSaveMessage(`Updated ${orderNumber} to ${status}.`);
      setTimeout(() => setSaveMessage(null), 2500);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const priceCents = Math.round(Number(newPriceMajor) * 100);
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newName,
        brandOrAuthor: newBrandOrAuthor || 'E-Shop Curated',
        category: newCategory,
        priceCents,
        stock: Number(newStock),
        shortSpec: newSpec,
        imageUrl: newImageUrl,
      }),
    });
    if (res.ok) {
      setNewName('');
      setNewBrandOrAuthor('');
      await loadOverview(token);
      onCatalogUpdated();
      setSaveMessage('Product published to storefront.');
      setTimeout(() => setSaveMessage(null), 2500);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadOverview(token);
      onCatalogUpdated();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        storeName: settings.storeName,
        canonicalUrl: settings.canonicalUrl,
        supportEmail: settings.supportEmail,
        currency: settings.currency,
        insideDhakaFeeCents: settings.insideDhakaFeeCents,
        outsideDhakaFeeCents: settings.outsideDhakaFeeCents,
        freeShippingThresholdCents: settings.freeShippingThresholdCents,
      }),
    });
    const data = (await res.json()) as { settings?: PublicConfig };
    if (res.ok && data.settings) {
      setSettings(data.settings);
      onConfigUpdated(data.settings);
      setSaveMessage('Store and delivery settings saved.');
      setTimeout(() => setSaveMessage(null), 2500);
    }
  };

  const totalRevenueCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
  const lowStockCount = products.filter((p) => p.stock <= 20).length;

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-lg font-bold text-[#18181B] whitespace-nowrap shrink-0">
            E-Shop Admin Portal
          </span>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={onReturnToStore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap cursor-pointer hover:text-[#18181B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Storefront</span>
            </button>
            {token && (
              <button
                type="button"
                onClick={() => setToken(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer hover:border-[#18181B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {!setupStatus ? (
        <section className="mx-auto max-w-4xl px-6 py-16">
          <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </section>
      ) : backendUnavailable ? (
        <section className="mx-auto max-w-xl px-6 py-16">
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-2 text-[#EA580C]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-medium uppercase tracking-wider">Server Backend Required</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold text-[#18181B]">
              Admin Authentication Requires Node.js Runtime
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              This site is currently serving static files without an Express API backend (such as GitHub Pages). To enable server-side <span className="font-mono text-xs">scrypt</span> authentication, order management, and database persistence at <span className="font-mono text-xs">/admin</span>, deploy with <span className="font-mono text-xs">npm start</span> on a Node.js host, VPS, or Vercel with API routes.
            </p>
          </div>
        </section>
      ) : !token && !setupStatus.initialized && !setupStatus.envAdminConfigured ? (
        <section className="mx-auto max-w-2xl px-6 py-14">
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#EA580C]">
              First-Run Configuration
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#18181B]">
              Claim Store Administrator Account
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              This private portal at <span className="font-mono text-xs">/admin</span> is hidden from storefront navigation. Set your store domain, currency, and admin credentials below.
            </p>

            <form onSubmit={handleFirstRunSetup} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Store Name
                  <input
                    required
                    type="text"
                    value={setupStoreName}
                    onChange={(e) => setSetupStoreName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Currency
                  <select
                    value={setupCurrency}
                    onChange={(e) => setSetupCurrency(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-[#EA580C] focus:outline-none"
                  >
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Canonical Storefront Domain
                <input
                  required
                  type="url"
                  value={setupCanonicalUrl}
                  onChange={(e) => setSetupCanonicalUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Administrator Email
                  <input
                    required
                    type="email"
                    value={setupAdminEmail}
                    onChange={(e) => setSetupAdminEmail(e.target.value)}
                    placeholder="owner@yourdomain.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Support Email
                  <input
                    type="email"
                    value={setupSupportEmail}
                    onChange={(e) => setSetupSupportEmail(e.target.value)}
                    placeholder="orders@yourdomain.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Administrator Password (min 8 characters)
                <input
                  required
                  minLength={8}
                  type="password"
                  value={setupAdminPassword}
                  onChange={(e) => setSetupAdminPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>

              {authError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-[#EA580C] py-3 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#C2410C]"
              >
                Initialize Store &amp; Open Admin
              </button>
            </form>
          </div>
        </section>
      ) : !token ? (
        <section className="mx-auto max-w-md px-6 py-16">
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-2 text-slate-500">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-medium uppercase tracking-wider">Restricted Access</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold text-[#18181B]">
              Administrator Sign In
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter your store administrator credentials to manage orders, inventory, and delivery rates.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block text-xs font-medium text-slate-700">
                Administrator Email
                <input
                  required
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Password
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>

              {authError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-[#18181B] py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#EA580C]"
              >
                Sign In to Admin
              </button>
            </form>
          </div>
        </section>
      ) : (
        <main className="mx-auto max-w-6xl px-6 py-10">
          {/* KPI Strip */}
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="text-xs text-slate-500">Gross Order Volume</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-[#18181B] tabular-nums">
                {formatMoney(totalRevenueCents, settings?.currency)}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="text-xs text-slate-500">Total Orders</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-[#18181B] tabular-nums">
                {orders.length}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="text-xs text-slate-500">Active Products</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-[#18181B] tabular-nums">
                {products.length}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="text-xs text-slate-500">Low Stock SKUs</dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-[#EA580C] tabular-nums">
                {lowStockCount}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
              {(['orders', 'catalog', 'settings'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-md px-4 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                    activeTab === tab ? 'bg-white text-[#18181B] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {saveMessage && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Check className="h-4 w-4" />
                <span>{saveMessage}</span>
              </div>
            )}
          </div>

          {activeTab === 'orders' && (
            <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Fulfillment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3 font-mono font-medium text-[#18181B]">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#18181B]">{order.customerName}</p>
                        <p className="text-xs text-slate-500">{order.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{order.district}</td>
                      <td className="px-4 py-3 font-mono text-xs uppercase text-slate-600">
                        {order.paymentMethod}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {formatMoney(order.totalCents, settings?.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatusChange(order.orderNumber, e.target.value as OrderStatus)
                          }
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize focus:border-[#EA580C] focus:outline-none"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="preparing">Preparing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'catalog' && (
            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleAddProduct}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
              >
                <h2 className="font-display text-base font-semibold text-[#18181B]">Add Product</h2>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Product or book title"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newBrandOrAuthor}
                  onChange={(e) => setNewBrandOrAuthor(e.target.value)}
                  placeholder="Author or brand name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Books">Books</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Home & Living">Home &amp; Living</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newPriceMajor}
                    onChange={(e) => setNewPriceMajor(e.target.value)}
                    placeholder="Price"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="number"
                    min="0"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    placeholder="Stock"
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  <select
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={newSpec}
                  onChange={(e) => setNewSpec(e.target.value)}
                  placeholder="Short highlight"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#EA580C] py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#C2410C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Publish Product</span>
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-8">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#18181B]">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.brandOrAuthor}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{product.category}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {formatMoney(product.priceCents, settings?.currency)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">{product.stock}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            aria-label={`Delete ${product.name}`}
                            className="text-slate-400 cursor-pointer hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'settings' && settings && (
            <form
              onSubmit={handleSaveSettings}
              className="mt-6 max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6"
            >
              <h2 className="font-display text-base font-semibold text-[#18181B]">
                Storefront &amp; Delivery Zone Configuration
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Store Name
                  <input
                    type="text"
                    value={settings.storeName}
                    onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Currency
                  <select
                    value={settings.currency}
                    onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  >
                    <option value="BDT">BDT (৳)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Canonical Domain URL
                <input
                  type="url"
                  value={settings.canonicalUrl}
                  onChange={(e) => setSettings({ ...settings, canonicalUrl: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700">
                  Inside Dhaka Fee ({settings.currency})
                  <input
                    type="number"
                    min="0"
                    value={Math.round(settings.insideDhakaFeeCents / 100)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        insideDhakaFeeCents: Math.max(0, Number(e.target.value)) * 100,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Outside Dhaka Fee ({settings.currency})
                  <input
                    type="number"
                    min="0"
                    value={Math.round(settings.outsideDhakaFeeCents / 100)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        outsideDhakaFeeCents: Math.max(0, Number(e.target.value)) * 100,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Free Delivery Threshold
                  <input
                    type="number"
                    min="0"
                    value={Math.round(settings.freeShippingThresholdCents / 100)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        freeShippingThresholdCents: Math.max(0, Number(e.target.value)) * 100,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Support Email
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <button
                type="submit"
                className="rounded-lg bg-[#EA580C] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#C2410C]"
              >
                Save Settings
              </button>
            </form>
          )}
        </main>
      )}
    </div>
  );
}
