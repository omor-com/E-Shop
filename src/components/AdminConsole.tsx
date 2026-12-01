import { useEffect, useState } from 'react';
import { Lock, LogOut, Plus, Trash2, Check } from 'lucide-react';
import type { Order, OrderStatus, Product, PublicConfig } from '../types';
import { formatMoney } from '../types';

interface AdminConsoleProps {
  onConfigUpdated: (config: PublicConfig) => void;
  onCatalogUpdated: () => void;
}

interface SetupStatus {
  initialized: boolean;
  envAdminConfigured: boolean;
}

export function AdminConsole({ onConfigUpdated, onCatalogUpdated }: AdminConsoleProps) {
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // First-run buyer setup state
  const [setupStoreName, setSetupStoreName] = useState('E-Shop');
  const [setupCanonicalUrl, setSetupCanonicalUrl] = useState('https://e-commerce.asf.run');
  const [setupCurrency, setSetupCurrency] = useState('USD');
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
  const [newCategory, setNewCategory] = useState('Objects');
  const [newPriceDollars, setNewPriceDollars] = useState('120');
  const [newStock, setNewStock] = useState('15');
  const [newSpec, setNewSpec] = useState('CNC Aluminum · Limited Batch');

  const fetchSetupStatus = async () => {
    const res = await fetch('/api/setup/status');
    const data = (await res.json()) as SetupStatus;
    setSetupStatus(data);
  };

  useEffect(() => {
    fetchSetupStatus().catch(() => setSetupStatus({ initialized: true, envAdminConfigured: false }));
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
    const priceCents = Math.round(Number(newPriceDollars) * 100);
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newName,
        category: newCategory,
        priceCents,
        stock: Number(newStock),
        shortSpec: newSpec,
      }),
    });
    if (res.ok) {
      setNewName('');
      await loadOverview(token);
      onCatalogUpdated();
      setSaveMessage('Product added to catalog.');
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
      }),
    });
    const data = (await res.json()) as { settings?: PublicConfig };
    if (res.ok && data.settings) {
      setSettings(data.settings);
      onConfigUpdated(data.settings);
      setSaveMessage('Store settings saved.');
      setTimeout(() => setSaveMessage(null), 2500);
    }
  };

  if (!setupStatus) {
    return (
      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </section>
    );
  }

  // First-Run Buyer Setup Wizard (only shown when no env ADMIN_PASSWORD and no claimed admin exists)
  if (!token && !setupStatus.initialized && !setupStatus.envAdminConfigured) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-14">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#1D4ED8]">
            First-Run Configuration
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#111315]">
            Configure Your Store &amp; Administrator
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Claim the administrator account for this installation. Once saved, this setup wizard locks automatically.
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Currency
                <input
                  required
                  type="text"
                  maxLength={3}
                  value={setupCurrency}
                  onChange={(e) => setSetupCurrency(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-700">
              Canonical Storefront Domain
              <input
                required
                type="url"
                value={setupCanonicalUrl}
                onChange={(e) => setSetupCanonicalUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#1D4ED8] focus:outline-none"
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
                  placeholder="admin@yourdomain.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Support Email
                <input
                  type="email"
                  value={setupSupportEmail}
                  onChange={(e) => setSetupSupportEmail(e.target.value)}
                  placeholder="orders@yourdomain.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-[#111315] py-3 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#1D4ED8]"
            >
              Save Configuration &amp; Claim Store
            </button>
          </form>
        </div>
      </section>
    );
  }

  // Standard Admin Sign-In
  if (!token) {
    return (
      <section className="mx-auto max-w-md px-6 py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2 text-slate-500">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium uppercase tracking-wider">Store Administration</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-semibold text-[#111315]">
            Administrator Sign In
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your administrator credentials to manage products, inventory, and orders.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <label className="block text-xs font-medium text-slate-700">
              Administrator Email
              <input
                required
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Password
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </label>

            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-[#111315] py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#1D4ED8]"
            >
              Sign In
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Store Management
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#111315]">
            {settings?.storeName || 'E-Shop'} Operations
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
            {(['orders', 'catalog', 'settings'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  activeTab === tab ? 'bg-white text-[#111315] shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer hover:border-[#111315]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <Check className="h-4 w-4" />
          <span>{saveMessage}</span>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Fulfillment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-mono font-medium text-[#111315]">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#111315]">{order.customerName}</p>
                    <p className="text-xs text-slate-500">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase text-slate-600">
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
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs capitalize focus:border-[#1D4ED8] focus:outline-none"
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
            <h2 className="font-display text-base font-semibold text-[#111315]">Add Product</h2>
            <input
              required
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Product name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Audio">Audio</option>
                <option value="Lighting">Lighting</option>
                <option value="Objects">Objects</option>
              </select>
              <input
                required
                type="number"
                min="1"
                value={newPriceDollars}
                onChange={(e) => setNewPriceDollars(e.target.value)}
                placeholder="Price ($)"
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
              <input
                type="text"
                value={newSpec}
                onChange={(e) => setNewSpec(e.target.value)}
                placeholder="Short spec"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#111315] py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Product</span>
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-4 py-3 font-medium text-[#111315]">{product.name}</td>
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
          className="mt-6 max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="font-display text-base font-semibold text-[#111315]">
            Domain &amp; Store Configuration
          </h2>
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
            Canonical URL
            <input
              type="url"
              value={settings.canonicalUrl}
              onChange={(e) => setSettings({ ...settings, canonicalUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-700">
              Support Email
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Currency
              <input
                type="text"
                maxLength={3}
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#111315] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#1D4ED8]"
          >
            Save Store Settings
          </button>
        </form>
      )}
    </section>
  );
}
