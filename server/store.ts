import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandOrAuthor: string;
  category: string;
  priceCents: number;
  compareAtCents?: number;
  rating: number;
  reviewCount: number;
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
export type PaymentMethod = 'cod' | 'bkash' | 'card';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  district: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  discountCents?: number;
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
  insideDhakaFeeCents: number;
  outsideDhakaFeeCents: number;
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
    id: 'prod_bangla_classics',
    slug: 'bangla-sahitya-heritage-box-set',
    name: 'Bangla Sahitya Heritage Box Set (5 Vol.)',
    brandOrAuthor: 'Collector Edition · Hardcover',
    category: 'Books',
    priceCents: 145000,
    compareAtCents: 185000,
    rating: 4.9,
    reviewCount: 184,
    stock: 42,
    imageUrl: '/src/assets/images/bd_books_boxset_1796092546258.jpg',
    shortSpec: '5 Hardcover Volumes · Archival Slipcase',
    description:
      'Five enduring Bengali literary classics bound in cloth-textured hardcover with gold-foil spine lettering and acid-free 90gsm cream paper inside a rigid slipcase.',
    dimensions: '225 x 155 x 135 mm',
    materials: 'Linen Hardcover, 90gsm Cream Paper',
    variants: ['Collector Slipcase', 'Gift Wrapped Edition'],
    featured: true,
  },
  {
    id: 'prod_anc_earbuds',
    slug: 'auralis-pro-anc-earbuds',
    name: 'Auralis Pro ANC Wireless Earbuds',
    brandOrAuthor: 'Auralis Audio · 12-Month Warranty',
    category: 'Electronics',
    priceCents: 349000,
    compareAtCents: 420000,
    rating: 4.8,
    reviewCount: 96,
    stock: 28,
    imageUrl: '/src/assets/images/bd_anc_earbuds_1796092546217.jpg',
    shortSpec: '42dB Hybrid ANC · 36h USB-C Battery',
    description:
      'Low-latency Bluetooth 5.3 active noise-cancelling earbuds tuned for crisp vocal clarity during Dhaka commutes, paired with a matte anodized charging case.',
    dimensions: '62 x 46 x 26 mm',
    materials: 'Matte Polycarbonate, Silicone Tips',
    variants: ['Graphite Black', 'Stone Gray'],
    featured: true,
  },
  {
    id: 'prod_jamdani_panjabi',
    slug: 'sonargaon-handloom-jamdani-panjabi',
    name: 'Sonargaon Handloom Jamdani Panjabi',
    brandOrAuthor: 'Karigor Loom · Handwoven',
    category: 'Fashion',
    priceCents: 285000,
    compareAtCents: 330000,
    rating: 4.9,
    reviewCount: 73,
    stock: 19,
    imageUrl: '/src/assets/images/bd_jamdani_panjabi_1796092547494.jpg',
    shortSpec: '100% Combed Cotton · Geometric Jamdani',
    description:
      'Breathable 80-count handloom cotton panjabi featuring tonal Jamdani geometric motifs along the placket and mandarin collar, tailored for tropical comfort.',
    dimensions: 'Sizes M / L / XL',
    materials: 'Handloom Combed Cotton, Shell Buttons',
    variants: ['Size M', 'Size L', 'Size XL'],
    featured: true,
  },
  {
    id: 'prod_misir_ali_books',
    slug: 'bengali-mystery-trilogy-hardcover',
    name: 'Rahasya & Chhayashikar Mystery Set (3 Vol.)',
    brandOrAuthor: 'Samir Roy & Ananya · Hardcover',
    category: 'Books',
    priceCents: 115000,
    compareAtCents: 138000,
    rating: 4.8,
    reviewCount: 112,
    stock: 34,
    imageUrl: '/src/assets/images/bd_misir_ali_books_1796093437645.jpg',
    shortSpec: '3 Hardcover Novels · Gold Foil Spine',
    description:
      'Atmospheric Bengali detective and psychological mystery trilogy printed on natural cream paper with sewn binding and matte laminated dust jackets.',
    dimensions: '215 x 145 x 95 mm',
    materials: 'Board Hardcover, Sewn Binding',
    variants: ['Full 3-Book Set', 'Signed Bookmark Edition'],
    featured: false,
  },
  {
    id: 'prod_smartwatch_pro',
    slug: 'chronos-amoled-smartwatch-pro',
    name: 'Chronos AMOLED Smartwatch Pro',
    brandOrAuthor: 'Chronos Labs · Official Warranty',
    category: 'Electronics',
    priceCents: 429000,
    compareAtCents: 499000,
    rating: 4.7,
    reviewCount: 64,
    stock: 22,
    imageUrl: '/src/assets/images/bd_smartwatch_pro_1796093437659.jpg',
    shortSpec: '1.9" AMOLED · Bluetooth Calling · 14d',
    description:
      'High-brightness 1000-nit AMOLED display watch with 5ATM water resistance, continuous heart-rate tracking, and Bangla/English notification rendering.',
    dimensions: '44 x 38 x 10.5 mm',
    materials: 'Anodized Alloy Case, Fluoroelastomer Strap',
    variants: ['Matte Charcoal', 'Deep Slate'],
    featured: false,
  },
  {
    id: 'prod_muslin_saree',
    slug: 'tangail-emerald-muslin-jamdani-saree',
    name: 'Tangail Emerald Gold Muslin Jamdani',
    brandOrAuthor: 'Tangail Weaver Guild · Handloom',
    category: 'Fashion',
    priceCents: 650000,
    compareAtCents: 740000,
    rating: 5.0,
    reviewCount: 41,
    stock: 9,
    imageUrl: '/src/assets/images/bd_muslin_saree_1796093438172.jpg',
    shortSpec: '100-Count Cotton Muslin · Zari Pallu',
    description:
      'Authentic Tangail handloom muslin Jamdani woven in deep forest emerald with traditional gold paisley motifs and an intricate ceremonial border.',
    dimensions: '12 Hat (5.5m) + Blouse Piece',
    materials: '100-Count Cotton Muslin, Metallic Zari',
    variants: ['Emerald & Gold', 'Midnight & Gold'],
    featured: true,
  },
  {
    id: 'prod_compact_keyboard',
    slug: 'k75-wireless-mechanical-keyboard',
    name: 'K75 Wireless Mechanical Keyboard',
    brandOrAuthor: 'K75 Hardware · Hot-Swap',
    category: 'Electronics',
    priceCents: 540000,
    compareAtCents: 620000,
    rating: 4.9,
    reviewCount: 58,
    stock: 15,
    imageUrl: '/src/assets/images/bd_compact_keyboard_1796093439307.jpg',
    shortSpec: 'Tri-Mode 2.4G/BT · Rotary Knob · PBT',
    description:
      '75% gasket-mounted wireless mechanical keyboard featuring lubricated tactile switches, aluminum volume encoder, and 4000mAh battery.',
    dimensions: '325 x 136 x 34 mm',
    materials: 'Aluminum Top Frame, PBT Keycaps',
    variants: ['Tactile Brown Switch', 'Linear Red Switch'],
    featured: false,
  },
  {
    id: 'prod_cane_lamp',
    slug: 'sylhet-cane-brass-table-lamp',
    name: 'Sylhet Woven Cane & Brass Table Lamp',
    brandOrAuthor: 'Sylhet Cane Studio · Handcrafted',
    category: 'Home & Living',
    priceCents: 265000,
    compareAtCents: 310000,
    rating: 4.8,
    reviewCount: 37,
    stock: 14,
    imageUrl: '/src/assets/images/bd_cane_lamp_1796093439107.jpg',
    shortSpec: 'Natural Rattan Shade · Brushed Brass',
    description:
      'Warm ambient bedside and study lamp pairing handwoven Sylheti rattan cane lattice with a weighted brushed brass column and 2700K LED bulb.',
    dimensions: '320 x 440 mm',
    materials: 'Treated Rattan Cane, Brushed Brass',
    variants: ['Warm 2700K Bulb Included', 'Lamp Base Only'],
    featured: false,
  },
  {
    id: 'prod_gan_charger',
    slug: 'voltcore-65w-gan-fast-charger',
    name: 'VoltCore 65W GaN 3-Port Charger',
    brandOrAuthor: 'VoltCore Tech · 18-Month Warranty',
    category: 'Electronics',
    priceCents: 189000,
    rating: 4.8,
    reviewCount: 129,
    stock: 35,
    imageUrl: '/src/assets/images/bd_gan_charger_1796092547160.jpg',
    shortSpec: 'Dual USB-C PD 3.0 · Braided 2m Cable',
    description:
      'Ultra-compact Gallium Nitride laptop and smartphone fast charger with surge protection for unstable grids and a 100W braided USB-C cable included.',
    dimensions: '54 x 52 x 30 mm',
    materials: 'Flame-Retardant PC, Braided Nylon Cable',
    variants: ['UK/BD 3-Pin Plug', 'US 2-Pin Plug'],
    featured: false,
  },
  {
    id: 'prod_nakshi_throw',
    slug: 'rajshahi-nakshi-kantha-throw',
    name: 'Rajshahi Hand-Stitched Nakshi Throw',
    brandOrAuthor: 'Gramin Craft · Artisan Guild',
    category: 'Home & Living',
    priceCents: 220000,
    rating: 4.9,
    reviewCount: 49,
    stock: 16,
    imageUrl: '/src/assets/images/bd_nakshi_throw_1796092547585.jpg',
    shortSpec: '100% Organic Cotton · Hand Embroidered',
    description:
      'Multi-layered breathable cotton throw hand-stitched by Rajshahi craftspeople in warm terracotta geometric running stitches with knotted fringe.',
    dimensions: '150 x 220 cm',
    materials: '100% Hand-Spun Cotton',
    variants: ['Terracotta & Cream', 'Indigo & Cream'],
    featured: false,
  },
  {
    id: 'prod_terracotta_tea',
    slug: 'bogura-terracotta-tea-set',
    name: 'Bogura Terracotta Teapot & Cup Set',
    brandOrAuthor: 'Matir Craft · Kiln Fired',
    category: 'Home & Living',
    priceCents: 138000,
    rating: 4.7,
    reviewCount: 28,
    stock: 25,
    imageUrl: '/src/assets/images/bd_terracotta_tea_1796093439728.jpg',
    shortSpec: '750ml Kettle · 2 Stoneware Cups',
    description:
      'Seasoned red-clay teapot with woven jute handle wrap accompanied by two speckled stoneware tea cups for slow Sylheti Cha brewing.',
    dimensions: '750ml Pot · 180ml Cups',
    materials: 'Natural Terracotta Clay, Jute, Stoneware',
    variants: ['Teapot + 2 Cups', 'Teapot + 4 Cups'],
    featured: false,
  },
  {
    id: 'prod_tech_playbook',
    slug: 'the-startup-engineering-playbook',
    name: 'The Startup & Technology Playbook',
    brandOrAuthor: 'David Chen · International Edition',
    category: 'Books',
    priceCents: 98000,
    rating: 4.8,
    reviewCount: 86,
    stock: 54,
    imageUrl: '/src/assets/images/bd_tech_playbook_1796092547736.jpg',
    shortSpec: 'Hardcover · 412 Pages · English',
    description:
      'Practical manual covering software architecture, unit economics, product distribution, and scaling engineering teams from zero to regional market leadership.',
    dimensions: '235 x 160 x 32 mm',
    materials: 'Navy Cloth Hardcover, Matte Offset',
    variants: ['Hardcover', 'Paperback'],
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
        if (
          parsed &&
          Array.isArray(parsed.products) &&
          parsed.settings &&
          parsed.products.some((p) => p.id === 'prod_muslin_saree')
        ) {
          return parsed;
        }
      } catch {
        // Fall through to default state if malformed or outdated seed
      }
    }

    const initial: StoreState = {
      settings: {
        storeName: process.env.STORE_NAME?.trim() || 'E-Shop',
        canonicalUrl:
          process.env.CANONICAL_URL?.trim() || process.env.APP_URL?.trim() || 'https://e-commerce.asf.run',
        currency: process.env.STORE_CURRENCY?.trim() || 'BDT',
        freeShippingThresholdCents: 200000,
        insideDhakaFeeCents: 6000,
        outsideDhakaFeeCents: 12000,
        supportEmail: process.env.SUPPORT_EMAIL?.trim() || 'orders@e-commerce.asf.run',
        initialized: Boolean(process.env.ADMIN_PASSWORD?.trim()),
      },
      admin: null,
      products: structuredClone(DEFAULT_PRODUCTS),
      orders: [
        {
          id: 'ord_sample_1042',
          orderNumber: 'ES-1042',
          customerName: 'Tanvir Rahman',
          customerEmail: 'demo@e-commerce.asf.run',
          customerPhone: '+880 1711-000142',
          district: 'Dhaka',
          shippingAddress: 'House 24, Road 11, Banani, Dhaka',
          postalCode: '1213',
          paymentMethod: 'cod',
          status: 'preparing',
          subtotalCents: 145000,
          shippingCents: 6000,
          totalCents: 151000,
          items: [
            {
              productId: 'prod_bangla_classics',
              productName: 'Bangla Sahitya Heritage Box Set (5 Vol.)',
              variant: 'Collector Slipcase',
              quantity: 1,
              unitPriceCents: 145000,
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
      currency: (input.currency.trim() || 'BDT').toUpperCase().slice(0, 3),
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

    if (!this.state.admin) return null;
    if (normalizedEmail !== this.state.admin.email) return null;
    if (!verifyPasswordHash(password, this.state.admin.passwordHash)) return null;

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
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
        sub: string;
        role: string;
        exp: number;
      };
      if (!parsed.exp || parsed.exp < Date.now() || parsed.role !== 'admin') return null;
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
          p.brandOrAuthor.toLowerCase().includes(q) ||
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

  createProduct(
    input: Omit<Product, 'id' | 'slug' | 'rating' | 'reviewCount'> & {
      slug?: string;
      rating?: number;
      reviewCount?: number;
    },
  ): Product {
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
      rating: input.rating ?? 4.9,
      reviewCount: input.reviewCount ?? 1,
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
    district: string;
    shippingAddress: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    items: Array<{ productId: string; variant?: string; quantity: number }>;
  }): Order {
    if (!input.items || input.items.length === 0) {
      throw new Error('EMPTY_CART');
    }
    const verifiedItems: OrderItem[] = [];
    let subtotalCents = 0;
    let hasBooks = false;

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
      if (product.category === 'Books') {
        hasBooks = true;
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

    for (const item of verifiedItems) {
      const product = this.state.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock -= item.quantity;
      }
    }

    const code = input.promoCode?.trim().toUpperCase() || '';
    let discountCents = 0;
    let appliedPromo: string | undefined;
    if (code === 'DHAKA100' && subtotalCents >= 150000) {
      discountCents = 10000;
      appliedPromo = 'DHAKA100';
    } else if (code === 'BOOKFAIR10' && hasBooks) {
      discountCents = Math.round(subtotalCents * 0.1);
      appliedPromo = 'BOOKFAIR10';
    }

    const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
    const normalizedDistrict = input.district.trim() || 'Dhaka';
    const isDhaka = normalizedDistrict.toLowerCase() === 'dhaka';
    const shippingCents =
      discountedSubtotal >= this.state.settings.freeShippingThresholdCents
        ? 0
        : isDhaka
          ? this.state.settings.insideDhakaFeeCents
          : this.state.settings.outsideDhakaFeeCents;

    const paymentMethod: PaymentMethod =
      input.paymentMethod === 'bkash' ? 'bkash' : input.paymentMethod === 'card' ? 'card' : 'cod';

    const orderNumSuffix = 1043 + this.state.orders.length + crypto.randomInt(0, 9);
    const order: Order = {
      id: `ord_${crypto.randomBytes(5).toString('hex')}`,
      orderNumber: `ES-${orderNumSuffix}`,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerPhone: input.customerPhone.trim(),
      district: normalizedDistrict,
      shippingAddress: input.shippingAddress.trim(),
      postalCode: input.postalCode.trim(),
      paymentMethod,
      ...(appliedPromo ? { promoCode: appliedPromo, discountCents } : {}),
      status: 'confirmed',
      subtotalCents,
      shippingCents,
      totalCents: discountedSubtotal + shippingCents,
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
