import { expect, Page, test } from '@playwright/test';
import { mountCard, openHarness } from './harness';

// The column under the pointer, as each browser draws it: ECharts brightens it with its fill color, which Safari
// draws too (it ignores CSS filter functions on SVG shapes, upstream #1329), and keeps a low column whole.
// ECharts' highlight lifts the color less than upstream's brightness(1.25): about 10%

const VALUES = [5, 0, 3, 0.02, 4];

async function mountColumns(page: Page, stroke_width?: number) {
  await openHarness(page);
  const data_generator = `return ${JSON.stringify(VALUES)}.map((v, i) => [start.getTime() + (i + 1) * 2 * 3600 * 1000, v]);`;
  await mountCard(
    page,
    { graph_span: '12h', series: [{ entity: 'sensor.temperature', type: 'column', color: '#6464c8', stroke_width, data_generator }] },
    { kind: 'masonry', width: 500 },
  );
}

/** The picture of column `j`, with and without the pointer over it: its color, and how many pixels are colored */
async function hoverColumn(page: Page, j: number) {
  const { box, middle } = await page.evaluate((j) => {
    const card = document.querySelector('echarts-ha-card') as any;
    const chart = card._chart;
    // ECharts' layout of the column, in the chart's pixels
    const layout = chart.getModel().getSeriesByIndex(0).getData().getItemLayout(j);
    const svg = card.shadowRoot.querySelector('#graph svg').getBoundingClientRect();
    const top = Math.min(layout.y, layout.y + layout.height);
    return {
      box: { x: svg.x + layout.x, y: svg.y + top, width: layout.width, height: Math.abs(layout.height) },
      middle: svg.y + svg.height / 2,
    };
  }, j);
  const clip = { x: Math.floor(box.x) - 4, y: Math.floor(box.y) - 4, width: Math.ceil(box.width) + 8, height: Math.ceil(box.height) + 8 };
  const look = async () => {
    const png = (await page.screenshot({ clip })).toString('base64');
    return page.evaluate(async (png) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      const { data } = ctx.getImageData(0, 0, image.width, image.height);
      let colored = 0;
      for (let k = 0; k < data.length; k += 4) {
        const rgb = [data[k], data[k + 1], data[k + 2]];
        if (Math.max(...rgb) - Math.min(...rgb) > 40) colored++;
      }
      // A quarter into the column: the axis pointer is over its middle
      const [r, g, b] = ctx.getImageData(Math.round(image.width / 4), Math.round(image.height / 2), 1, 1).data;
      return { colored, brightness: r + g + b };
    }, png);
  };
  const before = await look();
  await page.mouse.move(box.x + box.width / 2, middle);
  // Only the column is looked at, not the tooltip over it
  const hideTooltip = () =>
    page.evaluate(() => {
      const graph = (document.querySelector('echarts-ha-card') as any).shadowRoot.querySelector('#graph') as HTMLElement;
      graph.querySelectorAll<HTMLElement>(':scope > div > div').forEach((e) => (e.style.visibility = 'hidden'));
    });
  // The tooltip shows, then ECharts' highlight has faded in
  await expect
    .poll(() =>
      page.evaluate(() => {
        const graph = (document.querySelector('echarts-ha-card') as any).shadowRoot.querySelector('#graph') as HTMLElement;
        return [...graph.querySelectorAll<HTMLElement>(':scope > div > div')].some((e) => getComputedStyle(e).display !== 'none' && e.textContent!.trim());
      }),
    )
    .toBe(true);
  await page.waitForTimeout(500);
  await hideTooltip();
  return { before, hovered: await look() };
}

test('the column under the pointer is brighter', async ({ page }) => {
  await mountColumns(page);
  const { before, hovered } = await hoverColumn(page, VALUES.indexOf(5));
  expect(hovered.brightness).toBeGreaterThan(before.brightness * 1.05);
});

// A low column stays whole: ECharts draws no outline on a column (stroke_width is for lines), and one at 0 has no height
test('a low column stays whole under the pointer', async ({ page }) => {
  await mountColumns(page, 2);
  const { before, hovered } = await hoverColumn(page, VALUES.indexOf(0.02));
  // A line across the column at least
  expect(before.colored).toBeGreaterThan(30);
  expect(hovered.colored).toBeGreaterThanOrEqual(before.colored * 0.95);
});
