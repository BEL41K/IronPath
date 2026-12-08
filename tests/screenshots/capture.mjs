// Screenshots for the report (SPEC §11.2). Runs inside mcr.microsoft.com/playwright (see scripts/screenshots.sh):
// demo login → desktop 1440×900 screens, mobile 390×844, Apollo Sandbox, RabbitMQ management, Jenkins stage view.
// The active-workout flow really starts and completes a workout in the demo account (run `make seed` to reset).
/* global DataTransfer, ClipboardEvent -- used inside page.evaluate callbacks, which run in the browser */
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const APP = process.env.APP_URL ?? 'http://host.docker.internal:3000';
const GATEWAY = process.env.GATEWAY_URL ?? 'http://host.docker.internal:4000/graphql';
const RABBIT = process.env.RABBIT_URL ?? 'http://host.docker.internal:15673';
const JENKINS = process.env.JENKINS_URL ?? 'http://host.docker.internal:8081';
const OUT = process.env.OUT_DIR ?? 'docs/screenshots';
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;

const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const MOBILE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const COMMON = { locale: 'ru-RU', timezoneId: 'Europe/Moscow', colorScheme: 'light' };

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const taken = [];

async function shot(page, name, options = {}) {
  if (only && !only.has(name)) return;
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await page.waitForTimeout(options.settleMs ?? 700);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: options.fullPage ?? false });
  taken.push(name);
  console.log(`saved ${OUT}/${name}.png`);
}

async function demoLogin(context) {
  const page = await context.newPage();
  await page.goto(`${APP}/login`);
  await page.getByRole('button', { name: 'Войти как демо' }).click();
  await page.waitForURL(`${APP}/`);
  return page;
}

async function open(page, path) {
  await page.goto(`${APP}${path}`);
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

/** Starts a workout from the first plan unless one is already active; returns when the workout screen is shown. */
async function ensureActiveWorkout(page) {
  await open(page, '/workout');
  const check = page.getByRole('button', { name: /^Отметить подход 1$/ }).first();
  if (await check.isVisible().catch(() => false)) return;
  await page
    .getByRole('button', { name: /^(Начать|Старт)$/ })
    .first()
    .click();
  await check.waitFor();
}

// ---------- desktop ----------
const desktop = await browser.newContext({ ...COMMON, ...DESKTOP });
const page = await demoLogin(desktop);

await shot(page, '01-dashboard', { settleMs: 1500 });

await open(page, '/exercises');
await page.getByText('Жим штанги лёжа', { exact: true }).first().click();
await shot(page, '02-exercises-panel', { settleMs: 2000 });
await page.keyboard.press('Escape');

await open(page, '/plans');
await shot(page, '03-plans');
await page.locator('a[href^="/plans/"]:not([href="/plans/new"])').first().click();
await page.waitForURL(/\/plans\/[0-9a-f]{24}$/);
await shot(page, '04-plan-editor');

await open(page, '/calendar');
await shot(page, '05-calendar');

await ensureActiveWorkout(page);
// Heavier than anything in the seeded history, so the summary shows new records.
await page.getByRole('textbox', { name: 'Вес, подход 1' }).first().fill('120');
await page.getByRole('button', { name: 'Отметить подход 1' }).first().click();
await page.getByRole('button', { name: 'Пропустить отдых' }).waitFor();
await shot(page, '06-workout-rest-timer');

// ---------- mobile: the same active workout and the dashboard ----------
const mobile = await browser.newContext({ ...COMMON, ...MOBILE });
const phone = await demoLogin(mobile);
await shot(phone, '07-dashboard-mobile', { settleMs: 1500 });
await open(phone, '/workout');
await shot(phone, '08-workout-mobile');
await mobile.close();

// ---------- desktop: finish the workout → summary with records ----------
await page.getByRole('button', { name: 'Пропустить отдых' }).click();
await page
  .getByRole('button', { name: /^Завершить$/ })
  .first()
  .click();
await page
  .getByRole('dialog')
  .getByRole('button', { name: /^Завершить$/ })
  .click();
await page
  .getByText(/рекорд/i)
  .first()
  .waitFor({ timeout: 15_000 });
await shot(page, '09-summary-records', { settleMs: 2500 });
await page.keyboard.press('Escape');

await open(page, '/history');
await shot(page, '10-history');
// A full seeded workout reads better than the one-set session finished above.
await page
  .locator('a[href^="/history/"]:not([href="/history/new"])')
  .filter({ hasText: /\d{2} подход/ })
  .first()
  .click();
await page.waitForURL(/\/history\/[0-9a-f]{24}$/);
await shot(page, '11-session-detail');

await open(page, '/progress');
await shot(page, '12-progress', { settleMs: 1500 });

await open(page, '/profile');
await shot(page, '13-profile');
await desktop.close();

// ---------- tools ----------
const tools = await browser.newContext({ ...DESKTOP, locale: 'ru-RU', timezoneId: 'Europe/Moscow' });
const tool = await tools.newPage();

if (!only || only.has('14-apollo-sandbox')) {
  await tool.goto(GATEWAY);
  const sandbox = tool.frameLocator('iframe').first();
  const editor = sandbox.locator('.monaco-editor >> visible=true').first();
  await editor.waitFor({ timeout: 60_000 });
  await editor.click();
  await tool.keyboard.press('Control+A');
  await tool.keyboard.press('Delete');
  // A synthetic paste keeps the text as is: typing would trigger Monaco's auto-closing and auto-indent.
  const query = [
    'query ChestBarbell {',
    '  exercises(filter: { muscleGroup: CHEST, equipment: BARBELL }) {',
    '    id',
    '    name',
    '    muscleGroup',
    '    equipment',
    '    type',
    '  }',
    '}',
  ].join('\n');
  await editor.locator('textarea').evaluate((textarea, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    textarea.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, query);
  await sandbox
    .getByRole('button', { name: /ChestBarbell/ })
    .first()
    .click();
  await sandbox.getByText('"exercises"').first().waitFor({ timeout: 30_000 });
  await shot(tool, '14-apollo-sandbox', { settleMs: 1500 });
}

if (!only || only.has('15-rabbitmq-queue')) {
  await tool.goto(`${RABBIT}/#/queues/%2F/stats.workout-events`);
  await tool.locator('input[name="username"]').fill(process.env.RABBITMQ_USER ?? '');
  await tool.locator('input[name="password"]').fill(process.env.RABBITMQ_PASSWORD ?? '');
  await tool.locator('input[type="submit"], button[type="submit"]').first().click();
  await tool.getByText('stats.workout-events').first().waitFor();
  await shot(tool, '15-rabbitmq-queue', { settleMs: 2000 });
}

if (!only || only.has('16-jenkins-stage-view')) {
  await tool.goto(`${JENKINS}/login`);
  await tool.locator('input[name="j_username"]').fill(process.env.JENKINS_ADMIN_USER ?? '');
  await tool.locator('input[name="j_password"]').fill(process.env.JENKINS_ADMIN_PASSWORD ?? '');
  await tool.locator('button[type="submit"], input[type="submit"]').first().click();
  await tool.waitForLoadState('networkidle');
  await tool.goto(`${JENKINS}/job/ironpath/`);
  await shot(tool, '16-jenkins-stage-view', { settleMs: 2500 });
}

await browser.close();
console.log(`${taken.length} screenshots in ${OUT}`);
