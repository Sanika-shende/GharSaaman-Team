/**
 * End-to-end smoke test of both modules, standalone and together.
 * Usage: BASE_URL=http://localhost:3000 SHOTS=./shots node test/e2e/smoke.mjs
 * Needs a freshly seeded database (npm run db:reset) and the app running with mock providers.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Uses the project's playwright if installed (npm i -D playwright), else a global install.
const { chromium } = await import('playwright').catch(() => createRequire(import.meta.url)('playwright'));

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let passed = 0;
const errors = [];
async function step(name, fn) {
  try {
    await fn();
    passed++;
    console.log('✓', name);
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
    console.log('✗', name, '\n   ', e.message.split('\n')[0]);
  }
}
const shot = async (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });

async function login(page, phone, next = '/') {
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Mobile number').fill(phone);
  await page.getByRole('button', { name: 'Send code' }).click();
  const hint = await page.getByText(/your code is \d{6}/).textContent({ timeout: 10000 });
  const code = hint.match(/(\d{6})/)[1];
  await page.getByPlaceholder('6-digit code').fill(code);
  await page.getByRole('button', { name: 'Verify and continue' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// ---------- Shopping as a guest, then checkout as customer (commerce on its own) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));

  await step('home renders both entry points', async () => {
    await page.goto(BASE);
    await page.getByRole('link', { name: /Start from a floor plan/ }).waitFor();
    await page.getByRole('link', { name: /Browse the marketplace/ }).waitFor();
    await shot(page, '01-home');
  });

  await step('shop category with filters', async () => {
    await page.goto(`${BASE}/shop/c/finishes`);
    await page.getByRole('heading', { name: 'Walls, floors & ceilings' }).waitFor();
    const count = await page.locator('a[href^="/shop/p/"]').count();
    if (count < 10) throw new Error(`only ${count} products`);
    await shot(page, '02-category');
  });

  await step('search finds louvers', async () => {
    await page.goto(`${BASE}/shop/search?q=louver`);
    await page.getByText('Walnut fluted louver panel').first().waitFor();
  });

  await step('product page shows 3D viewer and adds to cart as guest', async () => {
    await page.goto(`${BASE}/shop/p/aranya-3-seater-sofa`);
    await page.locator('canvas').first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    await shot(page, '03-product-3d');
    await page.getByRole('button', { name: /Add to cart/ }).click();
    await page.getByText('Added Aranya').waitFor();
  });

  await step('finish calculator converts sq ft to panels', async () => {
    await page.goto(`${BASE}/shop/p/walnut-fluted-louver-panel`);
    await page.getByLabel('Area (sq ft)').fill('100');
    await page.getByLabel('Wall width (ft)').fill('10');
    await page.getByText(/You need \d+ panel/).waitFor();
    await page.getByRole('button', { name: /Add to cart/ }).click();
    await page.getByText(/Added Walnut/).waitFor();
  });

  await step('guest cart keeps items and merges after login', async () => {
    await page.goto(`${BASE}/cart`);
    await page.getByText('Aranya 3-seater sofa').waitFor();
    await login(page, '9666666666', '/cart');
    await page.getByText('Aranya 3-seater sofa').waitFor();
    await page.getByText('Walnut fluted louver panel').waitFor();
    await shot(page, '04-cart');
  });

  await step('checkout with test payment creates a paid order', async () => {
    await page.goto(`${BASE}/checkout`);
    await page.getByRole('button', { name: /^Pay / }).click();
    await page.getByRole('button', { name: 'Pay successfully' }).click();
    await page.waitForURL(/\/orders\/.+placed=1/, { timeout: 15000 });
    await page.getByText('Order placed!').waitFor();
    await shot(page, '05-order');
  });

  await step('no uncaught page errors (commerce)', async () => {
    if (consoleErrors.length) throw new Error(consoleErrors.join(' | '));
  });
  await ctx.close();
}

// ---------- Seller fulfils, admin approves (portals) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  await step('seller packs, ships and delivers', async () => {
    await login(page, '9888888888', '/seller/orders');
    await page.goto(`${BASE}/seller/orders`);
    await page.getByRole('button', { name: 'Mark packed' }).first().click();
    await page.getByRole('button', { name: 'Ship (create AWB)' }).first().waitFor();
    await page.getByRole('button', { name: 'Ship (create AWB)' }).first().click();
    await page.getByRole('button', { name: 'Mark delivered' }).first().waitFor();
    await page.getByRole('button', { name: 'Mark delivered' }).first().click();
    await page.getByText(/AWB GS/).first().waitFor();
    await shot(page, '06-seller-orders');
  });
  await step('seller adds a product with live 3D preview', async () => {
    await page.goto(`${BASE}/seller/products/new`);
    await page.getByLabel('Title').fill('Smoke test bench');
    await page.getByLabel('Description').fill('A simple bench added by the smoke test.');
    await page.getByLabel('3D shape').selectOption('coffee_table');
    await page.getByLabel('Price (₹, incl. GST)').fill('4999');
    await page.locator('canvas').first().waitFor();
    await shot(page, '07-seller-new-product');
    await page.getByRole('button', { name: 'Submit for review' }).click();
    await page.waitForURL(/\/seller\/products$/);
    await page.getByText('Smoke test bench').waitFor();
  });
  await ctx.close();

  const a = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const ap = await a.newPage();
  await step('admin approves the product', async () => {
    await login(ap, '9999999999', '/admin');
    await ap.goto(`${BASE}/admin`);
    await ap.getByText('Smoke test bench').waitFor();
    await ap.locator('div', { hasText: 'Smoke test bench' }).getByRole('button', { name: 'Approve' }).last().click();
    await ap.getByText('Approved').first().waitFor();
    await ap.getByRole('tab', { name: 'Payouts' }).click();
    await ap.getByRole('button', { name: 'Run payouts' }).click();
    await ap.getByText('Payouts created').waitFor();
    await shot(ap, '08-admin');
  });
  await a.close();
}

// ---------- Design module on its own, then "shop this room" ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  await login(page, '9777777777', '/design');

  let editorUrl = '';
  await step('create a home from a single room and AI-design it', async () => {
    await page.goto(`${BASE}/design/new?source=room`);
    await page.getByLabel('Name this home').fill('Smoke flat');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.waitForURL(/\/design\/[^/]+$/, { timeout: 15000 });
    await page.locator('svg polygon').first().waitFor();
    await shot(page, '09-plan');
    await page.getByRole('button', { name: 'Design this room with AI' }).click();
    await page.getByRole('button', { name: 'Japandi' }).click();
    await page.getByRole('button', { name: 'Design it' }).click();
    await page.waitForURL(/\/d\//, { timeout: 20000 });
    editorUrl = page.url();
    await page.locator('canvas').waitFor({ timeout: 20000 });
    await page.waitForTimeout(3000);
    await shot(page, '10-editor-3d');
  });

  await step('upload a floor plan: AI finds rooms, doors and windows', async () => {
    const back = page.url();
    await page.goto(`${BASE}/design/new?source=plan`);
    await page.getByLabel('Name this home').fill('Uploaded 2BHK');
    await page.locator('input[type=file]').setInputFiles(new URL('../../public/samples/sample-2bhk-plan.png', import.meta.url).pathname);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.waitForURL(/\/design\/[^/]+$/, { timeout: 60000 });
    await page.getByText('Bedroom 1', { exact: true }).first().waitFor({ timeout: 15000 });
    const n = await page.getByRole('button', { name: 'Design this room with AI' }).count();
    if (n < 6) throw new Error(`only ${n} rooms detected`);
    await page.waitForTimeout(800);
    await shot(page, '09b-detected-plan');
    await page.goto(back);
    await page.locator('canvas').waitFor({ timeout: 20000 });
  });

  await step('edit one wall: louvers on part of the wall', async () => {
    await page.getByRole('tab', { name: 'Walls & floor' }).click();
    await page.locator('aside button', { hasText: /Window wall|Wall \d|Door wall/ }).first().click();
    await page.getByRole('button', { name: 'Louvers' }).click();
    await page.locator('aside button', { hasText: 'Charcoal louver panel' }).click();
    const part = page.getByRole('button', { name: /Finish (part of|whole) wall/ });
    if ((await part.textContent()).includes('part')) await part.click();
    await page.waitForTimeout(2500);
    await shot(page, '11-wall-focus');
    await page.getByRole('button', { name: 'See whole room' }).click();
    await page.waitForTimeout(1500);
  });

  await step('night lighting and furniture panel', async () => {
    await page.getByRole('button', { name: 'Night' }).click();
    await page.getByRole('tab', { name: 'Furniture' }).click();
    await page.getByRole('button', { name: '+ Add furniture' }).click();
    await page.getByRole('button', { name: 'Plants' }).click();
    await page.locator('aside button', { hasText: 'Areca palm' }).click();
    await page.waitForTimeout(2500);
    await shot(page, '12-night');
  });

  await step('autosave persists after reload', async () => {
    await page.getByText('Saved', { exact: true }).waitFor({ timeout: 10000 });
    await page.reload();
    await page.getByRole('tab', { name: 'Furniture' }).click();
    await page.locator('aside').getByText('Areca palm (4 ft)').first().waitFor();
  });

  await step('cost tab and shop this room fills the cart', async () => {
    await page.getByRole('tab', { name: 'Cost' }).click();
    await page.getByText('Estimated total').waitFor();
    await shot(page, '13-boq');
    await page.getByRole('button', { name: /Add all to cart/ }).click();
    await page.getByText(/Added \d+ items with calculated quantities/).waitFor();
    await page.goto(`${BASE}/cart`);
    await page.getByText('Charcoal louver panel').waitFor();
  });

  await step('share link opens read-only 3D for anyone', async () => {
    await page.goto(editorUrl);
    await page.getByRole('button', { name: 'Share' }).click();
    await page.getByRole('button', { name: 'Create share link' }).click();
    const link = await page.locator('input[readonly]').inputValue();
    const guest = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const gp = await guest.newPage();
    await gp.goto(link);
    await gp.getByRole('button', { name: 'Shop this look' }).waitFor();
    await gp.locator('canvas').waitFor();
    await gp.waitForTimeout(2500);
    await shot(gp, '14-shared');
    await guest.close();
  });

  await step('pro workspace proposal', async () => {
    await page.goto(`${BASE}/pro`);
    await page.getByRole('button', { name: 'New proposal' }).click();
    await page.getByRole('dialog').locator('select').selectOption({ label: 'Smoke flat' });
    await page.locator('fieldset input[type=checkbox]').first().check();
    await page.getByLabel('Title').fill('Smoke proposal');
    await page.getByRole('button', { name: 'Create proposal' }).click();
    await page.getByText('Proposal created').waitFor();
  });

  await step('no uncaught page errors (design)', async () => {
    if (consoleErrors.length) throw new Error(consoleErrors.join(' | '));
  });
  await ctx.close();
}

// ---------- AI Studio as a guest ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await step('AI Studio restyles an uploaded photo without login', async () => {
    await page.goto(`${BASE}/studio`);
    await page.locator('input[type=file]').setInputFiles(new URL('../../public/img/empty-room.jpg', import.meta.url).pathname);
    await page.getByRole('button', { name: 'Generate' }).click();
    await page.getByRole('heading', { name: 'Results' }).waitFor({ timeout: 90000 });
    await page.waitForTimeout(1000);
    await shot(page, '15-studio');
  });
  await ctx.close();
}

// ---------- Mobile (PWA) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await step('mobile home and bottom nav', async () => {
    await page.goto(BASE);
    await page.getByRole('navigation', { name: 'Bottom' }).waitFor();
    await shot(page, '16-mobile-home');
    await page.goto(`${BASE}/shop/p/walnut-fluted-louver-panel`);
    await shot(page, '17-mobile-pdp');
  });
  await step('manifest and service worker are served', async () => {
    const m = await page.request.get(`${BASE}/manifest.webmanifest`);
    if (!m.ok()) throw new Error('manifest missing');
    const sw = await page.request.get(`${BASE}/sw.js`);
    if (!sw.ok()) throw new Error('sw missing');
  });
  await ctx.close();
}

await browser.close();
console.log(`\n${passed} passed, ${errors.length} failed`);
if (errors.length) {
  console.log(errors.join('\n'));
  process.exit(1);
}
