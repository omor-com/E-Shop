import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { EShopStore } from '../server/store.ts';
import { createApp } from '../server.ts';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'eshop-test-'));
}

test('EShopStore initializes catalog and computes order totals strictly on server', () => {
  const tmpDir = makeTempDir();
  const store = new EShopStore(tmpDir);
  const products = store.listProducts();
  assert.ok(products.length >= 6, 'Expected seeded catalog products');

  const carafe = products.find((p) => p.id === 'prod_ceramic_carafe');
  assert.ok(carafe);

  const order = store.createOrder({
    customerName: 'Alex Mercer',
    customerEmail: 'alex@example.com',
    customerPhone: '+1-555-0101',
    shippingAddress: '100 Market St, San Francisco, CA',
    postalCode: '94105',
    paymentMethod: 'cod',
    items: [{ productId: carafe.id, variant: carafe.variants[0], quantity: 1 }],
  });

  assert.equal(order.subtotalCents, carafe.priceCents);
  assert.equal(order.shippingCents, 1200); // Under $150 free shipping threshold
  assert.equal(order.totalCents, carafe.priceCents + 1200);
  assert.equal(order.paymentMethod, 'cod');

  const fetched = store.lookupOrder(order.orderNumber, 'alex@example.com');
  assert.ok(fetched);
  assert.equal(fetched.orderNumber, order.orderNumber);
  assert.equal(store.lookupOrder(order.orderNumber, 'wrong@example.com'), null);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('First-run setup locks after initial admin registration and verifies Bearer auth', async () => {
  const tmpDir = makeTempDir();
  const app = createApp(tmpDir);
  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Unauthenticated admin request must fail
    const unauthRes = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthRes.status, 401);

    // Setup status should initially be false (unless ADMIN_PASSWORD env is set)
    const statusRes = await fetch(`${baseUrl}/api/setup/status`);
    const statusJson = (await statusRes.json()) as { initialized: boolean; envAdminConfigured: boolean };
    assert.equal(statusJson.initialized, false);

    // Initialize store once
    const initRes = await fetch(`${baseUrl}/api/setup/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: 'Buyer Studio Shop',
        canonicalUrl: 'https://buyer-shop.example.com',
        currency: 'USD',
        supportEmail: 'owner@buyer-shop.example.com',
        adminEmail: 'owner@buyer-shop.example.com',
        adminPassword: 'StrongBuyerPassword!2026',
      }),
    });
    assert.equal(initRes.status, 201);
    const initJson = (await initRes.json()) as { token: string };
    assert.ok(initJson.token);

    // Repeat setup attempt must fail with 409 Conflict
    const repeatRes = await fetch(`${baseUrl}/api/setup/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: 'Hijack Attempt',
        canonicalUrl: 'https://evil.example.com',
        currency: 'USD',
        supportEmail: 'attacker@example.com',
        adminEmail: 'attacker@example.com',
        adminPassword: 'AttackerPassword!2026',
      }),
    });
    assert.equal(repeatRes.status, 409);

    // Valid Bearer token grants access to admin overview
    const authRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${initJson.token}` },
    });
    assert.equal(authRes.status, 200);
    const overview = (await authRes.json()) as { settings: { storeName: string } };
    assert.equal(overview.settings.storeName, 'Buyer Studio Shop');
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Customer release script excludes secrets and validates ZIP if dist exists', () => {
  const distIndex = path.join(process.cwd(), 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    return; // Build verification step runs after npm run build in CI
  }
  const output = execSync('node scripts/build-customer-zip.mjs', { encoding: 'utf8' });
  assert.match(output, /Built and verified/);
  const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
    version: string;
  };
  const zipPath = path.join(process.cwd(), 'release-artifacts', `E-Shop-Customer-v${pkg.version}.zip`);
  assert.ok(fs.existsSync(zipPath));

  const listing = execSync(`unzip -l "${zipPath}"`, { encoding: 'utf8' });
  assert.match(listing, /MANIFEST\.json/);
  assert.match(listing, /docs\/INSTALLATION\.md/);
  assert.match(listing, /migrations\/001_initial_schema\.sql/);
  assert.match(listing, /\.env\.example/);
  const entryPrefix = `E-Shop-Customer-v${pkg.version}`;
  assert.doesNotMatch(listing, new RegExp(`${entryPrefix}/\\.git/`));
  assert.doesNotMatch(listing, new RegExp(`${entryPrefix}/node_modules/`));
  assert.doesNotMatch(listing, new RegExp(`${entryPrefix}/release-artifacts/`));
  assert.doesNotMatch(listing, new RegExp(`${entryPrefix}/\\.env\\s`));
});
