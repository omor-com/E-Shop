import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  shortSpec: string;
  description: string;
  dimensions: string;
  materials: string;
  variants: string[];
  featured: boolean;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variant: string;
  quantity: number;
  unitPriceCents: number;
}

export type OrderStatus = 'confirmed' | 'preparing' | 'shipped' | 'delivered';
export type PaymentMethod = 'card' | 'cod';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  items: OrderItem[];
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  canonicalUrl: string;
  currency: string;
  freeShippingThresholdCents: number;
  shippingFeeCents: number;
  supportEmail: string;
  initialized: boolean;
}

interface AdminRecord {
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoreState {
  settings: StoreSettings;
  admin: AdminRecord | null;
  products: Product[];
  orders: Order[];
}

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod_studio_speaker',
    slug: 'monolith-nearfield-monitor',
    name: 'Monolith Nearfield Monitor',
    category: 'Audio',
    priceCents: 42000,
    stock: 18,
    imageUrl: '/src/assets/images/product_studio_speaker_1796091595839.jpg',
    shortSpec: '45W Class-D · CNC Aluminum',
    description:
      'Precision desktop reference monitor milled from bead-blasted 6061 aluminum with a tactile solid-steel rotary attenuator and low-resonance acoustic chamber.',
    dimensions: '142 x 210 x 165 mm',
    materials: 'Anodized 6061 Aluminum, Brushed Steel',
    variants: ['Obsidian Black', 'Raw Silver'],
    featured: true,
  },
  {
    id: 'prod_architect_lamp',
    slug: 'cantilever-brass-task-lamp',
    name: 'Cantilever Task Lamp',
    category: 'Lighting',
    priceCents: 28500,
    stock: 24,
    imageUrl: '/src/assets/images/product_architect_lamp_1796091597735.jpg',
    shortSpec: '2700K High-CRI · Brass Pivot',
    description:
      'Dual-arm cantilevered studio luminaire featuring friction-calibrated solid brass knuckles, weighted steel base, and glare-free 97 CRI warm LED optics.',
    dimensions: '540 x 480 x 180 mm',
    materials: 'Powder-Coated Steel, Unlacquered Brass',
    variants: ['Matte Black / Brass', 'Chalk / Brass'],
    featured: true,
  },
  {
    id: 'prod_mechanical_keyboard',
    slug: 'tactile-65-chassis',
    name: 'Tactile 65 CNC Chassis',
    category: 'Audio',
    priceCents: 31000,
    stock: 14,
    imageUrl: '/src/assets/images/product_mechanical_keyboard_1796091596994.jpg',
    shortSpec: 'Gasket Mount · USB-C QMK',
    description:
      '65% mechanical input instrument machined from a solid aluminum billet with brass dampening weight, hot-swap PCB, and double-shot PBT keycaps.',
    dimensions: '318 x 114 x 28 mm',
    materials: 'CNC Aluminum, PBT Keycaps, Brass Weight',
    variants: ['Silver / Cobalt', 'Graphite / Slate'],
    featured: true,
  },
  {
    id: 'prod_ceramic_carafe',
    slug: 'stoneware-pour-over-set',
    name: 'Stoneware Pour-Over Set',
    category: 'Objects',
    priceCents: 9800,
    stock: 36,
    imageUrl: '/src/assets/images/product_ceramic_carafe_1796091598362.jpg',
    shortSpec: '600ml · Kiln-Fired Slate',
    description:
      'Two-piece ribbed ceramic dripper and thermal server paired with a turned American walnut heat collar for clean daily extraction.',
    dimensions: '125 x 205 mm (600ml)',
    materials: 'Matte Stoneware, Oiled Walnut',
    variants: ['Slate Gray', 'Bone White'],
    featured: false,
  },
  {
    id: 'prod_analog_clock',
    slug: 'bauhaus-steel-chronometer',
    name: 'Steel Desk Chronometer',
    category: 'Objects',
    priceCents: 16500,
    stock: 22,
    imageUrl: '/src/assets/images/product_analog_clock_1796091598104.jpg',
    shortSpec: 'Sweep Quartz · Mineral Glass',
    description:
      'Silent-sweep desk timepiece housed in a brushed stainless steel bezel with crisp typographic indices and a cobalt sweep second hand.',
    dimensions: '110 x 110 x 48 mm',
    materials: 'Brushed 316L Steel, Mineral Crystal',
    variants: ['Brushed Steel', 'Matte Black'],
    featured: false,
  },
  {
    id: 'prod_leather_folio',
    slug: 'architect-leather-folio',
    name: 'Architect Leather Folio',
    category: 'Objects',
    priceCents: 14500,
    stock: 29,
    imageUrl: '/src/assets/images/product_leather_folio_1796091597760.jpg',
    shortSpec: 'A5 Grid · Machined Pen Loop',
    description:
      'Structured vegetable-tanned full-grain folio stitched with waxed linen thread, complete with an anodized aluminum clasp and replaceable A5 dot-grid insert.',
    dimensions: '175 x 232 x 22 mm',
    materials: 'Vegetable-Tanned Leather, Anodized Alloy',
    variants: ['Charcoal', 'Espresso'],
    featured: false,
  },
];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export class EShopStore {
  private readonly storeFile: string;
  private readonly signingKey: Buffer;
  private state: StoreState;

  constructor(dataDir?: string) {
    const resolvedDir = path.resolve(dataDir || process.env.DATA_DIR || path.join(process.cwd(), 'data'));
    this.storeFile = path.join(resolvedDir, 'eshop-store.json');
    const envSecret = process.env.SESSION_SECRET?.trim();
    this.signingKey = envSecret ? Buffer.from(envSecret, 'utf8') : crypto.randomBytes(32);
    this.state = this.loadOrSeed(resolvedDir);
  }

  private loadOrSeed(dataDir: string): StoreState {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(this.storeFile)) {
      try {
        const raw = fs.readFileSync(this.storeFile, 'utf8');
        const parsed = JSON.parse(raw) as StoreState;
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          return parsed;
        }
      } catch {
        // Fall through to default state if store file is malformed
      }
    }

    const initial: StoreState = {
      settings: {
        storeName: process.env.STORE_NAME?.trim() || 'E-Shop',
        canonicalUrl: process.env.CANONICAL_URL?.trim() || process.env.APP_URL?.trim() || 'https://e-commerce.asf.run',
        currency: process.env.STORE_CURRENCY?.trim() || 'USD',
        freeShippingThresholdCents: 15000,
        shippingFeeCents: 1200,
        supportEmail: process.env.SUPPORT_EMAIL?.trim() || 'orders@e-commerce.asf.run',
        initialized: Boolean(process.env.ADMIN_PASSWORD?.trim()),
      },
      admin: null,
      products: structuredClone(DEFAULT_PRODUCTS),
      orders: [
        {
          id: 'ord_sample_1042',
          orderNumber: 'ES-1042',
          customerName: 'Clara Lindqvist',
          customerEmail: 'demo@e-commerce.asf.run',
          customerPhone: '+1 (415) 555-0194',
          shippingAddress: '440 Terry Ave N, Suite 310, Seattle, WA',
          postalCode: '98109',
          paymentMethod: 'card',
          status: 'preparing',
          subtotalCents: 42000,
          shippingCents: 0,
          totalCents: 42000,
          items: [
            {
              productId: 'prod_studio_speaker',
              productName: 'Monolith Nearfield Monitor',
              variant: 'Obsidian Black',
              quantity: 1,
              unitPriceCents: 42000,
            },
          ],
          createdAt: new Date(Date.now() - 86400 * 1000).toISOString(),
        },
      ],
    };

    this.persist(initial);
    return initial;
  }

  private persist(nextState: StoreState = this.state): void {
    const tmpFile = `${this.storeFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.storeFile);
  }

  getPublicConfig(): StoreSettings & { envAdminConfigured: boolean } {
    return {
      ...this.state.settings,
      envAdminConfigured: Boolean(process.env.ADMIN_PASSWORD?.trim()),
    };
  }

  getSetupStatus(): { initialized: boolean; envAdminConfigured: boolean } {
    const envAdminConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const initialized = envAdminConfigured || Boolean(this.state.admin);
    return { initialized, envAdminConfigured };
  }

  initializeStore(input: {
    storeName: string;
    canonicalUrl: string;
    currency: string;
    supportEmail: string;
    adminEmail: string;
    adminPassword: string;
  }): { token: string; settings: StoreSettings; adminEmail: string } {
    const status = this.getSetupStatus();
    if (status.initialized) {
      throw new Error('SETUP_ALREADY_INITIALIZED');
    }

    const adminEmail = input.adminEmail.trim().toLowerCase();
    if (!adminEmail.includes('@') || input.adminPassword.length < 8) {
      throw new Error('INVALID_ADMIN_CREDENTIALS');
    }

    this.state.settings = {
      ...this.state.settings,
      storeName: input.storeName.trim() || 'E-Shop',
      canonicalUrl: input.canonicalUrl.trim() || 'https://e-commerce.asf.run',
      currency: (input.currency.trim() || 'USD').toUpperCase().slice(0, 3),
      supportEmail: input.supportEmail.trim() || adminEmail,
      initialized: true,
    };

    this.state.admin = {
      email: adminEmail,
      passwordHash: hashPassword(input.adminPassword),
      createdAt: new Date().toISOString(),
    };

    this.persist();
    return {
      token: this.issueSessionToken(adminEmail),
      settings: this.state.settings,
      adminEmail,
    };
  }

  verifyAdminLogin(email: string, password: string): { token: string; adminEmail: string } | null {
    const normalizedEmail = email.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (envPassword) {
      const emailOk = !envEmail || normalizedEmail === envEmail;
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPassword, 'utf8');
      const passOk = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (emailOk && passOk) {
        return {
          token: this.issueSessionToken(normalizedEmail || envEmail || 'admin@e-commerce.asf.run'),
          adminEmail: normalizedEmail || envEmail || 'admin@e-commerce.asf.run',
        };
      }
      return null;
    }

    if (!this.state.admin) {
      return null;
    }
    if (normalizedEmail !== this.state.admin.email) {
      return null;
    }
    if (!verifyPasswordHash(password, this.state.admin.passwordHash)) {
      return null;
    }
    return {
      token: this.issueSessionToken(this.state.admin.email),
      adminEmail: this.state.admin.email,
    };
  }

  issueSessionToken(email: string): string {
    const payload = {
      sub: email,
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', this.signingKey).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifySessionToken(token: string | undefined): { email: string; role: string } | null {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', this.signingKey).update(encoded).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
        sub: string;
        role: string;
        exp: number;
      };
      if (!parsed.exp || parsed.exp < Date.now() || parsed.role !== 'admin') {
        return null;
      }
      return { email: parsed.sub, role: parsed.role };
    } catch {
      return null;
    }
  }

  listProducts(category?: string, query?: string): Product[] {
    let items = this.state.products;
    if (category && category.toLowerCase() !== 'all') {
      const cat = category.toLowerCase();
      items = items.filter((p) => p.category.toLowerCase() === cat);
    }
    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.shortSpec.toLowerCase().includes(q) ||
          p.materials.toLowerCase().includes(q),
      );
    }
    return items;
  }

  getProduct(idOrSlug: string): Product | undefined {
    return this.state.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  }

  createProduct(input: Omit<Product, 'id' | 'slug'> & { slug?: string }): Product {
    const id = `prod_${crypto.randomBytes(4).toString('hex')}`;
    const slug =
      input.slug?.trim() ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const product: Product = {
      ...input,
      id,
      slug: slug || id,
    };
    this.state.products.unshift(product);
    this.persist();
    return product;
  }

  updateProduct(id: string, patch: Partial<Omit<Product, 'id'>>): Product | null {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updated: Product = {
      ...this.state.products[idx],
      ...patch,
      id,
    };
    this.state.products[idx] = updated;
    this.persist();
    return updated;
  }

  deleteProduct(id: string): boolean {
    const prevLen = this.state.products.length;
    this.state.products = this.state.products.filter((p) => p.id !== id);
    if (this.state.products.length !== prevLen) {
      this.persist();
      return true;
    }
    return false;
  }

  createOrder(input: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    items: Array<{ productId: string; variant?: string; quantity: number }>;
  }): Order {
    if (!input.items || input.items.length === 0) {
      throw new Error('EMPTY_CART');
    }
    const verifiedItems: OrderItem[] = [];
    let subtotalCents = 0;

    for (const reqItem of input.items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty <= 0 || qty > 50) {
        throw new Error('INVALID_QUANTITY');
      }
      const product = this.state.products.find((p) => p.id === reqItem.productId);
      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }
      if (product.stock < qty) {
        throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
      }
      const variant =
        reqItem.variant && product.variants.includes(reqItem.variant)
          ? reqItem.variant
          : product.variants[0] || 'Standard';

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        variant,
        quantity: qty,
        unitPriceCents: product.priceCents,
      });
      subtotalCents += product.priceCents * qty;
    }

    // Deduct stock atomically after validation
    for (const item of verifiedItems) {
      const product = this.state.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock -= item.quantity;
      }
    }

    const shippingCents =
      subtotalCents >= this.state.settings.freeShippingThresholdCents
        ? 0
        : this.state.settings.shippingFeeCents;

    const orderNumSuffix = 1043 + this.state.orders.length + crypto.randomInt(0, 9);
    const order: Order = {
      id: `ord_${crypto.randomBytes(5).toString('hex')}`,
      orderNumber: `ES-${orderNumSuffix}`,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerPhone: input.customerPhone.trim(),
      shippingAddress: input.shippingAddress.trim(),
      postalCode: input.postalCode.trim(),
      paymentMethod: input.paymentMethod === 'cod' ? 'cod' : 'card',
      status: 'confirmed',
      subtotalCents,
      shippingCents,
      totalCents: subtotalCents + shippingCents,
      items: verifiedItems,
      createdAt: new Date().toISOString(),
    };

    this.state.orders.unshift(order);
    this.persist();
    return order;
  }

  lookupOrder(orderNumber: string, email: string): Order | null {
    const normalizedNum = orderNumber.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();
    return (
      this.state.orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === normalizedNum &&
          o.customerEmail.toLowerCase() === normalizedEmail,
      ) || null
    );
  }

  listOrders(): Order[] {
    return this.state.orders;
  }

  updateOrderStatus(orderNumber: string, status: OrderStatus): Order | null {
    const allowed: OrderStatus[] = ['confirmed', 'preparing', 'shipped', 'delivered'];
    if (!allowed.includes(status)) return null;
    const order = this.state.orders.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase(),
    );
    if (!order) return null;
    order.status = status;
    this.persist();
    return order;
  }

  updateSettings(patch: Partial<StoreSettings>): StoreSettings {
    this.state.settings = {
      ...this.state.settings,
      ...patch,
    };
    this.persist();
    return this.state.settings;
  }
}
