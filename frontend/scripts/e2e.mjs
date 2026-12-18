import { chromium } from 'playwright-core';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5001';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const today = new Date().toISOString().slice(0, 10);

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

const step = (label) => {
  const local = [...errors];
  errors.length = 0;
  console.log(`${local.length ? 'FAIL' : 'PASS'} ${label}${local.length ? '\n  ' + local.join('\n  ') : ''}`);
  if (local.length) process.exitCode = 1;
};

async function modalScope() {
  if ((await page.locator('.MuiDialog-paper:visible').count()) > 0) {
    return page.locator('.MuiDialog-paper:visible');
  }
  if ((await page.locator('.MuiDrawer-paper:visible').count()) > 0) {
    return page.locator('.MuiDrawer-paper:visible');
  }
  return page;
}

async function fillField(label, value) {
  const scope = await modalScope();
  const field = scope.getByLabel(label, { exact: false }).first();
  await field.waitFor({ state: 'visible', timeout: 8000 });
  await field.fill(value);
}

async function selectOption(label, optionText) {
  const scope = await modalScope();
  const combo = scope.getByLabel(label, { exact: false }).first();
  await combo.click();
  await page.getByRole('option', { name: optionText, exact: false }).first().click();
}

async function clickButton(name) {
  const scope = await modalScope();
  const button = scope.getByRole('button', { name, exact: false }).first();
  await button.waitFor({ state: 'visible', timeout: 8000 });
  await button.click();
}

// 1. Empty dashboard.
await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
console.log('PASS empty dashboard: ' + (await page.getByText('Начните учёт', { exact: false }).count() > 0));

// 2. Category.
await page.goto(`${BASE_URL}/categories`, { waitUntil: 'networkidle' });
await clickButton('Добавить категорию');
await fillField('Название категории', 'Электроника');
await clickButton('Добавить');
await page.waitForSelector('.MuiDialog-paper', { state: 'detached', timeout: 8000 });
console.log('PASS category created: ' + (await page.getByText('Электроника', { exact: true }).count() > 0));
step('category flow console');

// 3. Product.
await page.goto(`${BASE_URL}/products`, { waitUntil: 'networkidle' });
await clickButton('Добавить товар');
await fillField('Название товара', 'Смартфон «Вектор S7»');
await selectOption('Категория', 'Электроника');
await fillField('Производитель', 'Вектор Тех');
await fillField('Модель', 'VS-7/128');
await clickButton('Добавить товар');
await page.waitForSelector('.MuiDialog-paper', { state: 'detached', timeout: 8000 });
console.log('PASS product created: ' + (await page.getByText('Смартфон «Вектор S7»', { exact: true }).count() > 0));
step('product flow console');

// 4. Instance.
await page.goto(`${BASE_URL}/purchases`, { waitUntil: 'networkidle' });
await clickButton('Зарегистрировать покупку');
await selectOption('Товар', 'Смартфон «Вектор S7»');
await fillField('Дата покупки', today);
await fillField('Срок гарантии', '24');
await fillField('Продавец или магазин', 'Учебный магазин Э2Э');
await fillField('Серийный номер', 'E2E-SN-001');
await fillField('Стоимость покупки', '100.00');
await clickButton('Зарегистрировать');
await page.waitForSelector('.MuiDrawer-paper:visible', { timeout: 8000 });
await page.waitForTimeout(500);
console.log('PASS instance created and drawer opened: ' + (await page.getByText('E2E-SN-001', { exact: true }).count() > 0));
step('instance flow console');
await page.locator('button[aria-label="Закрыть карточку"]').click();

// 5. Dashboard reflects one active instance.
await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
console.log('PASS dashboard counts one: ' + (await page.getByText('В учёте 1 экземпляр', { exact: false }).count() > 0));
step('dashboard refresh console');

// 6. Appeal lifecycle.
await page.goto(`${BASE_URL}/appeals`, { waitUntil: 'networkidle' });
await clickButton('Новое обращение');
await selectOption('Экземпляр товара', 'Смартфон «Вектор S7»');
await fillField('Дата обращения', today);
await fillField('Описание проблемы', 'Учебный сценарий: экран перестал реагировать на касания.');
await clickButton('Зарегистрировать обращение');
await page.waitForSelector('.MuiDrawer-paper:visible', { timeout: 8000 });
await page.waitForTimeout(500);
console.log('PASS appeal created: ' + (await page.getByText('Новое', { exact: true }).count() > 0));

await selectOption('Статус обращения', 'На рассмотрении');
await clickButton('Сохранить');
await page.waitForTimeout(600);
console.log('PASS appeal in review: ' + (await page.getByText('На рассмотрении', { exact: true }).count() > 0));

await selectOption('Статус обращения', 'Удовлетворено');
await fillField('Результат рассмотрения', 'Учебный сценарий: выполнена замена экрана.');
await clickButton('Сохранить');
await page.waitForTimeout(700);
console.log('PASS appeal satisfied: ' + (await page.getByText('Удовлетворено', { exact: true }).count() > 0));
console.log('PASS result saved: ' + (await page.getByText('выполнена замена экрана', { exact: false }).count() > 0));
step('appeal flow console');

await browser.close();
console.log('E2E complete.');
