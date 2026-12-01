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

test('EShopStore computes Dhaka vs Outside Dhaka shipping and server-side BDT order totals', () => {
  const tmpDir = makeTempDir();
  const store = new EShopStore(tmpDir);
  const products = store.listProducts();
  assert.ok(products.length >= 6, 'Expected seeded catalog products');

  const playbook = products.find((p) => p.id === 'prod_tech_playbook');
  assert.ok(playbook);

  const dhakaOrder = store.createOrder({
    customerName: 'Nadia Islam',
    customerEmail: 'nadia@example.com',
    customerPhone: '+8801711000200',
    district: 'Dhaka',
    shippingAddress: 'Road 7, Dhanmondi, Dhaka',
    postalCode: '1205',
    paymentMethod: 'cod',
    items: [{ productId: playbook.id, variant: playbook.variants[0], quantity: 1 }],
  });

  assert.equal(dhakaOrder.subtotalCents, playbook.priceCents);
  assert.equal(dhakaOrder.shippingCents, 6000); // ৳ 60 Inside Dhaka
  assert.equal(dhakaOrder.totalCents, playbook.priceCents + 6000);

  const sylhetOrder = store.createOrder({
    customerName: 'Farhan Ahmed',
    customerEmail: 'farhan@example.com',
    customerPhone: '+8801811000300',
    district: 'Sylhet',
    shippingAddress: 'Zindabazar, Sylhet',
    postalCode: '3100',
    paymentMethod: 'bkash',
    items: [{ productId: playbook.id, variant: playbook.variants[0], quantity: 1 }],
  });

  assert.equal(sylhetOrder.shippingCents, 12000); // ৳ 120 Outside Dhaka
  assert.equal(sylhetOrder.paymentMethod, 'bkash');

  const fetched = store.lookupOrder(dhakaOrder.orderNumber, 'nadia@example.com');
  assert.ok(fetched);
  assert.equal(store.lookupOrder(dhakaOrder.orderNumber, 'wrong@example.com'), null);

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
    const unauthRes = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthRes.status, 401);

    const statusRes = await fetch(`${baseUrl}/api/setup/status`);
    const statusJson = (await statusRes.json()) as { initialized: boolean; envAdminConfigured: boolean };
    assert.equal(statusJson.initialized, false);

    const initRes = await fetch(`${baseUrl}/api/setup/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: 'Dhaka Buyer Store',
        canonicalUrl: 'https://buyer-shop.example.com',
        currency: 'BDT',
        supportEmail: 'owner@buyer-shop.example.com',
        adminEmail: 'owner@buyer-shop.example.com',
        adminPassword: 'StrongBuyerPassword!2026',
      }),
    });
    assert.equal(initRes.status, 201);
    const initJson = (await initRes.json()) as { token: string };
    assert.ok(initJson.token);

    const repeatRes = await fetch(`${baseUrl}/api/setup/initialize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName: 'Hijack Attempt',
        canonicalUrl: 'https://evil.example.com',
        currency: 'BDT',
        supportEmail: 'attacker@example.com',
        adminEmail: 'attacker@example.com',
        adminPassword: 'AttackerPassword!2026',
      }),
    });
    assert.equal(repeatRes.status, 409);

    const authRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${initJson.token}` },
    });
    assert.equal(authRes.status, 200);
    const overview = (await authRes.json()) as { settings: { storeName: string; currency: string } };
    assert.equal(overview.settings.storeName, 'Dhaka Buyer Store');
    assert.equal(overview.settings.currency, 'BDT');
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Customer release script excludes secrets and validates ZIP if dist exists', () => {
  const distIndex = path.join(process.cwd(), 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    return;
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
