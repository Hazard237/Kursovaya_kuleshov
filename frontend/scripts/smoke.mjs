import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5000';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../screenshots');
mkdirSync(outDir, { recursive: true });

const routes = [
  { name: 'dashboard', path: '/' },
  { name: 'products', path: '/products' },
  { name: 'product-detail', path: '/products/1' },
  { name: 'categories', path: '/categories' },
  { name: 'purchases', path: '/purchases' },
  { name: 'warranties-expiring', path: '/warranties?status=expiring' },
  { name: 'appeals', path: '/appeals' },
  { name: 'reports', path: '/reports' },
];

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const problems = [];

page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') {
    problems.push(`[console.${message.type()}] ${message.text()}`);
  }
});
page.on('pageerror', (error) => problems.push(`[pageerror] ${error.message}`));

for (const route of routes) {
  problems.length = 0;
  await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: path.join(outDir, `${route.name}.png`), fullPage: true });
  console.log(`${route.name}: ok${problems.length ? ` (${problems.length} issue(s))` : ''}`);
  for (const problem of problems) console.log('   ' + problem);
}

// Compact mobile dashboard.
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(outDir, 'dashboard-mobile.png'), fullPage: true });
console.log('dashboard-mobile: done');

await browser.close();
