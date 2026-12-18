import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5000';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../screenshots');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
let problems = [];

page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console.error: ${message.text()}`);
});
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));

function report(label) {
  const local = [...problems];
  problems = [];
  console.log(`${label}: ${local.length ? 'FAIL' : 'PASS'}${local.length ? '\n  ' + local.join('\n  ') : ''}`);
  return local.length === 0;
}

async function openRoute(path, label) {
  await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1100);
  const overflow = await page.evaluate(() => document.body.scrollWidth - window.innerWidth);
  const skeletons = await page.locator('.MuiSkeleton-root:visible').count();
  const hasErrorText = (await page.getByText('Не удалось загрузить данные', { exact: false }).count()) > 0;
  console.log(`${label}: bodyOverflow=${overflow}px visibleSkeletons=${skeletons} errorText=${hasErrorText}`);
  if (overflow > 4 || skeletons > 0 || hasErrorText) problems.push(`layout issue (overflow=${overflow}, skeletons=${skeletons}, errorText=${hasErrorText})`);
  report(`${label} console`);
}

async function openDialog(route, buttonName, shotName) {
  await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const button = page.getByRole('button', { name: buttonName, exact: false }).first();
  if (!(await button.count())) {
    problems.push(`button not found: ${buttonName}`);
    report(shotName);
    return;
  }
  await button.click();
  await page.waitForSelector('.MuiDialog-paper:visible', { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, `${shotName}.png`) });
  report(shotName);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}

for (const [pathname, label] of [
  ['/', 'dashboard'],
  ['/products', 'products'],
  ['/products/1', 'product-detail'],
  ['/categories', 'categories'],
  ['/purchases', 'purchases'],
  ['/warranties?status=expiring', 'warranties-expiring'],
  ['/appeals', 'appeals'],
  ['/reports', 'reports'],
]) {
  await openRoute(pathname, label);
}

await openDialog('/categories', 'Добавить категорию', 'dialog-category');
await openDialog('/products', 'Добавить товар', 'dialog-product');
await openDialog('/purchases', 'Зарегистрировать покупку', 'dialog-instance');
await openDialog('/appeals', 'Новое обращение', 'dialog-appeal');

// Open the instance details drawer from the purchases table.
await page.goto(`${BASE_URL}/purchases`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const viewInstance = page.locator('button[aria-label^="Открыть экземпляр"]').first();
if (await viewInstance.count()) {
  await viewInstance.click();
  await page.waitForSelector('.MuiDrawer-paper:visible', { timeout: 8000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, 'drawer-instance.png') });
  report('drawer-instance');
  await page.locator('button[aria-label="Закрыть карточку"]').click();
}

// Open the appeal details drawer from the appeals table.
await page.goto(`${BASE_URL}/appeals`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
const viewAppeal = page.locator('button[aria-label^="Открыть обращение"]').first();
if (await viewAppeal.count()) {
  await viewAppeal.click();
  await page.waitForSelector('.MuiDrawer-paper:visible', { timeout: 8000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, 'drawer-appeal.png') });
  report('drawer-appeal');
}

await browser.close();
console.log('UI checks complete.');
