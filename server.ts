import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { EShopStore } from './server/store.ts';
import type { OrderStatus, PaymentMethod } from './server/store.ts';

export function createApp(dataDir?: string) {
  const app = express();
  const store = new EShopStore(dataDir);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const session = store.verifySessionToken(token);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized. Please sign in as store administrator.' });
      return;
    }
    (req as Request & { adminEmail?: string }).adminEmail = session.email;
    next();
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    const config = store.getPublicConfig();
    res.json({
      ok: true,
      service: 'e-shop',
      canonicalUrl: config.canonicalUrl,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/config/public', (_req: Request, res: Response) => {
    res.json(store.getPublicConfig());
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    res.json({ products: store.listProducts(category, q) });
  });

  app.get('/api/products/:id', (req: Request, res: Response) => {
    const product = store.getProduct(String(req.params.id));
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const district = typeof body.district === 'string' ? body.district.trim() : 'Dhaka';
    const shippingAddress = typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
    const postalCode = typeof body.postalCode === 'string' ? body.postalCode.trim() : '';
    const paymentMethod: PaymentMethod =
      body.paymentMethod === 'bkash' ? 'bkash' : body.paymentMethod === 'card' ? 'card' : 'cod';
    const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : undefined;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail.includes('@') || !customerPhone || !shippingAddress || !postalCode) {
      res.status(400).json({ error: 'Please complete all shipping and contact fields.' });
      return;
    }

    try {
      const order = store.createOrder({
        customerName,
        customerEmail,
        customerPhone,
        district,
        shippingAddress,
        postalCode,
        paymentMethod,
        promoCode,
        items: items.map((item: Record<string, unknown>) => ({
          productId: String(item.productId || ''),
          variant: typeof item.variant === 'string' ? item.variant : undefined,
          quantity: Number(item.quantity || 0),
        })),
      });
      res.status(201).json({ order });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to process order';
      if (message.startsWith('INSUFFICIENT_STOCK:')) {
        res.status(409).json({ error: `Insufficient inventory for ${message.split(':')[1]}` });
        return;
      }
      res.status(400).json({ error: 'Invalid order payload. Please review your bag items.' });
    }
  });

  app.get('/api/orders/:orderNumber', (req: Request, res: Response) => {
    const email = typeof req.query.email === 'string' ? req.query.email : '';
    if (!email.trim()) {
      res.status(400).json({ error: 'Order email verification is required.' });
      return;
    }
    const order = store.lookupOrder(String(req.params.orderNumber), email);
    if (!order) {
      res.status(404).json({ error: 'No matching order found for that order number and email.' });
      return;
    }
    res.json({ order });
  });

  app.get('/api/setup/status', (_req: Request, res: Response) => {
    res.json(store.getSetupStatus());
  });

  app.post('/api/setup/initialize', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const storeName = typeof body.storeName === 'string' ? body.storeName : 'E-Shop';
    const canonicalUrl = typeof body.canonicalUrl === 'string' ? body.canonicalUrl : 'https://e-commerce.asf.run';
    const currency = typeof body.currency === 'string' ? body.currency : 'BDT';
    const supportEmail = typeof body.supportEmail === 'string' ? body.supportEmail : '';
    const adminEmail = typeof body.adminEmail === 'string' ? body.adminEmail : '';
    const adminPassword = typeof body.adminPassword === 'string' ? body.adminPassword : '';

    try {
      const result = store.initializeStore({
        storeName,
        canonicalUrl,
        currency,
        supportEmail,
        adminEmail,
        adminPassword,
      });
      res.status(201).json(result);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SETUP_FAILED';
      if (code === 'SETUP_ALREADY_INITIALIZED') {
        res.status(409).json({ error: 'Store administrator is already configured.' });
        return;
      }
      res.status(400).json({ error: 'Provide a valid admin email and a password of at least 8 characters.' });
    }
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const session = store.verifyAdminLogin(email, password);
    if (!session) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    res.json(session);
  });

  app.get('/api/admin/overview', requireAdmin, (_req: Request, res: Response) => {
    res.json({
      settings: store.getPublicConfig(),
      products: store.listProducts(),
      orders: store.listOrders(),
    });
  });

  app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const brandOrAuthor =
      typeof body.brandOrAuthor === 'string' && body.brandOrAuthor.trim()
        ? body.brandOrAuthor.trim()
        : 'E-Shop Curated';
    const category = typeof body.category === 'string' ? body.category.trim() : 'Books';
    const priceCents = Math.round(Number(body.priceCents || 0));
    const stock = Math.max(0, Math.floor(Number(body.stock || 0)));
    if (!name || !Number.isFinite(priceCents) || priceCents < 0) {
      res.status(400).json({ error: 'Product name and valid price are required.' });
      return;
    }
    const product = store.createProduct({
      name,
      brandOrAuthor,
      category,
      priceCents,
      stock,
      imageUrl:
        typeof body.imageUrl === 'string' && body.imageUrl.startsWith('/')
          ? body.imageUrl
          : '/src/assets/images/bd_tech_playbook_1796092547736.jpg',
      shortSpec: typeof body.shortSpec === 'string' ? body.shortSpec.trim() : 'In Stock · Nationwide Delivery',
      description:
        typeof body.description === 'string'
          ? body.description.trim()
          : 'Quality checked retail product available with Cash on Delivery across Bangladesh.',
      dimensions: typeof body.dimensions === 'string' ? body.dimensions.trim() : 'Standard',
      materials: typeof body.materials === 'string' ? body.materials.trim() : 'Retail Grade',
      variants: Array.isArray(body.variants)
        ? body.variants.map(String).filter(Boolean)
        : ['Standard'],
      featured: Boolean(body.featured),
    });
    res.status(201).json({ product });
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const updated = store.updateProduct(String(req.params.id), {
      ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
      ...(typeof body.priceCents === 'number' && body.priceCents >= 0
        ? { priceCents: Math.round(body.priceCents) }
        : {}),
      ...(typeof body.stock === 'number' && body.stock >= 0 ? { stock: Math.floor(body.stock) } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const ok = store.deleteProduct(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.patch('/api/admin/orders/:orderNumber', requireAdmin, (req: Request, res: Response) => {
    const status = (req.body as { status?: OrderStatus }).status;
    if (!status) {
      res.status(400).json({ error: 'Status is required.' });
      return;
    }
    const order = store.updateOrderStatus(String(req.params.orderNumber), status);
    if (!order) {
      res.status(404).json({ error: 'Order or status invalid.' });
      return;
    }
    res.json({ order });
  });

  app.patch('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const settings = store.updateSettings({
      ...(typeof body.storeName === 'string' && body.storeName.trim()
        ? { storeName: body.storeName.trim() }
        : {}),
      ...(typeof body.canonicalUrl === 'string' && body.canonicalUrl.trim()
        ? { canonicalUrl: body.canonicalUrl.trim() }
        : {}),
      ...(typeof body.supportEmail === 'string' && body.supportEmail.trim()
        ? { supportEmail: body.supportEmail.trim() }
        : {}),
      ...(typeof body.currency === 'string' && body.currency.trim()
        ? { currency: body.currency.trim().toUpperCase().slice(0, 3) }
        : {}),
      ...(typeof body.insideDhakaFeeCents === 'number' && body.insideDhakaFeeCents >= 0
        ? { insideDhakaFeeCents: Math.round(body.insideDhakaFeeCents) }
        : {}),
      ...(typeof body.outsideDhakaFeeCents === 'number' && body.outsideDhakaFeeCents >= 0
        ? { outsideDhakaFeeCents: Math.round(body.outsideDhakaFeeCents) }
        : {}),
      ...(typeof body.freeShippingThresholdCents === 'number' && body.freeShippingThresholdCents >= 0
        ? { freeShippingThresholdCents: Math.round(body.freeShippingThresholdCents) }
        : {}),
    });
    res.json({ settings });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`E-Shop server listening on http://0.0.0.0:${port}`);
  });
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('Failed to start E-Shop server:', err);
    process.exit(1);
  });
}
