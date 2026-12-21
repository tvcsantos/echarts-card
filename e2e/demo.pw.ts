import { expect, Page, test } from '@playwright/test';
import fs from 'fs';
import path from 'node:path';

// The demo dashboard (demo/) with the built card, as the documentation publishes it: its simulated Home Assistant has to
// answer whatever the card asks, or the charts stay empty.

const ROOT = path.join(__dirname, '..');
const BUNDLE = process.env.BUNDLE ?? path.join(ROOT, 'dist', 'echarts-card.js');
const HOUR = 3600 * 1000;
const VIEWS = ['home', 'chart-types', 'features', 'layouts'];
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.yaml': 'text/yaml',
};

/** Opens a view of the demo, its files read from the disk, and gives the errors of the page from then on */
async function openDemo(page: Page, view: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.clock.install({ time: new Date('2026-06-15T12:02:00Z') });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    let file = path.join(ROOT, url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname);
    if (url.pathname === '/demo/echarts-card.js') file = BUNDLE;
    // No network: js-yaml is the one ESLint installs, and the fonts and icons don't matter here
    if (url.hostname === 'cdn.jsdelivr.net') {
      if (!url.pathname.includes('/js-yaml')) return route.fulfill({ contentType: 'text/css', body: '' });
      file = path.join(ROOT, 'node_modules', 'js-yaml', 'dist', 'js-yaml.mjs');
    }
    if (!fs.existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: TYPES[path.extname(file)], body: fs.readFileSync(file) });
  });
  await page.goto(`http://demo.test/demo/#${view}`);
  return errors;
}

/** The charts of the page that are still empty: loading, without a value, or with a state missing in the header */
const emptyCharts = (page: Page) =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll('echarts-ha-card')] as any[];
    if (!cards.length) return ['no card yet'];
    // Not the bars that only have a range selector
    const charts = cards.filter((card) => !card.shadowRoot.querySelector('ha-card.range-bar'));
    const hasValue = (item: any) => {
      const value = item?.value ?? item;
      return Array.isArray(value) ? typeof value[1] === 'number' : typeof value === 'number';
    };
    return charts
      .filter((card) => {
        const series = card._chart?.getOption()?.series ?? [];
        const drawn = series.some((serie: any) => (serie.data ?? []).some(hasValue));
        return !card._dataLoaded || !drawn || card.shadowRoot.textContent.includes('N/A');
      })
      .map((card) => card._config.header?.title ?? card._config.series[0]?.entity);
  });

/** The last value that the chart with this title received: its time and the value */
const lastPoint = (page: Page, title: string) =>
  page.evaluate((title) => {
    const cards = [...document.querySelectorAll('echarts-ha-card')] as any[];
    const { history } = cards.find((card) => card._config.header?.title === title)._graphs[0];
    return history[history.length - 1] as [number, number];
  }, title);

// High enough for every card: those that aren't on the screen wait to load
test.use({ viewport: { width: 1280, height: 8000 } });

for (const view of VIEWS) {
  test(`every chart of the ${view} view has data`, async ({ page }) => {
    const errors = await openDemo(page, view);
    await expect.poll(() => emptyCharts(page), { timeout: 15000 }).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the charts follow the sensors: their new states, and their new statistics', async ({ page }) => {
  const errors = await openDemo(page, 'home');
  await expect.poll(() => emptyCharts(page), { timeout: 15000 }).toEqual([]);
  const [powerAt] = await lastPoint(page, 'Power');
  const [, energyToday] = await lastPoint(page, 'Energy');
  await page.clock.fastForward('01:05:00');
  // Power is drawn from the states. Energy is drawn from the statistics, by day: one more hour adds to today's
  await expect.poll(async () => (await lastPoint(page, 'Power'))[0]).toBeGreaterThanOrEqual(powerAt + HOUR);
  await expect.poll(async () => (await lastPoint(page, 'Energy'))[1]).toBeGreaterThan(energyToday);
  expect(await emptyCharts(page)).toEqual([]);
  expect(errors).toEqual([]);
});
