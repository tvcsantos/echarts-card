import { expect, Page, test } from '@playwright/test';
import { mountCard, openHarness } from './harness';

// What the card does once it is drawn: it follows the states, its range selector, its actions, and survives failed loads.
// The harness stops the clock at 2026-06-15 12:00 UTC; timers run as usual.

const HOUR = 3600 * 1000;
const NOW = Date.parse('2026-06-15T12:00:00Z');
const MASONRY = { kind: 'masonry', width: 500 } as const;
// No browser cache, where the other tests would leave their data
const FAST = { graph_span: '24h', cache: false };
const SENSOR = { entity: 'sensor.temperature' };
const NAVIGATION = { range_selector: { presets: ['last_24h'], navigation: true } };

/**
 * Home Assistant's history: a value every hour. `down`: the entities whose requests fail. `loads`: the entities whose
 * data a card loaded, in order, from the history or from the live feed it already follows.
 */
async function fakeHistory(page: Page) {
  await page.evaluate((HOUR) => {
    const w = window as any;
    w.loads = [];
    w.down = [];
    const card = document.createElement('echarts-ha-card') as any;
    card.setConfig({ type: 'custom:echarts-ha-card', series: [{ entity: 'sensor.temperature' }] });
    const series = card._graphs[0].constructor.prototype;
    const load = series._updateHistory;
    series._updateHistory = function (...args: unknown[]) {
      w.loads.push(this._entityID);
      return load.apply(this, args);
    };
    // Quick updates: a card leaves 1.5 seconds between two. `steady`: as it does
    const { setTimeout } = window;
    w.setTimeout = (run: () => void, time?: number) => setTimeout(run, time === 1500 && !w.steady ? 50 : time);
    w.testHass.callApi = async (_method: string, url: string) => {
      const entity = url.match(/filter_entity_id=([^&]+)/)![1];
      if (w.down.includes(entity)) throw new Error('connection lost');
      const start = new Date(decodeURIComponent(url.match(/period\/([^?]+)/)![1])).getTime();
      const end = new Date(decodeURIComponent(url.match(/end_time=([^&]+)/)![1])).getTime();
      const rows = [];
      for (let t = start; t <= end; t += HOUR) {
        const at = new Date(t).toISOString();
        rows.push({ entity_id: entity, state: String((t / HOUR) % 24), attributes: {}, last_changed: at, last_updated: at });
      }
      return [rows];
    };
  }, HOUR);
}

/** Entities change state, as Home Assistant tells its cards, then the live feed of their history */
const setStates = (page: Page, value: string, ...entities: string[]) =>
  page.evaluate(
    ({ value, entities }) => {
      const w = window as any;
      const changed = entities.map((entity) => [entity, { ...w.testHass.states[entity], state: value }]);
      w.testHass = { ...w.testHass, states: { ...w.testHass.states, ...Object.fromEntries(changed) } };
      document.querySelectorAll<any>('echarts-ha-card').forEach((card) => (card.hass = w.testHass));
      setTimeout(() =>
        w.testHass.connection.feeds.forEach(({ entity, send }: any) => {
          if (entities.includes(entity)) send({ states: { [entity]: [{ s: value, a: {}, lu: Date.now() / 1000 }] } });
        }),
      );
    },
    { value, entities },
  );
const setState = (page: Page, value: string, entity = 'sensor.temperature') => setStates(page, value, entity);

const setDown = (page: Page, ...entities: string[]) => page.evaluate((entities) => ((window as any).down = entities), entities);
const loads = (page: Page): Promise<number> => page.evaluate(() => (window as any).loads.length);
/** The last value of the first series, as drawn */
const lastDrawn = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const data = (document.querySelector('echarts-ha-card') as any)._chart.getModel().getSeriesByIndex(0).getData();
    return data.get('y', data.count() - 1);
  });
/** Time for updates that must not come */
const quiet = (page: Page) => page.waitForTimeout(400);

/** The time window the chart draws, in hours from now */
const shownWindow = (page: Page) =>
  page.evaluate(
    ([NOW, HOUR]) => {
      const card = document.querySelector('echarts-ha-card') as any;
      const now = card._chartTime(NOW);
      // None while a new one is built
      const extent: number[] = card._chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
      return extent.map((ts) => Math.round(((ts - now) / HOUR) * 10) / 10);
    },
    [NOW, HOUR],
  );

/** The colors of the lines drawn: the series', not the grid's */
const COLORS = ['#ff9800', '#3498db'];
const lineColors = (page: Page): Promise<string[]> =>
  page.locator('#graph svg path[fill="none"]').evaluateAll((paths) =>
    paths
      .filter((p) => /[LC]/.test(p.getAttribute('d') ?? ''))
      .map((p) => {
        // ECharts writes a color as it got it: `#f00` or `rgb(255,0,0)`
        const context = document.createElement('canvas').getContext('2d')!;
        context.fillStyle = p.getAttribute('stroke') ?? '#000';
        return context.fillStyle as string;
      }),
  );
/** How many series have a line drawn */
const drawnLines = async (page: Page) => (await lineColors(page)).filter((color) => COLORS.includes(color)).length;

/** Where the plot of the first of `window.cards` is */
const firstPlot = (page: Page) =>
  page.evaluate(() => {
    const card = (window as any).cards[0];
    const { x, y, width, height } = card._chart.getModel().getComponent('grid', 0).coordinateSystem.getRect();
    const graph = card.shadowRoot.querySelector('#graph').getBoundingClientRect();
    return { x: graph.x + x, y: graph.y + y, width, height };
  });

/** How many columns the cards of the page have drawn */
const drawnBars = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<any>('echarts-ha-card')]
      .flatMap((card) => card._chart?.getModel()?.getSeriesByType('bar') ?? [])
      .reduce((count, serie) => count + serie.getData().count(), 0),
  );

async function open(page: Page, config: Record<string, unknown>) {
  await openHarness(page);
  await fakeHistory(page);
  await mountCard(page, { ...FAST, ...config }, MASONRY);
}

test.describe('updates', () => {
  // #1354: Home Assistant saves the states every 5 seconds, its history doesn't have the last one before
  test('a new state is drawn right after it changed, though it is not saved yet', async ({ page }) => {
    await open(page, { series: [SENSOR], header: { show: true, show_states: true } });
    await setState(page, '99');
    const last = () => lastDrawn(page);
    await expect.poll(last).toBe(99);
    await expect(page.locator('#states__state')).toContainText('99');
  });

  test('a new state updates the chart', async ({ page }) => {
    await open(page, { series: [SENSOR] });
    const before = await loads(page);
    await setState(page, '22');
    await expect.poll(() => loads(page)).toBe(before + 1);
    // Another entity changes nothing
    await setState(page, '60', 'sensor.humidity');
    await quiet(page);
    expect(await loads(page)).toBe(before + 1);
  });

  const LEGEND = { layout: 'classic' };
  const legend = (page: Page) => page.locator('#legend');

  const COLUMN = { ...SENSOR, type: 'column' };
  for (const [name, series] of Object.entries({
    line: SENSOR,
    column: COLUMN,
    'column with a color_threshold': { ...COLUMN, color_threshold: [{ value: 0, color: 'red' }] },
    'line with the value before now in the legend': { ...SENSOR, show: { legend_value: 'before_now' } },
  })) {
    test(`an update draws the chart once: ${name}`, async ({ page }) => {
      await open(page, { ...LEGEND, series: [series] });
      const before = { legend: await legend(page).textContent(), loads: await loads(page) };
      await page.evaluate(() => {
        const w = window as any;
        const chart = document.querySelector<any>('echarts-ha-card')!._chart;
        const setOption = chart.setOption;
        w.draws = 0;
        chart.setOption = function (...args: unknown[]) {
          w.draws++;
          return setOption.apply(this, args);
        };
      });
      await setState(page, '22');
      await expect.poll(() => loads(page)).toBe(before.loads + 1);
      await quiet(page);
      expect(await page.evaluate(() => (window as any).draws)).toBe(1);
      expect(await legend(page).textContent()).not.toBe(before.legend);
    });
  }

  test('the legend follows the state when the data is the same', async ({ page }) => {
    await open(page, { ...LEGEND, series: [{ ...SENSOR, show: { legend_value: 'raw' } }] });
    await expect(legend(page)).toContainText('21.4');
    // The data is the same as the last update's from the second one on
    for (const state of ['22', '23', '24']) {
      await setState(page, state);
      await expect(legend(page)).toContainText(state);
    }
  });

  test('statistics are loaded again when Home Assistant has new ones, not with the states', async ({ page }) => {
    await openHarness(page);
    await page.evaluate(
      ([NOW, HOUR]) => {
        const w = window as any;
        w.asked = 0;
        // The last hour has none yet
        w.known = NOW - HOUR;
        w.testHass.callWS = async (msg: any) => {
          if (msg.type !== 'recorder/statistics_during_period') return [];
          w.asked++;
          const rows = [];
          for (let start = Math.ceil(Date.parse(msg.start_time) / HOUR) * HOUR; start < w.known; start += HOUR)
            rows.push({ start, end: start + HOUR, mean: (start / HOUR) % 24, min: 0, max: 24, sum: null, state: null, change: null });
          return { [msg.statistic_ids[0]]: rows };
        };
      },
      [NOW, HOUR],
    );
    await mountCard(page, { ...FAST, series: [{ ...SENSOR, type: 'column', statistics: { type: 'mean', period: 'hour' } }] }, MASONRY);
    const asked = () => page.evaluate(() => (window as any).asked);
    const fire = (event: string) => page.evaluate((event) => (window as any).testHass.connection.events[event](), event);
    const lastValue = () => lastDrawn(page);
    const before = await asked();
    expect(await lastValue()).not.toBe(11);
    await setState(page, '22');
    await quiet(page);
    expect(await asked()).toBe(before);
    await page.evaluate((NOW) => ((window as any).known = NOW), NOW);
    await fire('recorder_hourly_statistics_generated');
    await expect.poll(lastValue).toBe(11);
    expect(await asked()).toBe(before + 1);
  });

  test('with update_interval, the data follows the interval, not the states', async ({ page }) => {
    await open(page, { update_interval: '300ms', series: [SENSOR] });
    const before = await loads(page);
    await expect.poll(() => loads(page)).toBeGreaterThan(before + 1);
  });

  test('an entity that was missing is drawn once it is there', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    await page.evaluate(() => {
      const w = window as any;
      w.temperature = w.testHass.states['sensor.temperature'];
      delete w.testHass.states['sensor.temperature'];
    });
    await mountCard(page, { ...FAST, series: [SENSOR] }, MASONRY);
    await expect(page.locator('#graph svg')).toHaveCount(0);
    await page.evaluate(() => ((window as any).testHass.states['sensor.temperature'] = (window as any).temperature));
    await setState(page, '20');
    await expect.poll(() => drawnLines(page)).toBe(1);
  });
});

const COUNT = 10;
/** A page higher than the screen: cards in a column, `sensor.s0` at the top. `held`: the entities whose history doesn't come until `release`. `limit`: with the 3 seconds a card holds the others back at most */
async function openPage(page: Page, { held = [] as string[], configs = {} as Record<number, object>, missing = [] as string[], down = [] as string[], limit = false } = {}) {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await openHarness(page);
  await fakeHistory(page);
  await page.evaluate(
    ({ held, configs, missing, down, limit, FAST, COUNT }) => {
      const w = window as any;
      const { setTimeout } = window;
      if (!limit) w.setTimeout = (run: () => void, time?: number) => (time === 3000 ? 0 : setTimeout(run, time));
      const { callApi, states } = w.testHass;
      w.held = held;
      w.down = down;
      w.testHass.callApi = async (method: string, url: string) => {
        const answer = await callApi(method, url);
        while (w.held.some((entity: string) => url.includes(`${entity}&`))) await new Promise((resolve) => setTimeout(resolve, 20));
        return answer;
      };
      w.cards = Array.from({ length: COUNT }, (_, i) => {
        const entity = `sensor.s${i}`;
        if (!missing.includes(entity)) states[entity] = { ...states['sensor.temperature'], entity_id: entity };
        const card = document.createElement('echarts-ha-card') as any;
        card.setConfig({
          type: 'custom:echarts-ha-card',
          ...FAST,
          echarts_config: { animation: false },
          series: [{ entity }],
          ...(configs as any)[i],
        });
        card.hass = w.testHass;
        return card;
      });
      const column = document.createElement('div');
      column.style.width = '500px';
      column.append(...w.cards);
      document.getElementById('root')!.append(column);
    },
    { held, configs, missing, down, limit, FAST, COUNT },
  );
}
/** The entities whose data was loaded, in order */
const asked = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).loads.map((id: string) => id.replace('sensor.', '')));

// A dashboard draws the charts on the screen first, then the others without waiting for a scroll
test.describe('a page higher than the screen', () => {
  const release = (page: Page) => page.evaluate(() => ((window as any).held = []));
  const all = Array.from({ length: COUNT }, (_, i) => `s${i}`);
  // On a screen 1000px high, cards of some 390px: 3 are on it, the 4th starts within 300px of it, not the 5th
  const onScreen = all.slice(0, 4);

  test('its first charts are drawn before the others load, which are drawn too', async ({ page }) => {
    await openPage(page, { held: ['sensor.s1'] });
    await expect.poll(() => asked(page)).toEqual(onScreen);
    await page.waitForTimeout(1000);
    expect(await asked(page)).toEqual(onScreen);
    await release(page);
    await expect.poll(() => drawnLines(page)).toBe(COUNT);
    expect(await asked(page)).toEqual(all);
  });

  test('a chart scrolled to is drawn at once', async ({ page }) => {
    await openPage(page, { held: ['sensor.s1'] });
    await expect.poll(() => asked(page)).toEqual(onScreen);
    await page.evaluate(() => (window as any).cards[9].scrollIntoView());
    await expect.poll(async () => (await asked(page)).slice(4).sort()).toEqual(['s6', 's7', 's8', 's9']);
  });

  test('one whose data fails, or without its entity, holds nothing back', async ({ page }) => {
    await openPage(page, { missing: ['sensor.s0'], down: ['sensor.s1'] });
    await expect.poll(() => drawnLines(page), { timeout: 15000 }).toBe(COUNT - 2);
  });

  test('one whose data is very slow holds the others back for 3 seconds', async ({ page }) => {
    await openPage(page, { held: ['sensor.s1'], limit: true });
    await expect.poll(() => drawnLines(page), { timeout: 15000 }).toBe(COUNT - 1);
  });

  test('one that leaves before its turn never loads, and does when it comes back', async ({ page }) => {
    await openPage(page, { held: ['sensor.s1'] });
    await expect.poll(() => asked(page)).toEqual(onScreen);
    await page.evaluate(() => (window as any).cards[6].remove());
    await page.waitForTimeout(200);
    await release(page);
    await expect.poll(() => drawnLines(page)).toBe(COUNT - 1);
    expect(await asked(page)).not.toContain('s6');
    await page.evaluate(() => document.getElementById('root')!.append((window as any).cards[6]));
    await expect.poll(() => drawnLines(page)).toBe(COUNT);
  });

  test('a new config given before its turn is the one drawn, once', async ({ page }) => {
    await openPage(page, { held: ['sensor.s1'] });
    await expect.poll(() => asked(page)).toEqual(onScreen);
    await page.evaluate(() => {
      const card = (window as any).cards[6];
      card.setConfig({ ...card._givenConfig, series: [{ entity: 'sensor.humidity' }] });
    });
    await release(page);
    await expect.poll(() => drawnLines(page)).toBe(COUNT);
    expect((await asked(page)).sort()).toEqual([...all.filter((id) => id !== 's6'), 'humidity'].sort());
  });

  test('the cards of a sync group load with the first ones, and start with the range of the first of them', async ({ page }) => {
    const sync = { sync: { group: 'page' } };
    await openPage(page, {
      held: ['sensor.s1'],
      configs: {
        2: { ...sync, range_selector: { presets: ['last_7d', 'last_24h'], default: 'last_7d' } },
        7: { ...sync, range_selector: { presets: ['last_7d', 'last_24h'], default: 'last_24h' } },
      },
    });
    await expect.poll(async () => [...new Set(await asked(page))].sort()).toEqual([...onScreen, 's7']);
    const preset = (card: number) => page.evaluate((card) => (window as any).cards[card]._rangePreset, card);
    await expect.poll(() => preset(7)).toBe('last_7d');
    expect(await preset(2)).toBe('last_7d');
    // Off the screen, it follows the others
    await page.evaluate(() => (window as any).cards[2]._selectRangePreset('last_24h'));
    await expect.poll(() => preset(7)).toBe('last_24h');
    await expect
      .poll(() => page.evaluate((HOUR) => {
        const [from, to] = (window as any).cards[7]._chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
        return Math.round((to - from) / HOUR);
      }, HOUR))
      .toBe(24);
  });
});

// What isn't seen isn't updated, until it is
test.describe('a chart away from the screen', () => {
  const LAST = COUNT - 1;
  /** The page with its charts drawn, nothing left to do; the last one is away from the screen */
  const openDrawn = async (page: Page, last: object = {}, first: object = {}) => {
    await openPage(page, { configs: { 0: first, [LAST]: last } });
    await expect.poll(() => drawnLines(page)).toBe(COUNT);
    await quiet(page);
    await page.evaluate(() => ((window as any).loads.length = 0));
  };
  const scrollTo = (page: Page, card: number) => page.evaluate((card) => (window as any).cards[card].scrollIntoView(), card);
  const last = `s${LAST}`;

  test('loads its new states once it is seen, the others at once', async ({ page }) => {
    await openDrawn(page);
    await setStates(page, '7', 'sensor.s0', `sensor.${last}`);
    await expect.poll(() => asked(page)).toEqual(['s0']);
    await setStates(page, '8', `sensor.${last}`);
    await quiet(page);
    expect(await asked(page)).toEqual(['s0']);
    await scrollTo(page, LAST);
    await expect.poll(() => asked(page)).toEqual(['s0', last]);
    await quiet(page);
    // Then as usual
    await setStates(page, '9', `sensor.${last}`);
    await expect.poll(() => asked(page)).toEqual(['s0', last, last]);
  });

  // Scrolled past, it loads nothing either: see near-screen.test.ts, as that depends on the machine's speed here
  test('loads nothing when nothing changed', async ({ page }) => {
    await openDrawn(page);
    await scrollTo(page, LAST);
    await quiet(page);
    await scrollTo(page, 0);
    await quiet(page);
    expect(await asked(page)).toEqual([]);
  });

  test('its update_interval waits too', async ({ page }) => {
    await openDrawn(page, { update_interval: '200ms' });
    await page.waitForTimeout(700);
    expect(await asked(page)).toEqual([]);
    await scrollTo(page, LAST);
    await expect.poll(async () => (await asked(page)).length).toBeGreaterThan(2);
  });

  test('is drawn again with its `EVAL:` code once it is seen, without loading', async ({ page }) => {
    const formatter = "EVAL:(value) => 'at ' + hass.states['sensor.humidity'].state";
    await openDrawn(page, { yaxis: [{ min: 0, max: 30, echarts_config: { axisLabel: { formatter } } }] });
    const label = () => page.evaluate((LAST) => (window as any).cards[LAST].shadowRoot.querySelector('#graph svg').textContent, LAST);
    const before = await label();
    expect(before).toContain('at 58');
    await setStates(page, '61', 'sensor.humidity');
    await quiet(page);
    expect(await label()).toBe(before);
    await scrollTo(page, LAST);
    await expect.poll(label).toContain('at 61');
    expect(await asked(page)).toEqual([]);
  });

  test('that was hidden, as in a tab, loads its new states once shown', async ({ page }) => {
    await openDrawn(page);
    const show = (display: string) => page.evaluate((display) => ((window as any).cards[0].style.display = display), display);
    await show('none');
    await quiet(page);
    await setStates(page, '7', 'sensor.s0');
    await quiet(page);
    expect(await asked(page)).toEqual([]);
    await show('');
    await expect.poll(() => asked(page)).toEqual(['s0']);
  });

  test.describe('in a sync group', () => {
    const group = { sync: { group: 'away' }, range_selector: { presets: ['last_24h', 'last_7d'], navigation: true } };
    /** The times the first and the last card show, in hours from now */
    const windows = (page: Page) =>
      page.evaluate(
        ([NOW, HOUR, LAST]) =>
          [0, LAST].map((card) => {
            const { _chart, _chartTime } = (window as any).cards[card];
            const extent: number[] = _chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
            return extent.map((ts) => Math.round((ts - _chartTime.call((window as any).cards[card], NOW)) / HOUR));
          }),
        [NOW, HOUR, LAST],
      );

    test('still follows the presets, the arrows and the zoom of the others', async ({ page }) => {
      await openDrawn(page, group, group);
      // With something to catch up with
      await setStates(page, '7', `sensor.${last}`);
      await quiet(page);
      expect(await asked(page)).toEqual([]);
      await page.evaluate(() => (window as any).cards[0]._moveRange(-1));
      await expect.poll(() => windows(page)).toEqual([[-48, -24], [-48, -24]]);
      await page.evaluate(() => (window as any).cards[0]._selectRangePreset('last_7d'));
      await expect.poll(() => windows(page)).toEqual([[-168, 0], [-168, 0]]);
      await quiet(page);
      expect((await asked(page)).filter((id) => id === last)).toHaveLength(2);
      // Those loads had the new state: nothing to catch up with
      await scrollTo(page, LAST);
      await quiet(page);
      expect((await asked(page)).filter((id) => id === last)).toHaveLength(2);
    });

    test('comes back while the preset of another card loads: it shows it, then updates as usual', async ({ page }) => {
      const columns = { ...group, range_selector: { presets: ['today', 'this_year'] } };
      const serie = (entity: string) => ({ series: [{ entity, type: 'column', group_by: { func: 'avg', duration: '1h' } }] });
      await openPage(page, { configs: { 0: { ...columns, ...serie('sensor.s0') }, [LAST]: { ...columns, ...serie(`sensor.${last}`) } } });
      await expect.poll(() => page.evaluate((LAST) => (window as any).cards[LAST]._dataLoaded, LAST)).toBe(true);
      await quiet(page);
      await setStates(page, '7', `sensor.${last}`);
      await quiet(page);
      await page.evaluate((last) => ((window as any).held = [`sensor.${last}`]), last);
      await page.evaluate(() => (window as any).cards[0]._selectRangePreset('this_year'));
      await quiet(page);
      expect(await page.evaluate((LAST) => !!(window as any).cards[LAST]._swap, LAST)).toBe(true);
      await scrollTo(page, LAST);
      await quiet(page);
      await page.evaluate(() => ((window as any).held = []));
      await expect.poll(async () => (await windows(page))[1][1] - (await windows(page))[1][0]).toBeGreaterThan(300 * 24);
      await quiet(page);
      await page.evaluate(() => ((window as any).loads.length = 0));
      await setStates(page, '8', `sensor.${last}`);
      await expect.poll(() => asked(page)).toEqual([last]);
    });

    test('keeps the zoom of the group when it catches up', async ({ page }) => {
      await openDrawn(page, group, group);
      const plot = await firstPlot(page);
      const y = plot.y + plot.height / 2;
      await page.mouse.move(plot.x + plot.width * 0.4, y);
      await page.mouse.down();
      await page.mouse.move(plot.x + plot.width * 0.7, y, { steps: 8 });
      await page.mouse.up();
      await expect.poll(async () => (await windows(page))[1][1]).toBeLessThan(-3);
      const zoomed = await windows(page);
      expect(zoomed[1]).toEqual(zoomed[0]);
      await setStates(page, '7', `sensor.${last}`);
      await quiet(page);
      expect(await asked(page)).toEqual([]);
      await scrollTo(page, LAST);
      await expect.poll(() => asked(page)).toEqual([last]);
      await quiet(page);
      expect(await windows(page)).toEqual(zoomed);
      // And the first, now away, still follows it
      await page.evaluate((LAST) => (window as any).cards[LAST]._moveRange(-1), LAST);
      await expect.poll(() => windows(page)).toEqual([[-48, -24], [-48, -24]]);
    });
  });
});

// Home Assistant takes its cards out of the page and puts them back in when the number of columns changes: the screen is
// rotated, the sidebar opened. The chart must not go blank, nor load its data again.
test.describe('a card moved in the page', () => {
  const chart = (page: Page) => page.locator('#graph svg');
  /** Moves the cards (all by default) in another cell, `width` wide, with what happens meanwhile */
  const move = (page: Page, { width = 500, away = '' }: { width?: number; away?: string } = {}) =>
    page.evaluate(
      async ({ width, away }) => {
        const cards = [...document.querySelectorAll<any>('echarts-ha-card')];
        cards.forEach((card) => card.remove());
        if (away) await new Function('card', `return (async () => { ${away} })()`)(cards[0]);
        cards.forEach((card) => {
          const cell = document.createElement('div');
          cell.style.width = `${width}px`;
          cell.append(card);
          document.getElementById('root')!.append(cell);
        });
      },
      { width, away },
    );
  /** Marks the charts drawn now: one built again has no mark */
  const mark = (page: Page) => chart(page).evaluateAll((charts) => charts.forEach((svg) => ((svg as any).marked = true)));
  const marked = (page: Page) => chart(page).evaluateAll((charts) => charts.map((svg) => !!(svg as any).marked));

  test('keeps its chart and its data, and follows the next states', async ({ page }) => {
    await open(page, { series: [SENSOR] });
    await mark(page);
    const before = await loads(page);
    await move(page);
    expect(await marked(page)).toEqual([true]);
    await quiet(page);
    expect(await marked(page)).toEqual([true]);
    expect(await drawnLines(page)).toBe(1);
    expect(await loads(page)).toBe(before);
    await setState(page, '22');
    await expect.poll(() => loads(page)).toBe(before + 1);
    await quiet(page);
    expect(await drawnLines(page)).toBe(1);
    expect(await loads(page)).toBe(before + 1);
  });

  test('keeps it when it comes back some frames later', async ({ page }) => {
    await open(page, { series: [SENSOR] });
    await mark(page);
    const before = await loads(page);
    await move(page, { away: 'await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))' });
    await quiet(page);
    expect(await marked(page)).toEqual([true]);
    expect(await loads(page)).toBe(before);
  });

  test('takes the width of its new column', async ({ page }) => {
    await open(page, { series: [SENSOR] });
    const width = async () => Math.round((await chart(page).boundingBox())?.width ?? 0);
    const before = await width();
    await move(page, { width: 400 });
    await expect.poll(width).toBe(before - 100);
    expect(await drawnLines(page)).toBe(1);
  });

  test('keeps the colors of its theme when an update ends while it is out of the page', async ({ page }) => {
    await open(page, { series: [{ ...SENSOR, color: 'var(--accent-color)' }] });
    const before = await lineColors(page);
    expect(before).toContain('#ff9800');
    // Out of the page, the card has no theme to read
    await move(page, { away: "card._updating = true; await card._updateData('loaded')" });
    await expect.poll(() => lineColors(page)).toEqual(before);
    await expect(chart(page)).toHaveCount(1);
  });

  test('is drawn when it moves while its data loads', async ({ page }) => {
    // With an offset, it asks for its history at each update
    await open(page, { series: [{ ...SENSOR, offset: '-1d' }] });
    await page.evaluate(() => {
      const w = window as any;
      const callApi = w.testHass.callApi;
      w.testHass.callApi = async (...args: unknown[]) => {
        await new Promise((done) => setTimeout(done, 150));
        return callApi(...args);
      };
    });
    const before = await loads(page);
    await setState(page, '22');
    await page.waitForTimeout(100);
    await move(page);
    await expect.poll(() => loads(page)).toBe(before + 1);
    await expect.poll(() => page.evaluate(() => (document.querySelector('echarts-ha-card') as any)._updating)).toBe(false);
    expect(await drawnLines(page)).toBe(1);
  });

  test('keeps the time of its next update_interval', async ({ page }) => {
    await open(page, { update_interval: '600ms', series: [SENSOR] });
    const before = await loads(page);
    // Moved more often than the interval: it would never update if each move started it again
    for (let i = 0; i < 6; i++) {
      await move(page);
      await page.waitForTimeout(200);
    }
    expect(await loads(page)).toBeGreaterThan(before);
    expect(await loads(page)).toBeLessThan(before + 4);
  });

  test('still follows the energy date picker, once', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    await page.evaluate((NOW) => {
      const w = window as any;
      w.followers = new Set();
      w.energy = (days: number) => ({ start: new Date(NOW - days * 24 * 3600 * 1000), end: new Date(NOW) });
      w.testHass.connection._energy = {
        subscribe: (follower: (state: unknown) => void) => {
          w.followers.add(follower);
          // Not right away, like Home Assistant's collections
          setTimeout(() => follower(w.energy(1)));
          return () => w.followers.delete(follower);
        },
      };
    }, NOW);
    await mountCard(page, { ...FAST, energy_date_selection: true, series: [SENSOR] }, MASONRY);
    await mark(page);
    await move(page);
    await quiet(page);
    expect(await marked(page)).toEqual([true]);
    expect(await page.evaluate(() => (window as any).followers.size)).toBe(1);
    await page.evaluate(() => (window as any).followers.forEach((follower: any) => follower((window as any).energy(3))));
    await expect.poll(async () => (await shownWindow(page))[0]).toBe(-72);
  });

  test.describe('in a sync group', () => {
    const presets = ['last_24h', 'last_7d'];
    /** Two cards of a group, side by side */
    const openGroup = async (page: Page) => {
      await openHarness(page);
      await fakeHistory(page);
      await page.evaluate(
        ({ config, presets }) => {
          const w = window as any;
          w.cards = ['sensor.temperature', 'sensor.humidity'].map((entity) => {
            const card = document.createElement('echarts-ha-card') as any;
            card.setConfig({
              type: 'custom:echarts-ha-card',
              ...config,
              sync: { group: 'moved' },
              range_selector: { presets, navigation: true },
              echarts_config: { animation: false },
              series: [{ entity }],
            });
            card.hass = w.testHass;
            const cell = document.createElement('div');
            cell.style.width = '500px';
            cell.append(card);
            document.getElementById('root')!.append(cell);
            return card;
          });
        },
        { config: FAST, presets },
      );
      await expect.poll(() => drawnLines(page)).toBe(2);
      await quiet(page);
    };
    const windows = (page: Page) =>
      page.evaluate(
        ([NOW, HOUR]) =>
          (window as any).cards.map((card: any) => {
            const extent: number[] = card._chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
            return extent.map((ts) => Math.round((ts - card._chartTime(NOW)) / HOUR));
          }),
        [NOW, HOUR],
      );

    test('shares the hover, the zoom, the presets and the arrows as before', async ({ page }) => {
      await openGroup(page);
      await mark(page);
      const before = await loads(page);
      await move(page);
      await quiet(page);
      expect(await marked(page)).toEqual([true, true]);
      expect(await loads(page)).toBe(before);

      const plot = await firstPlot(page);
      /** How many charts show the hovered time */
      const hovered = () =>
        page.evaluate(
          () =>
            (window as any).cards.filter((card: any) => {
              const { axesInfo } = card._chart.getModel().getComponent('axisPointer').coordSysAxesInfo;
              return Object.values<any>(axesInfo).some((axis) => axis.axisPointerModel.option.status === 'show');
            }).length,
        );
      const y = plot.y + plot.height / 2;
      await page.mouse.move(plot.x + plot.width * 0.3, y);
      await page.mouse.move(plot.x + plot.width * 0.4, y, { steps: 3 });
      await expect.poll(hovered).toBe(2);

      await page.mouse.down();
      await page.mouse.move(plot.x + plot.width * 0.7, y, { steps: 8 });
      await page.mouse.up();
      await expect.poll(async () => (await windows(page))[1][1]).toBeLessThan(-3);
      const zoomed = await windows(page);
      expect(zoomed[1]).toEqual(zoomed[0]);

      // Moved while zoomed: the zoom stays
      await move(page);
      await quiet(page);
      expect(await windows(page)).toEqual(zoomed);

      await page.evaluate(() => (window as any).cards[0]._moveRange(-1));
      await expect.poll(() => windows(page)).toEqual([[-48, -24], [-48, -24]]);
      await page.evaluate(() => (window as any).cards[1]._selectRangePreset('last_7d'));
      await expect.poll(() => windows(page)).toEqual([[-168, 0], [-168, 0]]);
    });

    test('one that is gone leaves the group, and finds its range when it comes back', async ({ page }) => {
      await openGroup(page);
      await page.evaluate(() => (window as any).cards[1].remove());
      await quiet(page);
      const before = await page.evaluate(() => (window as any).loads.filter((id: string) => id === 'sensor.humidity').length);
      await page.evaluate(() => (window as any).cards[0]._selectRangePreset('last_7d'));
      await quiet(page);
      expect(await page.evaluate(() => (window as any).loads.filter((id: string) => id === 'sensor.humidity').length)).toBe(before);
      await page.evaluate(() => document.getElementById('root')!.lastElementChild!.append((window as any).cards[1]));
      await expect.poll(() => drawnLines(page)).toBe(2);
      await expect.poll(() => windows(page)).toEqual([[-168, 0], [-168, 0]]);
    });
  });

  // Nothing shows them once the card is gone: they would keep it in memory
  test('one that leaves the page for good keeps neither its timer nor its chart', async ({ page }) => {
    await open(page, { update_interval: '300ms', series: [SENSOR] });
    await page.evaluate(() => {
      const w = window as any;
      w.card = document.querySelector('echarts-ha-card');
      w.chart = w.card._chart;
    });
    const kept = () =>
      page.evaluate(() => {
        const { card, chart } = window as any;
        return [card._intervalTimeout !== undefined, card._chart !== undefined, !chart.isDisposed()];
      });
    expect(await kept()).toEqual([true, true, true]);
    await page.evaluate(() => (window as any).card.remove());
    await expect.poll(kept).toEqual([false, false, false]);
    const before = await loads(page);
    await quiet(page);
    expect(await loads(page)).toBe(before);
    // Back later, like on another view: drawn again
    await page.evaluate(() => document.getElementById('root')!.append((window as any).card));
    await expect.poll(() => drawnLines(page)).toBe(1);
  });
});

test.describe('failed loads', () => {
  test('a series that fails leaves the others drawn, and is drawn once it works', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    await setDown(page, 'sensor.humidity');
    await mountCard(page, { ...FAST, series: [SENSOR, { entity: 'sensor.humidity' }] }, MASONRY);
    expect(await drawnLines(page)).toBe(1);
    await setDown(page);
    await setState(page, '60', 'sensor.humidity');
    await expect.poll(() => drawnLines(page)).toBe(2);
  });

  test('a past period that failed to load is loaded on the next state, then left alone', async ({ page }) => {
    await open(page, { ...NAVIGATION, series: [SENSOR] });
    await setDown(page, 'sensor.temperature');
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect.poll(() => shownWindow(page)).toEqual([-48, -24]);
    await setDown(page);
    const before = await loads(page);
    await setState(page, '22');
    await expect.poll(() => loads(page)).toBe(before + 1);
    await expect.poll(() => drawnLines(page)).toBe(1);
    await setState(page, '23');
    await quiet(page);
    expect(await loads(page)).toBe(before + 1);
  });
});

test.describe('the window shown', () => {
  test('the arrows of the range selector move it', async ({ page }) => {
    await open(page, { ...NAVIGATION, series: [SENSOR] });
    expect(await shownWindow(page)).toEqual([-24, 0]);
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect.poll(() => shownWindow(page)).toEqual([-48, -24]);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => shownWindow(page)).toEqual([-24, 0]);
  });

  // Their hours are counted from the end of the window: the two series need the same one, else each column is 1px wide
  for (const past of [false, true]) {
    test(`columns compared some time after they loaded stay wide${past ? ', also in a past period' : ''}`, async ({ page }) => {
      await open(page, {
        range_selector: { presets: ['last_24h'], navigation: true, compare: true },
        series: [{ ...SENSOR, type: 'column', group_by: { func: 'avg', duration: '1h' } }],
      });
      if (past) await page.getByRole('button', { name: 'Previous period', exact: true }).click();
      await quiet(page);
      await page.clock.setFixedTime(NOW + 9000);
      await page.getByRole('button', { name: 'Compare' }).click();
      await expect.poll(() => drawnBars(page)).toBeGreaterThan(40);
      const widths = await page.evaluate(() =>
        (document.querySelector('echarts-ha-card') as any)._chart
          .getModel()
          .getSeriesByType('bar')
          .flatMap((serie: any) => {
            const data = serie.getData();
            return Array.from({ length: data.count() }, (_, i): number => data.getItemLayout(i)?.width ?? Infinity);
          }),
      );
      expect(Math.min(...widths)).toBeGreaterThan(4);
    });
  }

  test("the arrows don't wait for the update of a new state, which still comes afterwards", async ({ page }) => {
    await open(page, { ...NAVIGATION, series: [SENSOR] });
    await page.evaluate(() => ((window as any).steady = true));
    const before = await loads(page);
    await setState(page, '22');
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect.poll(() => shownWindow(page), { timeout: 1000 }).toEqual([-48, -24]);
    await page.waitForTimeout(2500);
    // A past window has nothing new to load
    expect(await loads(page)).toBe(before + 1);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => loads(page)).toBe(before + 2);
    await setState(page, '23');
    await page.getByRole('button', { name: 'Previous' }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(() => shownWindow(page), { timeout: 1000 }).toEqual([-24, 0]);
    // Back at now, the new state is drawn after its time
    const back = await loads(page);
    await expect.poll(() => loads(page)).toBe(back + 1);
  });

  test('a zoom stays after an update', async ({ page }) => {
    await open(page, { series: [SENSOR] });
    const plot = (await page.locator('#graph svg').boundingBox())!;
    const y = plot.y + plot.height / 2;
    await page.mouse.move(plot.x + plot.width * 0.25, y);
    await page.mouse.down();
    await page.mouse.move(plot.x + plot.width * 0.5, y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await shownWindow(page))[1]).toBeLessThan(-6);
    const zoomed = await shownWindow(page);
    const before = await loads(page);
    await setState(page, '22');
    await expect.poll(() => loads(page)).toBe(before + 1);
    await quiet(page);
    expect(await shownWindow(page)).toEqual(zoomed);
  });

  test.describe("a zoom of ECharts' own controls", () => {
    const toolbox = { toolbox: { right: 60, feature: { dataZoom: { yAxisIndex: 'none' }, restore: {} } } };
    const hours = async (page: Page) => {
      const [from, to] = await shownWindow(page);
      return to - from;
    };
    /** Clicks a button of the toolbox: zoom, back or restore */
    const press = async (page: Page, button: 0 | 1 | 2) => {
      const at = await page.evaluate((button) => {
        const card = document.querySelector('echarts-ha-card') as any;
        const view = card._chart._componentsViews.find((view: any) => view.type === 'toolbox');
        const icon = view.group.childAt(button);
        const rect = icon.getBoundingRect().clone();
        rect.applyTransform(icon.getComputedTransform());
        const graph = card.shadowRoot.querySelector('#graph').getBoundingClientRect();
        return { x: graph.x + rect.x + rect.width / 2, y: graph.y + rect.y + rect.height / 2 };
      }, button);
      await page.mouse.click(at.x, at.y);
    };
    /** Where the plot is: its left edge and width, halfway up */
    const plotOf = (page: Page) =>
      page.evaluate(() => {
        const card = document.querySelector('echarts-ha-card') as any;
        const { x, y, width, height } = card._chart.getModel().getComponent('grid', 0).coordinateSystem.getRect();
        const graph = card.shadowRoot.querySelector('#graph').getBoundingClientRect();
        return { x: graph.x + x, y: graph.y + y + height / 2, width };
      });
    /** Drags from 30% to 70% of the plot: 9.6 of the 24 hours */
    const drag = async (page: Page) => {
      const plot = await plotOf(page);
      await page.mouse.move(plot.x + plot.width * 0.3, plot.y);
      await page.mouse.down();
      await page.mouse.move(plot.x + plot.width * 0.7, plot.y, { steps: 8 });
      await page.mouse.up();
    };
    const update = async (page: Page) => {
      const before = await loads(page);
      await setState(page, '22');
      await expect.poll(() => loads(page)).toBe(before + 1);
      await quiet(page);
    };
    const openWith = async (page: Page, echarts_config: object, config: object = {}) => {
      await open(page, { ...config, series: [SENSOR], echarts_config: { animation: false, ...echarts_config } });
      await expect.poll(() => hours(page)).toBe(24);
    };

    for (const [name, config] of Object.entries({ "with the card's zoom": {}, 'without it': { zoom: false } })) {
      test(`the toolbox zooms once, stays after an update and goes back, ${name}`, async ({ page }) => {
        await openWith(page, toolbox, config);
        await press(page, 0);
        await drag(page);
        await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
        await update(page);
        expect(await hours(page)).toBeCloseTo(9.6, 0);
        await press(page, 1);
        await expect.poll(() => hours(page)).toBe(24);
        await update(page);
        expect(await hours(page)).toBe(24);
      });

      test(`the toolbox restores the whole window after an update, ${name}`, async ({ page }) => {
        await openWith(page, toolbox, config);
        await press(page, 0);
        await drag(page);
        await update(page);
        await press(page, 2);
        await expect.poll(() => hours(page)).toBe(24);
        await update(page);
        expect(await hours(page)).toBe(24);
        // It turned the zoom button off: the next drag is the card's own, if it zooms
        await drag(page);
        await quiet(page);
        expect(await hours(page)).toBeCloseTo('zoom' in config ? 24 : 9.6, 0);
        await press(page, 0);
        if (!('zoom' in config)) await page.locator('#zoom-reset').click();
        await drag(page);
        await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
      });
    }

    test("the card's own drag zooms again once the toolbox's button is off", async ({ page }) => {
      await openWith(page, toolbox);
      await press(page, 0);
      await press(page, 0);
      await drag(page);
      await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
      await page.locator('#zoom-reset').click();
      await expect.poll(() => hours(page)).toBe(24);
    });

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true });
      // As on a phone: ECharts looks for it when it loads, and only then listens to the touches
      test.beforeEach(({ page }) => page.evaluate(() => ((window as any).ontouchstart = null)));
      /** Puts a finger on the plot at 30% of its width, holds it still for `hold` ms, then drags it to 70% */
      const touchDrag = async (page: Page, hold: number) => {
        const plot = await plotOf(page);
        const touch = (type: string, share: number) =>
          page.evaluate(
            ({ type, x, y }) => {
              const svg = document.querySelector('echarts-ha-card')!.shadowRoot!.querySelector('#graph svg')!;
              // Not every browser lets a page make a TouchEvent: the card and ECharts only read these
              const finger = { identifier: 1, target: svg, clientX: x, clientY: y, pageX: x, pageY: y };
              const down = type === 'touchend' ? [] : [finger];
              const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
              svg.dispatchEvent(Object.assign(event, { touches: down, targetTouches: down, changedTouches: [finger] }));
            },
            { type, x: plot.x + plot.width * share, y: plot.y },
          );
        await touch('touchstart', 0.3);
        await page.waitForTimeout(hold);
        for (const share of [0.4, 0.5, 0.6, 0.7]) await touch('touchmove', share);
        await touch('touchend', 0.7);
      };

      test("a held finger zooms with the card's zoom", async ({ page }) => {
        await openWith(page, toolbox);
        await touchDrag(page, 700);
        await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
      });

      test('a held finger pans with the pan button on', async ({ page }) => {
        await openWith(page, {});
        await page.evaluate(
          ([NOW, HOUR]) => {
            const card = document.querySelector('echarts-ha-card') as any;
            card._zoomTo([NOW - 12 * HOUR, NOW - 6 * HOUR].map((ts) => card._chartTime(ts)));
          },
          [NOW, HOUR],
        );
        await page.locator('#zoom-pan').click();
        // Dragged right by 40% of the plot: 40% of the 6 hours earlier
        await touchDrag(page, 700);
        await expect.poll(async () => (await shownWindow(page))[0]).toBeCloseTo(-14.4, 0);
        expect(await hours(page)).toBeCloseTo(6, 1);
      });

      for (const [name, hold] of Object.entries({ 'a held finger': 700, 'a finger that moves at once': 0 }))
        test(`${name} zooms once with the toolbox's button on`, async ({ page }) => {
          await openWith(page, toolbox);
          await press(page, 0);
          await touchDrag(page, hold);
          await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
          await quiet(page);
          expect(await hours(page)).toBeCloseTo(9.6, 0);
        });
    });

    test('the zoom out button of the card resets a zoom of the toolbox', async ({ page }) => {
      await openWith(page, toolbox);
      await press(page, 0);
      await drag(page);
      await page.locator('#zoom-reset').click();
      await expect.poll(() => hours(page)).toBe(24);
    });

    test('a slider keeps its window after an update', async ({ page }) => {
      await openWith(page, { dataZoom: [{ type: 'slider' }] });
      await page.evaluate(() => {
        const chart = (document.querySelector('echarts-ha-card') as any)._chart;
        // As the slider does when it is dragged
        chart.dispatchAction({ type: 'dataZoom', dataZoomIndex: 1, start: 50, end: 100 });
      });
      expect(await hours(page)).toBe(12);
      await update(page);
      expect(await hours(page)).toBe(12);
    });

    test('is shared with the sync group, and so is its restore', async ({ page }) => {
      await openWith(page, toolbox, { sync: { group: 'own' } });
      await page.evaluate(() => {
        const w = window as any;
        const card = document.querySelector('echarts-ha-card') as any;
        const send = card._syncSend;
        w.sent = [];
        card._syncSend = (kind: string, value: any) => {
          if (kind === 'zoom') w.sent.push(value ?? null);
          return send.call(card, kind, value);
        };
      });
      await press(page, 0);
      await drag(page);
      await expect.poll(() => hours(page)).toBeCloseTo(9.6, 0);
      // Once, at the frame after the drag
      await quiet(page);
      const sent = await page.evaluate(() => (window as any).sent);
      expect(sent).toHaveLength(1);
      expect((sent[0].max - sent[0].min) / HOUR).toBeCloseTo(9.6, 0);
      await press(page, 2);
      await expect.poll(() => hours(page)).toBe(24);
      await quiet(page);
      expect((await page.evaluate(() => (window as any).sent)).slice(1)).toEqual([null]);
    });
  });

  test("the brush's selection stays after an update", async ({ page }) => {
    await open(page, {
      experimental: { brush: true },
      brush: { selection_span: '6h' },
      series: [{ ...SENSOR, show: { in_brush: true } }],
    });
    await expect.poll(() => shownWindow(page)).toEqual([-6, 0]);
    const before = await loads(page);
    await setState(page, '22');
    await expect.poll(() => loads(page)).toBe(before + 1);
    await quiet(page);
    expect(await shownWindow(page)).toEqual([-6, 0]);
  });

  // The second update took a selection kept by the first one for one the user hadn't moved
  test("the brush's selection stays where the user moved it, on every update", async ({ page }) => {
    await open(page, {
      experimental: { brush: true },
      brush: { selection_span: '6h' },
      series: [{ ...SENSOR, show: { in_brush: true } }],
    });
    await expect.poll(() => shownWindow(page)).toEqual([-6, 0]);
    // The brush is a slider in the chart: its place is that of its grid, the second one
    const { x, y, width } = await page.evaluate(() => {
      const chart = (document.querySelector('echarts-ha-card') as any)._chart;
      const box = chart.getDom().getBoundingClientRect();
      const grid = chart.getModel().getComponent('grid', 1).coordinateSystem.getRect();
      return { x: box.left + grid.x + grid.width * 0.875, y: box.top + grid.y + grid.height / 2, width: grid.width / 4 };
    });
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - width, y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await shownWindow(page))[1]).toBeLessThan(-3);
    await quiet(page);
    const moved = await shownWindow(page);
    for (const value of ['22', '23', '24']) {
      const before = await loads(page);
      await setState(page, value);
      await expect.poll(() => loads(page)).toBe(before + 1);
      await quiet(page);
      expect(await shownWindow(page)).toEqual(moved);
    }
  });

  // RomRider/apexcharts-card#1427: ApexCharts rounds the ends of an axis, which left the points on them out
  test('the labels of the min and max show at the ends of an axis with a soft min and max', async ({ page }) => {
    await open(page, {
      yaxis: [{ id: 'power', min: '~-1000', max: '~1000' }],
      series: [
        {
          entity: SENSOR.entity,
          yaxis_id: 'power',
          float_precision: 13,
          show: { extremas: true },
          data_generator: `return [-1035.3604813271018, 200, 1611.7850962149842, 0].map((y, i) => [start.getTime() + (i + 1) * 4 * 3600e3, y]);`,
        },
      ],
    });
    const labels = page.locator('echarts-ha-card svg text');
    await expect(labels.filter({ hasText: /^-1,035\.36048/ })).toHaveCount(1);
    await expect(labels.filter({ hasText: /^1,611\.78509/ })).toHaveCount(1);
  });
});

// #9 of the fork: moving the zoomed window
test.describe('panning', () => {
  /** The cards of the page, side by side, in sync group `pan` when `synced` */
  const openCards = async (page: Page, count: number, config: Record<string, unknown> = {}, synced = true) => {
    await openHarness(page);
    await fakeHistory(page);
    await page.evaluate(
      ({ config, count, synced }) => {
        const w = window as any;
        w.cards = ['sensor.temperature', 'sensor.humidity'].slice(0, count).map((entity) => {
          const card = document.createElement('echarts-ha-card') as any;
          card.setConfig({
            type: 'custom:echarts-ha-card',
            ...(synced ? { sync: { group: 'pan' } } : {}),
            ...config,
            echarts_config: { animation: false, ...((config.echarts_config as object) ?? {}) },
            series: [{ entity }],
          });
          card.hass = w.testHass;
          const cell = document.createElement('div');
          cell.style.width = '500px';
          cell.append(card);
          document.getElementById('root')!.append(cell);
          return card;
        });
      },
      { config: { ...FAST, ...config }, count, synced },
    );
    await expect.poll(() => drawnLines(page)).toBe(count);
    await quiet(page);
  };
  /** The window each card draws, in hours from now */
  const windows = (page: Page): Promise<number[][]> =>
    page.evaluate(
      ([NOW, HOUR]) =>
        (window as any).cards.map((card: any) => {
          const extent: number[] = card._chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
          return extent.map((ts) => Math.round(((ts - card._chartTime(NOW)) / HOUR) * 10) / 10);
        }),
      [NOW, HOUR],
    );
  /** Zooms the first card from `from` to `to` hours from now */
  const zoomTo = (page: Page, from: number, to: number) =>
    page.evaluate(
      ([NOW, HOUR, from, to]) => {
        const card = (window as any).cards[0];
        card._zoomTo([NOW + from * HOUR, NOW + to * HOUR].map((ts) => card._chartTime(ts)));
      },
      [NOW, HOUR, from, to],
    );
  /** Drags over the plot of the first card, between two shares of its width */
  const drag = async (page: Page, from: number, to: number) => {
    const plot = await firstPlot(page);
    const y = plot.y + plot.height / 2;
    await page.mouse.move(plot.x + plot.width * from, y);
    await page.mouse.down();
    await page.mouse.move(plot.x + plot.width * to, y, { steps: 8 });
    await page.mouse.up();
  };
  /** The windows are as expected, to a few minutes: a drag moves by whole pixels */
  const shows = (page: Page, expected: number[][]) =>
    expect
      .poll(async () => {
        const shown = await windows(page);
        return shown.every((window, i) => window.every((hours, j) => Math.abs(hours - expected[i][j]) <= 0.15)) || shown;
      })
      .toBe(true);
  const panButton = (page: Page, card = 0) =>
    page.evaluate((card) => {
      const button = (window as any).cards[card].shadowRoot.querySelector('#zoom-pan');
      return button ? button.getAttribute('aria-pressed') : null;
    }, card);
  const clickIn = (page: Page, selector: string, card = 0) =>
    page.evaluate(({ selector, card }) => (window as any).cards[card].shadowRoot.querySelector(selector).click(), { selector, card });

  test('the pan button moves the zoomed window by a drag, within the chart', async ({ page }) => {
    await openCards(page, 1, {}, false);
    expect(await panButton(page)).toBeNull();
    await zoomTo(page, -12, -6);
    await expect.poll(() => windows(page)).toEqual([[-12, -6]]);
    expect(await panButton(page)).toBe('false');
    await clickIn(page, '#zoom-pan');
    await expect.poll(() => panButton(page)).toBe('true');
    // Dragged left by a quarter of the plot: a quarter of the window later, and still zoomed as much
    await drag(page, 0.5, 0.25);
    await shows(page, [[-10.5, -4.5]]);
    // Right: earlier
    await drag(page, 0.25, 0.75);
    await shows(page, [[-13.5, -7.5]]);
    // Not past the end of the chart
    await drag(page, 0.9, 0);
    await drag(page, 0.9, 0);
    await expect.poll(() => windows(page)).toEqual([[-6, 0]]);
    await quiet(page);
    expect(await windows(page)).toEqual([[-6, 0]]);
    // Zoomed out, the button goes; it is off at the next zoom, where a drag zooms again
    await clickIn(page, '#zoom-reset');
    await expect.poll(() => windows(page)).toEqual([[-24, 0]]);
    expect(await panButton(page)).toBeNull();
    await zoomTo(page, -12, -6);
    await expect.poll(() => panButton(page)).toBe('false');
    await drag(page, 0.25, 0.75);
    const hours = async () => {
      const [[from, to]] = await windows(page);
      return to - from;
    };
    await expect.poll(hours).toBeCloseTo(3, 0);
  });

  test("the zoom buttons are in the card's language", async ({ page }) => {
    await openCards(page, 1, { locale: 'de' }, false);
    await zoomTo(page, -12, -6);
    await expect.poll(() => panButton(page)).toBe('false');
    const labels = await page.evaluate(() =>
      ['#zoom-pan', '#zoom-reset'].map((selector) => {
        const button = (window as any).cards[0].shadowRoot.querySelector(selector);
        return [button.getAttribute('aria-label'), button.title];
      }),
    );
    expect(labels).toEqual([
      ['Verschieben', 'Verschieben'],
      ['Herauszoomen', 'Herauszoomen'],
    ]);
  });

  test('Shift and the wheel, or a sideways swipe, move the zoomed window; the wheel alone does not', async ({ page }) => {
    await openCards(page, 1, {}, false);
    await zoomTo(page, -12, -6);
    await expect.poll(() => windows(page)).toEqual([[-12, -6]]);
    const plot = await firstPlot(page);
    await page.mouse.move(plot.x + plot.width / 2, plot.y + plot.height / 2);
    await page.mouse.wheel(0, plot.width / 4);
    await quiet(page);
    expect(await windows(page)).toEqual([[-12, -6]]);
    await page.keyboard.down('Shift');
    await page.mouse.wheel(0, plot.width / 4);
    await page.keyboard.up('Shift');
    await shows(page, [[-10.5, -4.5]]);
    await page.mouse.wheel(-plot.width / 2, 0);
    await shows(page, [[-13.5, -7.5]]);
  });

  test('a pan is shared with the sync group', async ({ page }) => {
    await openCards(page, 2);
    await zoomTo(page, -12, -6);
    await expect.poll(() => windows(page)).toEqual([[-12, -6], [-12, -6]]);
    await clickIn(page, '#zoom-pan');
    await drag(page, 0.5, 0.25);
    await shows(page, [[-10.5, -4.5], [-10.5, -4.5]]);
    // The other card has its own pan button, off
    expect(await panButton(page, 1)).toBe('false');
    await clickIn(page, '#zoom-reset', 1);
    await expect.poll(() => windows(page)).toEqual([[-24, 0], [-24, 0]]);
  });

  test('a slider of echarts_config is shared with the sync group', async ({ page }) => {
    await openCards(page, 2, { echarts_config: { dataZoom: [{ type: 'slider' }] } });
    await page.evaluate(() => {
      const chart = (window as any).cards[0]._chart;
      // As the slider does when it is dragged
      for (const start of [10, 20, 30, 40, 50]) {
        chart.dispatchAction({ type: 'dataZoom', dataZoomIndex: 1, start, end: start + 25 });
      }
    });
    await expect.poll(() => windows(page)).toEqual([[-12, -6], [-12, -6]]);
  });
});

test.describe('a sync group whose charts keep their own arrows', () => {
  const presets = ['this_week', 'this_month'];
  const bar = { range_selector: { presets, compare: true } };
  const chart = (entity: string) => ({ ...FAST, range_selector: { presets, navigation: true }, series: [{ entity, type: 'column' }] });

  /** Adds cards to the group. A card that keeps applying the group's range is stopped, else the page freezes. */
  const add = (page: Page, ...configs: Record<string, unknown>[]) =>
    page.evaluate((configs) => {
      const w = window as any;
      w.cards ??= [];
      configs.forEach((config) => {
        const card = document.createElement('echarts-ha-card') as any;
        card.setConfig({ type: 'custom:echarts-ha-card', sync: { group: 'test' }, ...config });
        const show = card._showRange;
        card.shown = 0;
        card._showRange = (...args: unknown[]) => ++card.shown < 20 && show.apply(card, args);
        card.hass = w.testHass;
        document.body.append(card);
        w.cards.push(card);
      });
    }, configs);
  /** How many series each card has, the compared copies included */
  const series = (page: Page) => page.evaluate(() => (window as any).cards.map((card: any) => card._config.series.length));
  const pick = (page: Page, compare: string[]) => page.evaluate((compare) => (window as any).cards[0]._pickCompare(compare), compare);

  test('they show the comparison picked on another card, once, then stop showing it', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    await add(page, bar, chart('sensor.temperature'), chart('sensor.humidity'));
    await expect.poll(() => drawnBars(page)).toBeGreaterThan(0);
    await pick(page, ['-1span']);
    await expect.poll(() => series(page)).toEqual([0, 2, 2]);
    await quiet(page);
    expect(await page.evaluate(() => (window as any).cards.map((card: any) => card.shown))).toEqual([0, 1, 1]);
    // Their own arrows and presets keep it
    await page.evaluate(() => (window as any).cards[1]._pickRange('this_month'));
    await expect.poll(() => page.evaluate(() => (window as any).cards.map((card: any) => card._rangePreset))).toEqual(Array(3).fill('this_month'));
    expect(await series(page)).toEqual([0, 2, 2]);
    await pick(page, []);
    await expect.poll(() => series(page)).toEqual([0, 1, 1]);
  });

  test('one that comes later shows it too', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    await add(page, bar, chart('sensor.temperature'));
    await pick(page, ['-1span']);
    await add(page, chart('sensor.humidity'));
    await expect.poll(() => series(page)).toEqual([0, 2, 2]);
    await quiet(page);
    expect(await page.evaluate(() => (window as any).cards[2].shown)).toBe(1);
  });

  // #1356
  test.describe('zoomed', () => {
    const [DAY, WEEK, MONTH] = [24, 7 * 24, 30 * 24];
    const moving = { range_selector: { presets, navigation: true } };
    const plain = { ...FAST, series: [{ entity: 'sensor.humidity', type: 'column' }] };
    const zoom = (page: Page) =>
      page.evaluate(
        (times) => {
          const card = (window as any).cards.find((card: any) => card._chart);
          card._zoomTo(times.map((ts) => card._chartTime(ts)));
        },
        [NOW - 6 * HOUR, NOW - 3 * HOUR],
      );
    /** How many hours each chart draws */
    const hours = (page: Page) =>
      page.evaluate(
        (HOUR) =>
          (window as any).cards
            .filter((card: any) => card._config.series.length)
            .map((card: any) => {
              const [min, max] = card._chart?.getModel()?.getComponent('xAxis', 0)?.axis.scale.getExtent() ?? [];
              return Math.round((max - min) / HOUR);
            }),
        HOUR,
      );
    /** Once nothing changes any more */
    const settled = async (page: Page, expected: number[]) => {
      await expect.poll(() => hours(page)).toEqual(expected);
      await quiet(page);
      expect(await hours(page)).toEqual(expected);
    };
    const start = async (page: Page, expected: number[], ...configs: Record<string, unknown>[]) => {
      await openHarness(page);
      await fakeHistory(page);
      await add(page, ...configs);
      await settled(page, expected);
    };

    // The range bar has no chart: its own zoom is never set
    for (const [picker, index] of [['a chart', 1], ['the range bar', 0]] as const) {
      test(`another preset picked on ${picker} resets the zoom of the group`, async ({ page }) => {
        await start(page, [WEEK, WEEK, DAY], bar, chart('sensor.temperature'), chart('sensor.temperature'), plain);
        await zoom(page);
        await settled(page, [3, 3, 3]);
        // The chart shown until the new one is loaded stays as it is
        await page.evaluate(() => {
          const w = window as any;
          const old = w.cards[2]._chart;
          const { dispatchAction } = old;
          w.reset = 0;
          old.dispatchAction = (action: { type: string }) => {
            if (action.type === 'dataZoom') w.reset++;
            return dispatchAction.call(old, action);
          };
        });
        await page.evaluate((index) => (window as any).cards[index]._pickRange('this_month'), index);
        await settled(page, [MONTH, MONTH, DAY]);
        expect(await page.evaluate(() => (window as any).reset)).toBe(0);
        // A chart without presets puts its zoom back after an update, and would send it to the others
        await setState(page, '60', 'sensor.humidity');
        await settled(page, [MONTH, MONTH, DAY]);
      });
    }

    test('the arrows of the range bar reset the zoom, also for a chart that comes later', async ({ page }) => {
      await start(page, [WEEK], moving, chart('sensor.temperature'));
      await zoom(page);
      await settled(page, [3]);
      await page.evaluate(() => (window as any).cards[0]._moveRange(-1));
      await settled(page, [WEEK]);
      await add(page, chart('sensor.humidity'));
      await settled(page, [WEEK, WEEK]);
    });

    test('other dates of the energy date picker reset the zoom of the group', async ({ page }) => {
      await openHarness(page);
      await fakeHistory(page);
      await page.evaluate(
        ([NOW, HOUR]) => {
          const w = window as any;
          const followers: ((state: unknown) => void)[] = [];
          w.energy = (days: number) => ({ start: new Date(NOW - days * 24 * HOUR), end: new Date(NOW - 1) });
          w.pickDates = (days: number) => followers.forEach((follower) => follower(w.energy(days)));
          w.testHass.connection._energy = {
            subscribe: (follower: (state: unknown) => void) => {
              followers.push(follower);
              setTimeout(() => follower(w.energy(1)));
              return () => undefined;
            },
          };
        },
        [NOW, HOUR],
      );
      const energy = (entity: string) => ({ ...FAST, energy_date_selection: true, series: [{ entity, type: 'column' }] });
      await add(page, energy('sensor.temperature'), energy('sensor.humidity'));
      await settled(page, [DAY, DAY]);
      await zoom(page);
      await settled(page, [3, 3]);
      await page.evaluate(() => (window as any).pickDates(3));
      await settled(page, [3 * DAY, 3 * DAY]);
      // The first dates of a card that comes later are not a pick
      await zoom(page);
      await settled(page, [3, 3]);
      await add(page, energy('sensor.temperature'));
      await settled(page, [3, 3, 3]);
    });

    // #1372
    const follower = (entity: string) => ({ ...FAST, sync: { group: 'test', follow: true }, series: [{ entity, type: 'column' }] });

    test('charts that follow a range bar share their zoom', async ({ page }) => {
      await start(page, [WEEK, WEEK], moving, follower('sensor.temperature'), follower('sensor.humidity'));
      await zoom(page);
      await settled(page, [3, 3]);
      await setState(page, '60', 'sensor.humidity');
      await settled(page, [3, 3]);
      // Reset on the other chart, with its button
      await page.evaluate(() => (window as any).cards[2].shadowRoot.querySelector('#zoom-reset').click());
      await settled(page, [WEEK, WEEK]);
      await zoom(page);
      await settled(page, [3, 3]);
      await page.evaluate(() => (window as any).cards[0]._pickRange('this_month'));
      await settled(page, [MONTH, MONTH]);
      await setStates(page, '61', 'sensor.temperature', 'sensor.humidity');
      await settled(page, [MONTH, MONTH]);
      await zoom(page);
      await settled(page, [3, 3]);
      await page.evaluate(() => (window as any).cards[0]._moveRange(-1));
      // The previous month has 31 days
      await settled(page, [MONTH + DAY, MONTH + DAY]);
    });

    test('a chart that follows another chart keeps its zoom to itself', async ({ page }) => {
      await start(page, [WEEK, WEEK], follower('sensor.temperature'), chart('sensor.humidity'));
      await zoom(page);
      await settled(page, [3, WEEK]);
    });

    test('a comparison keeps the zoom', async ({ page }) => {
      await start(page, [WEEK, WEEK], bar, chart('sensor.temperature'), chart('sensor.humidity'));
      await zoom(page);
      await settled(page, [3, 3]);
      await pick(page, ['-1span']);
      await expect.poll(() => series(page)).toEqual([0, 2, 2]);
      await settled(page, [3, 3]);
    });

    test('a chart that comes later gets the preset of the group and its zoom', async ({ page }) => {
      await start(page, [WEEK], bar, chart('sensor.temperature'));
      await page.evaluate(() => (window as any).cards[0]._pickRange('this_month'));
      await settled(page, [MONTH]);
      await zoom(page);
      await settled(page, [3]);
      await add(page, chart('sensor.humidity'));
      await settled(page, [3, 3]);
    });
  });
});

test.describe('actions of the header', () => {
  const header = { show: true, show_states: true };
  /** The gestures whose action the card asks Home Assistant for */
  const listen = (page: Page) =>
    page.evaluate(() => {
      const w = window as any;
      w.actions = [];
      document.addEventListener('hass-action', (ev: any) => w.actions.push(`${ev.detail.action} ${ev.detail.config.entity}`));
    });
  const actions = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).actions);

  test('a tap on a state hides its series, and shows it again', async ({ page }) => {
    await open(page, { header, series: [SENSOR, { entity: 'sensor.humidity' }] });
    const states = page.locator('#states__state');
    await states.first().click();
    await expect(states.first()).toHaveClass(/hidden/);
    await expect.poll(() => drawnLines(page)).toBe(1);
    await states.first().click();
    await expect(states.first()).not.toHaveClass(/hidden/);
    await expect.poll(() => drawnLines(page)).toBe(2);
  });

  test("a tap does the series' own action, for its entity", async ({ page }) => {
    await open(page, { header, series: [{ ...SENSOR, header_actions: { tap_action: { action: 'more-info' } } }] });
    await listen(page);
    await page.locator('#states__state').click();
    await expect.poll(() => actions(page)).toEqual(['tap sensor.temperature']);
  });

  test('a hold does its own action only', async ({ page }) => {
    const hold_action = { action: 'navigate', navigation_path: '/energy' };
    await open(page, { header, series: [{ ...SENSOR, header_actions: { hold_action } }] });
    await listen(page);
    await page.locator('#states__state').click({ delay: 700 });
    await expect.poll(() => actions(page)).toEqual(['hold sensor.temperature']);
  });

  test('disable_actions turns them off', async ({ page }) => {
    const header_actions = { tap_action: { action: 'more-info' } };
    await open(page, { header: { ...header, disable_actions: true }, series: [{ ...SENSOR, header_actions }] });
    await listen(page);
    const { x, y, width, height } = (await page.locator('#states__state').boundingBox())!;
    await page.mouse.click(x + width / 2, y + height / 2);
    await quiet(page);
    expect(await actions(page)).toEqual([]);
  });
});

test.describe('showing only one series', () => {
  const series = [SENSOR, { entity: 'sensor.humidity' }, { entity: 'sensor.temperature', name: 'Third' }];
  const items = (page: Page) => page.locator('.legend__item');
  /** Which series are shown, by their position */
  const shown = (page: Page, entries = items(page)) =>
    entries.evaluateAll((all) => all.flatMap((item, index) => (item.classList.contains('hidden') ? [] : [index])));
  const expectShown = (page: Page, expected: number[], entries = items(page)) =>
    expect.poll(() => shown(page, entries)).toEqual(expected);
  const CTRL = { modifiers: ['Control' as const] };
  const CMD = { modifiers: ['Meta' as const] };

  for (const layout of ['classic', 'minimal'])
    test(`a click with Cmd in the legend, then again, ${layout} layout`, async ({ page }) => {
      await open(page, { layout, series });
      await items(page).nth(1).click(CMD);
      await expectShown(page, [1]);
      // Under the pointer, the line has its highlight color
      await page.mouse.move(0, 0);
      await expect.poll(async () => (await lineColors(page)).filter((color) => COLORS.includes(color))).toEqual([COLORS[1]]);
      // Another one instead
      await items(page).nth(2).click(CMD);
      await expectShown(page, [2]);
      await items(page).nth(2).click(CMD);
      await expectShown(page, [0, 1, 2]);
    });

  test('a plain click still hides or shows one series, also the only one shown', async ({ page }) => {
    await open(page, { layout: 'classic', series });
    await items(page).nth(0).click(CMD);
    await expectShown(page, [0]);
    await items(page).nth(1).click();
    await expectShown(page, [0, 1]);
    await items(page).nth(1).click();
    await items(page).nth(0).click();
    await expectShown(page, []);
    // Hidden like the others, it is shown alone again, then with them
    await items(page).nth(0).click(CMD);
    await expectShown(page, [0]);
    await items(page).nth(0).click(CMD);
    await expectShown(page, [0, 1, 2]);
  });

  test('a hold, then the keyboard', async ({ page }) => {
    await open(page, { layout: 'classic', series });
    await items(page).nth(1).click({ delay: 700 });
    await expectShown(page, [1]);
    await items(page).nth(1).click({ delay: 700 });
    await expectShown(page, [0, 1, 2]);
    await items(page).nth(0).press('Enter');
    await expectShown(page, [1, 2]);
    await items(page).nth(0).press('Space');
    await expectShown(page, [0, 1, 2]);
    await items(page).nth(2).press('Control+Enter');
    await expectShown(page, [2]);
  });

  test('a finger: a long press, a tap, and one that scrolls', async ({ page }) => {
    await open(page, { layout: 'classic', series });
    const press = async (index: number, hold: number, moves = false) => {
      const touch = (type: string) =>
        items(page)
          .nth(index)
          .evaluate((item, type) => {
            // Not every browser lets a page make a TouchEvent
            const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
            const touches = type === 'touchend' ? [] : [{ clientX: 10, clientY: 10 }];
            item.dispatchEvent(Object.assign(event, { touches, ctrlKey: false, metaKey: false }));
          }, type);
      await touch('touchstart');
      if (moves) await touch('touchmove');
      await page.waitForTimeout(hold);
      await touch('touchend');
    };
    await press(1, 700);
    await expectShown(page, [1]);
    await press(1, 700);
    await expectShown(page, [0, 1, 2]);
    await press(1, 0);
    await expectShown(page, [0, 2]);
    await press(0, 700, true);
    await quiet(page);
    await expectShown(page, [0, 2]);
  });

  test('a click with Ctrl or Cmd in the header of the modern layout', async ({ page }) => {
    await open(page, { header: { show: true, show_states: true }, series });
    const states = page.locator('#states__state');
    // On a Mac, a click with Ctrl is a right click
    await states.nth(1).click(process.platform === 'darwin' ? CMD : CTRL);
    await expectShown(page, [1], states);
    await states.nth(1).click(process.platform === 'darwin' ? CMD : CTRL);
    await expectShown(page, [0, 1, 2], states);
  });
});

// Outside a section the card is as high as its chart: without room kept for it, the cards below jump once it is drawn
test.describe('before its chart is drawn, the card is already as high', () => {
  const LINE = { ...SENSOR, data_generator: 'return [[start.getTime(), 1], [end.getTime(), 2]]' };
  const DOOR = { entity: 'binary_sensor.door' };
  for (const [name, config] of Object.entries({
    line: { series: [LINE] },
    'line, classic layout': { layout: 'classic', series: [LINE] },
    'line, minimal layout': { layout: 'minimal', series: [LINE] },
    'height in pixels': { height: 250, series: [LINE] },
    'legend on two lines': { layout: 'classic', series: ['First', 'Second', 'Third', 'Fourth'].map((name) => ({ ...LINE, name: `${name} sensor of the house` })) },
    pie: { chart_type: 'pie', series: [SENSOR, { entity: 'sensor.humidity' }] },
    radialBar: { chart_type: 'radialBar', series: [SENSOR] },
    timeline: { chart_type: 'timeline', series: [DOOR, DOOR] },
    brush: { experimental: { brush: true }, series: [{ ...LINE, show: { in_brush: true } }] },
    'brush, minimal layout': { layout: 'minimal', experimental: { brush: true }, series: [{ ...LINE, show: { in_brush: true } }] },
  }))
    test(name, async ({ page }) => {
      await openHarness(page);
      for (const width of [500, 340]) {
        await mountCard(page, { ...FAST, ...config }, { kind: 'masonry', width });
        const [before, after] = await page.evaluate(async () => {
          const old = document.querySelector<any>('echarts-ha-card')!;
          const height = (card: any) => card.shadowRoot.querySelector('ha-card').getBoundingClientRect().height;
          const card = document.createElement('echarts-ha-card') as any;
          card.setConfig(old._givenConfig);
          card.hass = (window as any).testHass;
          old.parentElement!.append(card);
          await card.updateComplete;
          return [height(card), height(old)];
        });
        expect(Math.abs(after - before)).toBeLessThanOrEqual(0.5);
      }
    });
});

// #1355: Home Assistant cuts its periods at midnight, on Mondays..., wherever the chart starts and ends
test.describe('the axis of statistics columns', () => {
  /** Statistics by day or week as Home Assistant gives them, `offset` hours ahead of UTC */
  const fakeStatistics = (page: Page, offset = 0) =>
    page.evaluate(
      ([NOW, HOUR, offset]) => {
        (window as any).testHass.callWS = async (msg: any) => {
          if (msg.type !== 'recorder/statistics_during_period') return [];
          const length = { day: 24, week: 7 * 24 }[msg.period as string]! * HOUR;
          // Monday, January 5th 1970, at midnight in Home Assistant's time zone
          const origin = (4 * 24 - offset) * HOUR;
          const rows = [];
          let start = origin + Math.floor((Date.parse(msg.start_time) - origin) / length) * length;
          for (; start <= Date.parse(msg.end_time) && start < NOW; start += length)
            rows.push({ start, end: start + length, mean: 5, min: 0, max: 9, sum: 5, state: 5, change: 5 });
          return { [msg.statistic_ids[0]]: rows };
        };
      },
      [NOW, HOUR, offset],
    );
  const by = (period: string, align?: string, more = {}) => [{ ...SENSOR, type: 'column', statistics: { type: 'change', period, align }, ...more }];
  const WEEK = { graph_span: '7d', cache: false };
  const openStatistics = async (page: Page, config: Record<string, unknown>) => {
    await openHarness(page);
    await fakeStatistics(page);
    await mountCard(page, { ...WEEK, ...config }, MASONRY);
  };

  test.use({ timezoneId: 'UTC' });

  // In hours from now, Monday June 15th at 12:00. Last midnight: -12, the next one: 12
  for (const [name, config, shown] of [
    ['align: start, up to the day in progress', { series: by('day', 'start') }, [-168, -12]],
    ['align: end, from the first midnight to the next one', { series: by('day', 'end') }, [-156, 12]],
    ['align: middle, up to the noon of the last day', { span: { offset: '-6h' }, series: by('day') }, [-174, 0]],
    ['align: start, ending at midnight', { span: { end: 'day' }, series: by('day', 'start') }, [-156, -12]],
    // A day later in the week a year before: its last Monday is a Tuesday in this year
    ['with the weeks of last year', { graph_span: '28d', span: { offset: '+2d' }, series: by('week', 'start', { compare: '-1y' }) }, [-624, 12]],
    ['a line keeps the whole chart', { series: by('day', 'end', { type: 'line' }) }, [-168, 0]],
  ] as const)
    test(name, async ({ page }) => {
      await openStatistics(page, config);
      expect(await shownWindow(page)).toEqual(shown);
    });

  test('a chart shorter than a day still shows it whole', async ({ page }) => {
    await openStatistics(page, { graph_span: '6h', series: by('day', 'start') });
    const { plot, bars } = await page.evaluate(() => {
      const model = (document.querySelector('echarts-ha-card') as any)._chart.getModel();
      const data = model.getSeriesByType('bar')[0].getData();
      const bars = Array.from({ length: data.count() }, (_, i) => data.getItemLayout(i)).filter((bar) => bar?.height);
      return { plot: model.getComponent('grid', 0).coordinateSystem.getRect(), bars };
    });
    expect(bars).toHaveLength(1);
    expect(bars[0].x).toBeGreaterThan(plot.x);
    expect(bars[0].x + bars[0].width).toBeLessThan(plot.x + plot.width);
  });

  test('the brush too', async ({ page }) => {
    await openStatistics(page, { experimental: { brush: true }, brush: { selection_span: '2d' }, series: by('day', 'end', { show: { in_brush: true } }) });
    // The brush is a slider under the chart, whose ends are those of the whole axis
    const { brush, selected } = await page.evaluate(
      ([NOW, HOUR]) => {
        const card = document.querySelector('echarts-ha-card') as any;
        const hours = (range: number[]) => range.map((ts) => (ts - NOW) / HOUR);
        return { brush: hours(card._brushRange), selected: hours(card._brushWindow) };
      },
      [NOW, HOUR],
    );
    expect(brush).toEqual([-156, 12]);
    // Its selection ends with it
    expect(selected).toEqual([-36, 12]);
    expect(await shownWindow(page)).toEqual([-36, 12]);
  });

  test.describe('in another time zone', () => {
    test.use({ timezoneId: 'America/New_York' });
    test("up to the day in progress in Home Assistant's", async ({ page }) => {
      await openHarness(page);
      await fakeStatistics(page, 2);
      await page.evaluate(() => {
        const { testHass } = window as any;
        testHass.config.time_zone = 'Europe/Paris';
        testHass.locale.time_zone = 'local';
      });
      await page.clock.setFixedTime(new Date(NOW + 11 * HOUR));
      await mountCard(page, { ...WEEK, span: { end: 'day' }, series: by('day', 'start') }, MASONRY);
      // The chart ends at midnight in New York, 6:00 in Paris: the last day started at 22:00 UTC
      expect(await shownWindow(page)).toEqual([-152, 10]);
    });
  });
});

// RomRider/apexcharts-card#1412: a line of statistics also gets the periods just before and after the chart, to reach its
// edges: their values are not written on it
test.describe('the data labels of statistics', () => {
  test.use({ timezoneId: 'UTC' });

  test('leave out the value of the period before the chart, drawn on its edge', async ({ page }) => {
    await openHarness(page);
    // A day's value is its date
    await page.evaluate(
      ([NOW, HOUR]) => {
        (window as any).testHass.callWS = async (msg: any) => {
          if (msg.type !== 'recorder/statistics_during_period') return [];
          const DAY = 24 * HOUR;
          const rows = [];
          for (let start = Math.floor(Date.parse(msg.start_time) / DAY) * DAY; start <= Date.parse(msg.end_time) && start < NOW; start += DAY) {
            const value = new Date(start).getUTCDate();
            rows.push({ start, end: start + DAY, mean: value, min: value, max: value, sum: value, state: value, change: value });
          }
          return { [msg.statistic_ids[0]]: rows };
        };
      },
      [NOW, HOUR],
    );
    // From Monday June 8th to Monday June 15th at midnight: June 7th ends at its start
    const statistics = { type: 'mean', period: 'day', align: 'end' };
    const series = [{ ...SENSOR, type: 'line', statistics, show: { datalabels: true } }];
    await mountCard(page, { graph_span: '7d', cache: false, span: { end: 'day', offset: '-1d' }, series }, MASONRY);
    await expect(page.locator('#graph svg')).toHaveCount(1);
    const { labels, first } = await page.evaluate(() => {
      const card = document.querySelector('echarts-ha-card') as any;
      const model = card._chart.getModel();
      const svg = card.shadowRoot.querySelector('#graph svg');
      // The labels of the y-axis end before the plot
      const left = svg.getBoundingClientRect().x + model.getComponent('grid', 0).coordinateSystem.getRect().x - 1;
      const labels = [...svg.querySelectorAll('text')]
        .filter((text: SVGTextElement) => /^\d+$/.test(text.textContent ?? ''))
        .filter((text: SVGTextElement) => {
          const { x, width } = text.getBoundingClientRect();
          return x + width / 2 >= left;
        })
        .map((text: SVGTextElement) => text.textContent);
      const data = model.getSeriesByIndex(0).getData();
      return { labels, first: [new Date(data.getValues(0)[0]).getUTCDate(), data.getValues(0)[1]] };
    });
    // The line starts at June 7th's value, on the left edge
    expect(first).toEqual([8, 7]);
    expect(labels).toEqual(['8', '9', '10', '11', '12', '13', '14']);
  });
});

test.describe('what is drawn', () => {
  const points = (values: number[]) => `return ${JSON.stringify(values)}.map((v, i) => [start.getTime() + (i + 1) * 4 * ${HOUR}, v]);`;

  test('a line stays visible while the entity of its color_threshold is missing', async ({ page }) => {
    await open(page, { series: [{ ...SENSOR, color_threshold: [{ value: 'sensor.missing', color: 'red' }] }] });
    expect(await drawnLines(page)).toBe(1);
  });

  test('in a stacked chart, the previous period is beside the current one, at the same scale', async ({ page }) => {
    // The second column of each series: its place from left to right, and its height
    const bars = async (compare: boolean) => {
      await mountCard(
        page,
        { ...FAST, stacked: true, series: [[10, 20], [5, 8]].map((v) => ({ ...SENSOR, type: 'column', compare, data_generator: points(v) })) },
        MASONRY,
      );
      return page.evaluate(() => {
        const model = (document.querySelector('echarts-ha-card') as any)._chart.getModel();
        return (model.getSeries() as any[])
          .filter((serie) => serie.id.startsWith('main-'))
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((serie) => serie.getData().getItemLayout(1))
          .map(({ x, height }) => ({ x: Math.round(x), height: Math.round(Math.abs(height)) }));
      });
    };
    await openHarness(page);
    const alone = await bars(false);
    const compared = await bars(true);
    expect(compared.map((bar) => bar.height)).toEqual([...alone, ...alone].map((bar) => bar.height));
    expect(compared[2].x).toBeGreaterThan(compared[0].x);
  });
});

// Measured on the shapes of the SVG, not on the data given to ECharts
// A chart with a height of its own can't fill a cell: the card is as high as its content (RomRider/apexcharts-card#1383)
test.describe('a height in a section', () => {
  /** Puts a card in a section's cell of the size it asks for, as Home Assistant does: the heights of its parts */
  const heights = async (page: Page, config: Record<string, unknown>) => {
    await openHarness(page);
    const series = [{ ...SENSOR, data_generator: 'return [[start.getTime(), 1], [end.getTime(), 2]]' }];
    const full = { type: 'custom:echarts-ha-card', cache: false, header: { show: true, title: 'Height' }, series, ...config };
    await page.evaluate((config) => {
      const card = document.createElement('echarts-ha-card') as any;
      card.setConfig({ ...config, echarts_config: { animation: false } });
      card.hass = (window as any).testHass;
      card.layout = 'grid';
      const rows = config.grid_options?.rows ?? card.getGridOptions().rows;
      const cell = document.createElement('div');
      cell.style.width = '480px';
      if (typeof rows === 'number') cell.style.height = `${rows * 56 + (rows - 1) * 8}px`;
      cell.append(card);
      document.getElementById('root')!.replaceChildren(cell);
    }, full as any);
    await page.waitForFunction(() => !!(document.querySelector('echarts-ha-card') as any)?.shadowRoot.querySelector('#graph svg path'));
    const read = () =>
      page.evaluate(() => {
        const card = document.querySelector('echarts-ha-card') as any;
        const height = (e: Element) => Math.round(e.getBoundingClientRect().height);
        const bottom = (e: Element) => e.getBoundingClientRect().bottom;
        const graph = card.shadowRoot.querySelector('#graph');
        return {
          cell: height(card.parentElement),
          graph: height(graph),
          svg: height(graph.querySelector('svg')),
          cut: bottom(graph) > bottom(card.parentElement) + 0.5,
        };
      });
    await expect
      .poll(async () => {
        const { graph, svg } = await read();
        return graph - svg;
      })
      .toBe(0);
    return read();
  };

  for (const [height, pixels] of [[500, 500], ['420px', 420], ['50vh', undefined]] as const)
    test(`${height}: the chart has it, and nothing is cut off`, async ({ page }) => {
      const expected = pixels ?? (page.viewportSize()?.height ?? 0) / 2;
      const { cell, graph, cut } = await heights(page, { height });
      expect(graph).toBe(expected);
      expect(cell).toBeGreaterThan(expected);
      expect(cut).toBe(false);
    });

  test('the rows set in grid_options win: the chart fills them', async ({ page }) => {
    const { cell, graph, cut } = await heights(page, { height: 500, grid_options: { rows: 4 } });
    expect(cell).toBe(248);
    expect(graph).toBeLessThan(248);
    expect(cut).toBe(false);
  });

  test('without a height, the chart fills 6 rows', async ({ page }) => {
    const { cell, cut } = await heights(page, {});
    expect(cell).toBe(376);
    expect(cut).toBe(false);
  });
});

// RomRider/apexcharts-card#1398
test.describe('the labels of the y-axis follow the number format of the profile', () => {
  for (const [format, labels] of [
    ['decimal_comma', ['-0,50', '-0,25', '0,00', '0,25', '0,50']],
    ['none', ['-0.50', '-0.25', '0.00', '0.25', '0.50']],
  ] as const)
    test(format, async ({ page }) => {
      await openHarness(page);
      await page.evaluate((number_format) => {
        const { testHass } = window as any;
        testHass.locale = { ...testHass.locale, number_format };
      }, format);
      const series = [{ ...SENSOR, data_generator: 'return [[start.getTime(), -0.5], [end.getTime(), 0.5]]' }];
      const yaxis = [{ min: -0.5, max: 0.5, echarts_config: { interval: 0.25 } }];
      await mountCard(page, { header: { show: false }, yaxis, series }, MASONRY);
      const shown = await page.evaluate(() =>
        [...(document.querySelector('echarts-ha-card') as any).shadowRoot.querySelectorAll('#graph svg text')]
          .map((e: any) => e.textContent.trim())
          .filter((text: string) => /^-?\d+[.,]\d+$/.test(text)),
      );
      expect(shown.sort((a, b) => parseFloat(a.replace(',', '.')) - parseFloat(b.replace(',', '.')))).toEqual(labels);
    });
});

test.describe('the height of the brush', () => {
  const config = (height?: number) => ({
    header: { show: true, title: 'Brush' },
    height: 250,
    ...(height ? { brush: { height } } : {}),
    series: [
      {
        ...SENSOR,
        data_generator: `return Array.from({ length: 24 }, (_, i) => [start.getTime() + i * ${HOUR}, i % 5])`,
        show: { in_brush: true },
      },
    ],
  });
  /** The parts of the chart, from the top of its box: the plot of the main chart, the brush, and its handles */
  const parts = (page: Page) =>
    page.evaluate(() => {
      const card = document.querySelector('echarts-ha-card') as any;
      const graph = card.shadowRoot.querySelector('#graph');
      const plot = (index: number) => {
        const { y, height } = card._chart.getModel().getComponent('grid', index).coordinateSystem.getRect();
        return { top: Math.round(y), bottom: Math.round(y + height) };
      };
      const [zoom] = card._chart.getOption().dataZoom;
      const cell = card.parentElement.getBoundingClientRect();
      return {
        graph: Math.round(graph.getBoundingClientRect().height),
        main: plot(0),
        brush: plot(1),
        selection: zoom.height,
        cut: graph.getBoundingClientRect().bottom > cell.bottom + 0.5,
      };
    });

  for (const height of [60, 200, 300])
    test(`${height}px: the brush grows under a main chart that stays the same`, async ({ page }) => {
      await openHarness(page);
      await mountCard(page, config(), MASONRY);
      const before = await parts(page);
      expect(before.graph).toBe(250 + 120);
      await mountCard(page, config(height), MASONRY);
      const after = await parts(page);
      expect(after.graph).toBe(250 + height);
      expect(after.main).toEqual(before.main);
      const size = after.brush.bottom - after.brush.top;
      expect(size).toBe(before.brush.bottom - before.brush.top + height - 120);
      expect(after.selection).toBe(size);
      expect(after.brush.top).toBeGreaterThan(after.main.bottom);
    });

  test('in a section, the card asks for the rows of a higher brush, and its chart keeps some room', async ({ page }) => {
    await openHarness(page);
    // mountCard gives the card at least the rows it asks for, as Home Assistant does
    await mountCard(page, { ...config(400), height: undefined }, { kind: 'section', rows: 1, columns: 12, width: 492 });
    const { main, brush, cut } = await parts(page);
    expect(main.bottom - main.top).toBeGreaterThanOrEqual(30);
    expect(brush.bottom - brush.top).toBe(400 - 36);
    expect(cut).toBe(false);
  });
});

test.describe('the shapes drawn', () => {
  const STILL = { echarts_config: { animation: false } };

  /** Home Assistant's history: the states of each entity, with how many hours ago each one started */
  const fakeStates = (page: Page, states: Record<string, [number, string][]>) =>
    page.evaluate(
      ({ states, HOUR, NOW }) => {
        const { testHass } = window as any;
        Object.entries(states).forEach(([entity_id, changes]) => {
          testHass.states[entity_id] = { ...testHass.states['sensor.temperature'], entity_id, state: changes[changes.length - 1][1] };
        });
        testHass.callApi = async (_method: string, url: string) => {
          const entity_id = url.match(/filter_entity_id=([^&]+)/)![1];
          return [
            (states[entity_id] ?? []).map(([ago, state]) => {
              const at = new Date(NOW - ago * HOUR).toISOString();
              return { entity_id, state, attributes: {}, last_changed: at, last_updated: at };
            }),
          ];
        };
      },
      { states, HOUR, NOW },
    );

  /** The bars of a timeline: how thick they are, as a share of their row, and whether their states are written */
  const bars = (page: Page) =>
    page.evaluate((COLORS) => {
      const card = document.querySelector('echarts-ha-card') as any;
      const row = card._chart.getModel().getComponent('grid', 0).coordinateSystem.getRect().height / 2;
      const svg = card.shadowRoot.querySelector('#graph svg') as SVGElement;
      const heights = [...svg.querySelectorAll('path')]
        .filter((path) => COLORS.includes(path.getAttribute('fill') ?? ''))
        .map((path) => path.getBoundingClientRect().height);
      const texts = [...svg.querySelectorAll('text')].map((text) => text.textContent);
      return { count: heights.length, min: Math.min(...heights), max: Math.max(...heights), row, written: texts.includes('on') };
    }, COLORS);

  for (const [name, barWidth, size, written] of [
    ['70% of the row by default', undefined, (row: number) => row * 0.7, true],
    ['a percentage of the row', '50%', (row: number) => row * 0.5, true],
    ['pixels, too thin for the states', 8, () => 8, false],
    ['at most the row', 100, (row: number) => row, true],
  ] as const)
    test(`barWidth of a timeline: ${name}`, async ({ page }) => {
      await openHarness(page);
      const door = { entity: 'binary_sensor.door', show: { datalabels: true } };
      const echarts_config = { animation: false, ...(barWidth === undefined ? {} : { series: { barWidth } }) };
      await mountCard(page, { ...FAST, chart_type: 'timeline', echarts_config, series: [door, door] }, MASONRY);
      await expect.poll(async () => (await bars(page)).count).toBeGreaterThan(8);
      const drawn = await bars(page);
      expect(Math.abs(drawn.min - size(drawn.row))).toBeLessThan(0.6);
      expect(Math.abs(drawn.max - size(drawn.row))).toBeLessThan(0.6);
      expect(drawn.written).toBe(written);
    });

  // #1397: it kept its last value up to the end of the chart
  for (const [name, serie] of Object.entries({
    'without group_by': {},
    'avg, fill: last': { group_by: { func: 'avg', duration: '1h' } },
    "avg, fill: 'null'": { group_by: { func: 'avg', duration: '1h', fill: 'null' } },
    time_avg: { group_by: { func: 'time_avg', duration: '1h' } },
  }))
    test(`the line of an entity that became unavailable stops there: ${name}`, async ({ page }) => {
      await openHarness(page);
      const hours = Array.from({ length: 19 }, (_, i): [number, string] => [25 - i, String(20 + (i % 3))]);
      await fakeStates(page, { 'sensor.gone': [...hours, [6, 'unavailable']] });
      const header = { show: true, show_states: true };
      await mountCard(page, { ...FAST, ...STILL, header, series: [{ entity: 'sensor.gone', ...serie }] }, MASONRY);
      await expect.poll(() => drawnLines(page)).toBe(1);
      const end = await page.evaluate((COLORS) => {
        const card = document.querySelector('echarts-ha-card') as any;
        const graph = card.shadowRoot.querySelector('#graph');
        const line = [...graph.querySelectorAll('svg path[fill="none"]')].find((path: any) =>
          COLORS.includes(path.getAttribute('stroke')),
        ) as SVGPathElement;
        const x = line.getBoundingClientRect().right - graph.getBoundingClientRect().left;
        return card._chart.convertFromPixel({ xAxisIndex: 0 }, x) - card._chartTime(Date.now());
      }, COLORS);
      // Its last value is 7 hours ago, its last bucket starts there
      expect(Math.abs(end / HOUR + 7)).toBeLessThan(0.25);
      await expect(page.locator('#state__value')).toContainText('N/A');
    });

  // #1396: the edges were blended between their values where they change at different times
  test('a stepline band between two entities is the one along their lines', async ({ page }) => {
    await openHarness(page);
    const every = (step: number, from: number) =>
      Array.from({ length: Math.ceil(26 / step) }, (_, i): [number, string] => [25 - i * step, String(from + (i % 4))]);
    await fakeStates(page, { 'sensor.low': every(2, 18), 'sensor.high': every(3, 24) });
    const shapes = async (low: unknown, high: unknown) => {
      const lines = [
        { entity: 'sensor.low', id: 'low' },
        { entity: 'sensor.high', id: 'high' },
      ];
      const band = { type: 'rangeArea', entity: 'sensor.low', name: 'Band', range: { low, high } };
      const all_series_config = { curve: 'stepline' };
      await mountCard(page, { ...FAST, ...STILL, all_series_config, series: [...lines, band] }, MASONRY);
      await expect.poll(() => drawnLines(page)).toBe(2);
      return page.locator('#graph svg path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')));
    };
    const along = await shapes('low', 'high');
    const between = await shapes({ entity: 'sensor.low' }, { entity: 'sensor.high' });
    expect(between).toEqual(along);
  });
});

// #4: ECharts threw on a line or an area whose values are all the same, and nothing was drawn
test.describe('a color_threshold on a series of one value', () => {
  // Red at 10, the value of every series here, and only there
  const color_threshold = [
    { value: 0, color: '#00ff00' },
    { value: 10, color: '#ff0000' },
    { value: 20, color: '#0000ff' },
  ];
  const RED = '255,0,0';
  const times = `Array.from({ length: 24 }, (_, i) => start.getTime() + (i + 1) * ${HOUR})`;
  const all = (point: string) => `return ${times}.map((t) => [t, ${point}]);`;
  const FLAT = { ...SENSOR, color_threshold, data_generator: all('10') };
  const VARYING = { entity: 'sensor.humidity', color: '#3498db', data_generator: `return ${times}.map((t, i) => [t, i]);` };

  /** Mounts the card; gives the errors it logged (it catches those of a draw), and the colors of what it drew */
  async function draw(page: Page, config: Record<string, unknown>) {
    const logged: string[] = [];
    page.on('console', (message) => {
      if (message.text().startsWith('echarts-card: ')) logged.push(message.text());
    });
    await openHarness(page);
    await page.evaluate(() => ((window as any).testHass.states['sensor.temperature'].state = '10'));
    await mountCard(page, { ...FAST, ...config }, MASONRY);
    // Each shape's colors, `r,g,b`: those of its gradient, where it has one
    const shapes = await page.evaluate(() => {
      const svg = document.querySelector('echarts-ha-card')!.shadowRoot!.querySelector('#graph svg')!;
      const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const rgb = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join();
      };
      const colors = (paint: string | null) => {
        if (!paint || paint === 'none' || paint === 'transparent') return '';
        const id = paint.match(/^url\(["']?#(.+?)["']?\)$/)?.[1];
        if (!id) return rgb(paint);
        const stops = [...svg.querySelectorAll(`[id="${id}"] stop`)];
        // A see-through end would leave a part of the shape out
        const all = stops.map((stop) => (stop.getAttribute('stop-opacity') === '0' ? 'none' : rgb(stop.getAttribute('stop-color')!)));
        return [...new Set(all)].join(' ');
      };
      return [...svg.querySelectorAll('path')]
        .filter((path) => {
          const { width, height } = path.getBoundingClientRect();
          return width > 0 || height > 0;
        })
        .map((path) => ({ stroke: colors(path.getAttribute('stroke')), fill: colors(path.getAttribute('fill')) }));
    });
    const count = (part: 'stroke' | 'fill', color: string) => shapes.filter((shape) => shape[part] === color).length;
    return { logged, lines: count('stroke', RED), fills: count('fill', RED), others: count('stroke', '52,152,219') };
  }

  const line = { logged: [], lines: 1, fills: 0, others: 0 };
  const area = { ...line, fills: 1 };
  const SINGLE = { ...FLAT, data_generator: `return [[start.getTime() + 12 * ${HOUR}, 10]];` };
  const INVERTED = { ...FLAT, invert: true };
  const log = { yaxis: [{ min: 1, max: 100, echarts_config: { type: 'log' } }] };

  for (const [name, config, drawn] of [
    ['line', { series: [FLAT] }, line],
    ['line, with the experimental flag of old configs', { experimental: { color_threshold: true }, series: [FLAT] }, line],
    ['stepline', { series: [{ ...FLAT, curve: 'stepline' }] }, line],
    ['straight line', { series: [{ ...FLAT, curve: 'straight' }] }, line],
    ['inverted line', { series: [INVERTED] }, line],
    ['line on a logarithmic axis', { ...log, series: [FLAT] }, line],
    ['line next to a changing one', { series: [FLAT, VARYING] }, { ...line, others: 1 }],
    ['area', { series: [{ ...FLAT, type: 'area' }] }, area],
    ['inverted area', { series: [{ ...INVERTED, type: 'area' }] }, area],
    ['area on a logarithmic axis', { ...log, series: [{ ...FLAT, type: 'area' }] }, area],
    // The second one is drawn at 20, away from its value. From 0: on an axis from 10, the first one has no height
    ['stacked areas', { stacked: true, yaxis: [{ min: 0 }], series: [{ ...FLAT, type: 'area' }, { ...FLAT, type: 'area' }] }, { ...area, lines: 2, fills: 2 }],
    ['stacked lines', { stacked: true, series: [FLAT, FLAT] }, { ...line, lines: 2 }],
  ] as const)
    test(`${name}`, async ({ page }) => {
      expect(await draw(page, config)).toEqual(drawn);
    });

  // The card draws it up to now
  for (const [type, drawn] of [
    ['line', line],
    ['area', area],
  ] as const)
    test(`${type} of a single point`, async ({ page }) => {
      expect(await draw(page, { series: [{ ...SINGLE, type }] })).toEqual(drawn);
    });

  test('line that gets a second value, as after midnight', async ({ page }) => {
    const data_generator = `return ${times}.map((t, i) => [t, i < 23 ? 10 : Number(entity.state)]);`;
    const { logged, lines } = await draw(page, { series: [{ ...FLAT, data_generator }] });
    expect({ logged, lines }).toEqual({ logged: [], lines: 1 });
    const colors = () =>
      page.locator('#graph svg stop').evaluateAll((stops) => new Set(stops.map((stop) => stop.getAttribute('stop-color')!.replace(/ /g, ''))).size);
    expect(await colors()).toBe(1);
    await setState(page, '20');
    await expect.poll(colors).toBeGreaterThan(1);
    expect(logged).toEqual([]);
  });

  test('line of the brush', async ({ page }) => {
    const show = { in_brush: true, in_chart: false };
    const { logged, lines, others } = await draw(page, { brush: { selection_span: '12h' }, series: [VARYING, { ...FLAT, show }] });
    expect({ logged, lines, others }).toEqual({ logged: [], lines: 1, others: 1 });
  });

  test('band whose edges are the same', async ({ page }) => {
    const { logged, others } = await draw(page, { series: [{ ...FLAT, type: 'rangeArea', data_generator: all('[10, 10]') }, VARYING] });
    expect({ logged, others }).toEqual({ logged: [], others: 1 });
  });

  test('band of constant edges', async ({ page }) => {
    const { logged, others } = await draw(page, { series: [{ ...FLAT, type: 'rangeArea', data_generator: all('[5, 10]') }, VARYING] });
    expect({ logged, others }).toEqual({ logged: [], others: 1 });
  });

  // Their shapes have a color each, not a gradient: they were never affected, and must stay so
  for (const [name, config] of Object.entries({
    column: { series: [{ ...FLAT, type: 'column' }] },
    scatter: { chart_type: 'scatter', series: [FLAT] },
    pie: { chart_type: 'pie', series: [FLAT] },
    donut: { chart_type: 'donut', series: [FLAT] },
    radialBar: { chart_type: 'radialBar', series: [FLAT] },
  }))
    test(`${name}`, async ({ page }) => {
      const { logged, lines, fills } = await draw(page, config);
      expect(logged).toEqual([]);
      expect(lines + fills).toBeGreaterThan(0);
    });

  test('candlestick, drawn in its own colors', async ({ page }) => {
    const { logged, others } = await draw(page, { series: [{ ...FLAT, type: 'candlestick', data_generator: all('[10, 10, 10, 10]') }, VARYING] });
    expect({ logged, others }).toEqual({ logged: [], others: 1 });
  });
});

test.describe('arrows of the range selector', () => {
  const LAYOUTS = {
    start: { top: { start: ['navigation'], end: ['presets'] } },
    center: { top: { center: ['navigation', 'presets'] } },
    end: { top: { end: ['presets', 'navigation'] } },
    'with the states': { header: { end: ['navigation'] }, bottom: { center: ['presets'] } },
  };
  const controls = (page: Page) =>
    page.locator('.range-arrow, .range-preset').evaluateAll((all) =>
      all.map((button) => {
        const { left, top } = button.getBoundingClientRect();
        return [Math.round(left), Math.round(top)];
      }),
    );

  for (const [name, layout] of Object.entries(LAYOUTS)) {
    for (const preset of ['today', 'this_week', 'this_month', 'last_24h']) {
      test(`${name}: they stay in place from period to period (${preset})`, async ({ page }) => {
        const presets = ['today', 'this_week', 'this_month', 'last_24h'];
        await open(page, { header: { show: true, show_states: true }, range_selector: { presets, default: preset, navigation: true, layout }, series: [SENSOR] });
        const label = page.locator('.range-label');
        const move = async (arrow: 'first' | 'last') => {
          const text = await label.textContent();
          await page.locator('.range-arrow')[arrow]().click();
          await expect(label).not.toHaveText(text!);
          return (await label.textContent())!;
        };
        let before = await controls(page);
        // The weeks: room for another year only once there, then no more moves, also on the way back
        let grown = false;
        for (let i = 0; i < 30; i++) {
          const text = await move('first');
          if (preset === 'this_week' && !grown && /20\d\d/.test(text)) {
            grown = true;
            expect(await controls(page), text).not.toEqual(before);
            before = await controls(page);
          }
          expect(await controls(page), text).toEqual(before);
        }
        expect(grown).toBe(preset === 'this_week');
        for (let i = 0; i < 8; i++) {
          const text = await move('last');
          expect(await controls(page), text).toEqual(before);
        }
      });
    }
  }

  for (const [name, layout] of Object.entries({ start: LAYOUTS.start, center: LAYOUTS.center, end: LAYOUTS.end })) {
    test(`${name}: dates too long for the line go on two, beside the presets`, async ({ page }) => {
      const range_selector = { presets: ['today', 'this_week', 'this_month', 'last_24h'], default: 'last_24h', navigation: true, layout };
      await open(page, { range_selector, series: [SENSOR] });
      const before = await controls(page);
      // The arrows and the presets are centered on the same line
      const middles = await page.locator('.range-arrow, .range-preset').evaluateAll((all) =>
        all.map((button) => button.getBoundingClientRect()).map(({ top, height }) => top + height / 2),
      );
      expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(2);
      const label = page.locator('.range-label');
      for (let i = 0; i < 3; i++) {
        const text = await label.textContent();
        await page.locator('.range-arrow').first().click();
        await expect(label).not.toHaveText(text!);
        expect(await page.locator('.range-arrow').first().evaluate((arrow) => arrow.getBoundingClientRect().width)).toBe(32);
        expect(await label.evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
        expect(await controls(page)).toEqual(before);
      }
    });
  }

  test('on a phone, the presets go on another line rather than cut the text', async ({ page }) => {
    await openHarness(page);
    await fakeHistory(page);
    const range_selector = { presets: ['today', 'this_week', 'last_24h', 'last_7d'], default: 'last_24h', navigation: true };
    await mountCard(page, { ...FAST, range_selector, series: [SENSOR] }, { kind: 'masonry', width: 340 });
    const before = await controls(page);
    await page.locator('.range-arrow').first().click();
    const label = page.locator('.range-label');
    await expect(label).toContainText('–');
    expect(await label.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    expect(await controls(page)).toEqual(before);
  });

  for (const place of ['title', 'header', 'top', 'bottom']) {
    test(`on a card too narrow for the widest text, they stay in the card (${place})`, async ({ page }) => {
      await openHarness(page);
      await fakeHistory(page);
      const range_selector = { presets: ['last_24h'], navigation: true, layout: { [place]: { start: ['navigation'] } } };
      await mountCard(page, { ...FAST, header: { show: true, show_states: true, title: 'Title' }, range_selector, series: [SENSOR] }, { kind: 'masonry', width: 200 });
      const right = await page.locator('.range-arrow').last().evaluate((arrow) => arrow.getBoundingClientRect().right);
      const card = await page.locator('ha-card').evaluate((card) => card.getBoundingClientRect().right);
      expect(right).toBeLessThanOrEqual(card);
    });
  }
});

// The states' box takes back the margin around them: without states, there is none to take back
for (const mode of ['stacked', 'compact', 'table'])
  test(`the title is whole above no state: ${mode}`, async ({ page }) => {
    const series = [{ entity: 'sensor.temperature', show: { in_header: false } }];
    await open(page, { header: { show: true, show_states: true, title: 'Energy', mode }, series });
    const cut = await page.evaluate(() => {
      const root = document.querySelector('echarts-ha-card')!.shadowRoot!;
      const bottom = (selector: string) => root.querySelector(selector)!.getBoundingClientRect().bottom;
      return bottom('#header__title') - bottom('#header');
    });
    expect(cut).toBeLessThanOrEqual(0.1);
  });

// The states' box takes back the margin around them, which compact ones don't have above and below
for (const [name, header] of Object.entries({ normal: {}, small: { size: 'small' }, large: { size: 'large' }, 'with a title': { title: 'Power' } }))
  test(`a compact header shows its names whole, down to the tail of a g: ${name}`, async ({ page }) => {
    const series = [{ entity: 'sensor.temperature', name: 'Energy', data_generator: 'return [[Date.now(), 1]];' }];
    await open(page, { header: { show: true, show_states: true, mode: 'compact', ...header }, series });
    const cut = await page.evaluate(() => {
      const root = document.querySelector('echarts-ha-card')!.shadowRoot!;
      const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      return { bottom: box('#state__name').bottom - box('#header').bottom, top: box('#header').top - box('#state__name').top };
    });
    expect(cut.bottom).toBeLessThanOrEqual(0.1);
    expect(cut.top).toBeLessThanOrEqual(0.1);
  });

// In a section, the chart takes the height the states leave. They take more once their values and stats are loaded: a line
// for the stats, another for a state that doesn't fit beside the others, or they move from the side to the top.
test.describe('the chart is drawn once, at the height its states leave', () => {
  const serie = (entity: string, name: string) => ({
    entity,
    name,
    data_generator: 'return Array.from({ length: 24 }, (_, i) => [start.getTime() + i * 3600000, 1000 + i * 10.5])',
    show: { header_stats: ['min', 'avg', 'max'] },
  });
  const series = [serie('sensor.temperature', 'Temperature'), serie('sensor.humidity', 'Humidity')];
  for (const [name, width, header] of [
    ['stats under the states', 480, {}],
    ['states at the bottom, on a line more', 480, { position: 'bottom', mode: 'compact' }],
    ['states on a side, moved to the top', 480, { position: 'right', mode: 'compact' }],
    ['states on a side, moved to the top with stats under them', 360, { position: 'right' }],
  ] as const)
    test(name, async ({ page }) => {
      await openHarness(page);
      const config = { ...FAST, header: { show: true, title: 'States', ...header }, series };
      await mountCard(page, config, { kind: 'section', rows: 6, columns: 12, width });
      const heights = await page.evaluate(async () => {
        const old = document.querySelector<any>('echarts-ha-card')!;
        const card = document.createElement('echarts-ha-card') as any;
        card.setConfig(old._givenConfig);
        card.hass = (window as any).testHass;
        card.layout = 'grid';
        const cell = old.parentElement!;
        old.remove();
        cell.append(card);
        const height = (selector: string) => Math.round(card.shadowRoot.querySelector(selector)?.getBoundingClientRect().height ?? 0);
        // Each height seen once the data is drawn.
        const seen = new Set<string>();
        while (!card._drawn) await new Promise((resolve) => requestAnimationFrame(resolve));
        for (const start = performance.now(); performance.now() - start < 600; ) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
          seen.add(`${height('#graph svg')} of ${height('#graph')}`);
        }
        return [...seen];
      });
      const room = heights[0].split(' of ')[1];
      expect(heights).toEqual([`${room} of ${room}`]);
    });
});

// RomRider/apexcharts-card#1405
test.describe('a data_action', () => {
  /** Home Assistant's answer to the actions: a forecast for sensor.temperature, an error for the others */
  const answer = (page: Page) =>
    page.evaluate((HOUR) => {
      const { testHass } = window as any;
      testHass.services = { weather: { get_forecasts: { target: {} } } };
      testHass.calls = [];
      testHass.callWS = async (msg: any) => {
        if (msg.type !== 'call_service') return [];
        testHass.calls.push(msg);
        if (msg.service !== 'get_forecasts') throw { code: 'service_not_found', message: `Service ${msg.domain}.${msg.service} not found.` };
        const now = Date.now();
        return { response: { [msg.target.entity_id]: { forecast: [now - HOUR, now].map((t, i) => ({ t, v: 3 + 2 * i })) } } };
      };
    }, HOUR);
  const forecast = { action: 'weather.get_forecasts' };
  const fromResponse = 'return response[entity.entity_id].forecast.map((p) => [p.t, p.v]);';
  const shown = (page: Page) =>
    page.evaluate(() => {
      const root = (document.querySelector('echarts-ha-card') as any).shadowRoot;
      return {
        alerts: [...root.querySelectorAll('ha-alert')].map((e: any) => e.textContent.trim()),
        states: [...root.querySelectorAll('#header__states #state__value')].map((e: any) => e.textContent.replace(/\s+/g, ' ').trim()),
      };
    });

  test("gives the action's answer to the data_generator, once for the series that ask for the same", async ({ page }) => {
    await openHarness(page);
    await answer(page);
    const series = [
      { ...SENSOR, data_action: forecast, data_generator: fromResponse },
      { ...SENSOR, name: 'Again', data_action: forecast, data_generator: fromResponse },
    ];
    await mountCard(page, { ...FAST, header: { show: true, show_states: true }, series }, MASONRY);
    await expect.poll(async () => (await shown(page)).states).toEqual(['5 °C', '5 °C']);
    const calls = await page.evaluate(() => (window as any).testHass.calls);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ domain: 'weather', service: 'get_forecasts', target: { entity_id: 'sensor.temperature' }, return_response: true });
    expect((await shown(page)).alerts).toEqual([]);
  });

  test("shows Home Assistant's message above the chart when it fails, and draws the other series", async ({ page }) => {
    await openHarness(page);
    await answer(page);
    const series = [
      { ...SENSOR, data_action: forecast, data_generator: fromResponse },
      { entity: 'sensor.humidity', data_action: { action: 'weather.nope' }, data_generator: 'return [];' },
    ];
    await mountCard(page, { ...FAST, header: { show: true, show_states: true }, series }, MASONRY);
    await expect.poll(async () => (await shown(page)).alerts).toEqual(['data_action weather.nope: Service weather.nope not found.']);
    expect((await shown(page)).states[0]).toBe('5 °C');
  });
});

// RomRider/apexcharts-card#1407
test.describe('a state_map that names numbers', () => {
  const modes = { 0: { label: 'Idle' }, 1: { label: 'Heating' }, 2: { label: 'Boost' } };
  const axisLabels = (page: Page) =>
    page.evaluate(() =>
      [...(document.querySelector('echarts-ha-card') as any).shadowRoot.querySelectorAll('#graph svg text')]
        .map((e: any) => e.textContent.trim())
        .filter((text: string) => text && !/:|Jun/.test(text)),
    );
  const mount = (page: Page, values: number[]) =>
    mountCard(
      page,
      {
        ...FAST,
        header: { show: true, show_states: true },
        series: [{ ...SENSOR, curve: 'stepline', state_map: modes, data_generator: `return ${JSON.stringify(values)}.map((v, i) => [start.getTime() + i * ${2 * HOUR}, v]);` }],
      },
      MASONRY,
    );

  test('the y-axis only shows the names when every number drawn has one, and the header the name', async ({ page }) => {
    await openHarness(page);
    await mount(page, [0, 1, 2, 1]);
    expect(await axisLabels(page)).toEqual(['Idle', 'Heating', 'Boost']);
    await expect(page.locator('#state__value')).toHaveText('Heating');
  });

  test('a number without a name stays a number, on the y-axis and in the header', async ({ page }) => {
    await openHarness(page);
    await mount(page, [0, 1, 2, 3]);
    expect(await axisLabels(page)).toEqual(['Idle', '0.5', 'Heating', '1.5', 'Boost', '2.5', '3.0']);
    await expect(page.locator('#state__value')).toHaveText(/^\s*3\s*°C\s*$/);
  });
});

// RomRider/apexcharts-card#1411
test.describe('the previous periods of a series', () => {
  test('fade with a theme colour, from the opacity of the series', async ({ page }) => {
    await openHarness(page);
    const series = [{ ...SENSOR, color: 'var(--accent-color)', opacity: 0.5, compare: 2 }];
    await mountCard(page, { ...FAST, header: { show: false }, series }, MASONRY);
    const lines = await page.evaluate(() =>
      (document.querySelector('echarts-ha-card') as any)._chart
        .getOption()
        .series.filter((s: any) => s.id?.startsWith('main-'))
        .map((s: any) => Math.round(s.lineStyle.opacity * 100) / 100),
    );
    expect(lines).toEqual([0.5, 0.4, 0.3]);
  });
});

// RomRider/apexcharts-card#1416
test.describe('category charts', () => {
  const ROOMS = [
    { entity: 'sensor.humidity', name: 'Kitchen' },
    { entity: 'sensor.temperature', name: 'Bedroom' },
    { entity: 'sensor.humidity', name: 'Office', transform: 'return x / 2;' },
  ];
  const levels = { name: 'Levels', entities: ROOMS };
  const tooltip = (page: Page) => page.locator('#graph > div').last();
  /** The boxes on the page of what the chart draws in each slot: a column, a point of a radar, a slice, a stage, a tile */
  const shapes = (page: Page) =>
    page.evaluate(() => {
      const card = document.querySelector('echarts-ha-card') as any;
      const svg = card.shadowRoot.querySelector('#graph svg').getBoundingClientRect();
      const boxes: { slot: string; x: number; y: number; width: number; height: number; opacity: number }[] = [];
      card._chart.getModel().eachSeries((series: any) => {
        const data = series.getData();
        const labels = card._categoryData().slots.labels;
        if (series.subType === 'radar') {
          (data.getItemLayout(0) ?? []).slice(0, labels.length).forEach(([x, y]: number[], slot: number) =>
            boxes.push({ slot: labels[slot], x: svg.x + x, y: svg.y + y, width: 0, height: 0, opacity: 1 }),
          );
          return;
        }
        data.eachItemGraphicEl((el: any, index: number) => {
          const rect = el.getBoundingRect().clone();
          const transform = el.getComputedTransform();
          if (transform) rect.applyTransform(transform);
          if (!(rect.width > 1 && rect.height > 1)) return;
          const name = data.getName(index);
          boxes.push({
            slot: ['treemap', 'funnel'].includes(series.subType) ? name : labels[index],
            x: svg.x + rect.x,
            y: svg.y + rect.y,
            width: rect.width,
            height: rect.height,
            opacity: el.style?.opacity ?? 1,
          });
        });
      });
      return boxes;
    });
  const hover = async (page: Page, slot: string) => {
    const box = (await shapes(page)).find((shape) => shape.slot === slot)!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  };

  for (const chart_type of ['bar', 'radar', 'polarArea', 'funnel', 'treemap'])
    test(`a ${chart_type}'s tooltip shows the slot under the mouse, its name and its value`, async ({ page }) => {
      await open(page, { chart_type, series: [levels] });
      await hover(page, 'Bedroom');
      await expect(tooltip(page)).toHaveText(/^Bedroom\s*Levels\s*21\.4 °C$/);
    });

  test("a bar chart's tooltip lists the series that have a value in the slot", async ({ page }) => {
    const target = { name: 'Target', type: 'scatter', entities: [{ entity: 'sensor.temperature', name: 'Bedroom', transform: 'return 20;' }] };
    await open(page, { chart_type: 'bar', series: [levels, target] });
    await hover(page, 'Bedroom');
    await expect(tooltip(page)).toHaveText(/^Bedroom\s*Levels\s*21\.4 °C\s*Target\s*20 °C$/);
    await hover(page, 'Kitchen');
    await expect(tooltip(page)).toHaveText(/^Kitchen\s*Levels\s*58 %$/);
  });

  test('a tap on the state of an entry hides its series in a bar chart, its slice in a polar area', async ({ page }) => {
    const header = { show: true, show_states: true };
    await open(page, { chart_type: 'bar', header, series: [{ ...levels, show: { in_header: true } }, { entity: 'sensor.humidity', name: 'Panel' }] });
    const states = page.locator('#states__state');
    await expect(states).toHaveCount(4);
    const columns = async () => (await shapes(page)).length;
    await expect.poll(columns).toBe(4);
    await states.first().click();
    await expect(states.first()).toHaveClass(/hidden/);
    // Panel's column only
    await expect.poll(columns).toBe(1);

    // Its slices are in the header by default, with their dots, in place of the legend
    await mountCard(page, { ...FAST, chart_type: 'polarArea', header, series: [levels] }, MASONRY);
    await expect(states).toHaveCount(3);
    await expect(states.nth(1)).toHaveText(/21\.4/);
    await expect(states.nth(1)).not.toHaveText(/Levels/);
    await expect(page.locator('.legend-dot')).toHaveCount(3);
    await expect(page.locator('#legend')).toHaveCount(0);
    const slices = async () => (await shapes(page)).map((shape) => shape.slot);
    await expect.poll(slices).toEqual(['Kitchen', 'Bedroom', 'Office']);
    await states.nth(1).click();
    // The others keep their place
    await expect.poll(slices).toEqual(['Kitchen', 'Office']);
    // Those a data_generator names too
    const named = { entity: 'sensor.temperature', unit: 'h', data_generator: "return [['TV', 2], ['Computer', 5], ['Oven', 1]];" };
    await mountCard(page, { ...FAST, chart_type: 'polarArea', header, series: [named] }, MASONRY);
    await expect(states).toHaveText([/2\s*h\s*TV/, /5\s*h\s*Computer/, /1\s*h\s*Oven/]);
    // Each in the colour of its slice
    const dots = await page.locator('.legend-dot').evaluateAll((all) => all.map((dot) => getComputedStyle(dot).backgroundColor));
    expect(new Set(dots).size).toBe(3);
    await expect(page.locator('#legend')).toHaveCount(0);
    await expect.poll(slices).toEqual(['TV', 'Computer', 'Oven']);
    await states.nth(1).click();
    await expect.poll(slices).toEqual(['TV', 'Oven']);
    await expect(states.nth(1)).toHaveClass(/hidden/);
    await states.nth(1).click();
    await expect.poll(slices).toEqual(['TV', 'Computer', 'Oven']);
    // Hovering one fades the others
    await states.nth(1).hover();
    const faded = async () => {
      const opacities = (await shapes(page)).map((shape) => shape.opacity);
      return opacities.map((opacity) => opacity < Math.max(...opacities));
    };
    await expect.poll(faded).toEqual([true, false, true]);
    await page.mouse.move(0, 0);
    await expect.poll(faded).toEqual([false, false, false]);
    // An empty slot of `categories`: its name, no unit
    await mountCard(page, { ...FAST, chart_type: 'polarArea', header, categories: ['TV', 'Fridge'], series: [named] }, MASONRY);
    await expect(states).toHaveText([/2\s*h\s*TV/, /^\s*N\/A\s*Fridge\s*$/, /5\s*h\s*Computer/, /1\s*h\s*Oven/]);
    await mountCard(page, { ...FAST, chart_type: 'polarArea', header, series: [named] }, MASONRY);
    // With the keyboard, as in the legend
    await expect(states.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await states.nth(1).focus();
    for (const [key, left, pressed] of [['Enter', ['TV', 'Oven'], 'false'], ['Space', ['TV', 'Computer', 'Oven'], 'true']] as const) {
      await page.keyboard.press(key);
      await expect.poll(slices).toEqual(left);
      await expect(states.nth(1)).toHaveAttribute('aria-pressed', pressed);
    }
    // The stages of a funnel too
    await mountCard(page, { ...FAST, chart_type: 'funnel', header, series: [named] }, MASONRY);
    await expect(states).toHaveCount(3);
    await expect.poll(slices).toEqual(['TV', 'Computer', 'Oven']);
    await states.nth(1).click();
    await expect.poll(slices).toEqual(['TV', 'Oven']);
    await expect(states.nth(1)).toHaveClass(/hidden/);
  });

  test('the slices stay in the header when the card comes back to the page, and when a picked period loads', async ({ page }) => {
    const data_generator = "if (window.slow) await new Promise((done) => setTimeout(done, 700)); return [['TV', 2], ['Computer', 5], ['Oven', 1]];";
    const header = { show: true, show_states: true, position: 'bottom' };
    const range_selector = { presets: ['last_24h', 'last_7d'], default: 'last_24h' };
    await open(page, { chart_type: 'polarArea', header, range_selector, series: [{ entity: 'sensor.temperature', unit: 'h', data_generator }] });
    await expect(page.locator('#states__state')).toHaveCount(3);
    // What the header lists and where, on every frame until the data is there
    const seen = (action: 'back' | 'pick') =>
      page.evaluate(async (action) => {
        const w = window as any;
        const card = document.querySelector('echarts-ha-card') as any;
        const count = () => card.shadowRoot.querySelectorAll('#states__state').length;
        const top = () => card.shadowRoot.querySelector('#states-box').getBoundingClientRect().top;
        const before = top();
        w.slow = true;
        if (action === 'pick') card.shadowRoot.querySelectorAll('.range-preset')[1].click();
        else {
          const cell = card.parentElement;
          card.remove();
          await new Promise((done) => setTimeout(done, 400));
          cell.append(card);
        }
        const counts = new Set<number>();
        let moved = 0;
        const until = performance.now() + 1500;
        while (performance.now() < until) {
          await new Promise(requestAnimationFrame);
          counts.add(count());
          moved = Math.max(moved, Math.abs(top() - before));
        }
        w.slow = false;
        return { counts: [...counts], moved };
      }, action);
    for (const action of ['pick', 'back'] as const) {
      const { counts, moved } = await seen(action);
      expect(counts, action).toEqual([3]);
      // A redraw of the chart may take a pixel for a frame
      expect(moved, action).toBeLessThan(2);
    }
  });

  test("the header names the series of several slots in place of the legend, on a line with the others' values", async ({ page }) => {
    const header = { show: true, show_states: true };
    const target = { name: 'Target', type: 'scatter', entities: [{ entity: 'sensor.temperature', name: 'Bedroom' }] };
    await open(page, { chart_type: 'bar', header, series: [levels, target, { entity: 'sensor.humidity', name: 'Panel' }] });
    const states = page.locator('#states__state');
    await expect(states).toHaveText([/^\s*Levels\s*$/, /^\s*Target\s*$/, /Panel/]);
    await expect(states.nth(2)).toHaveText(/58/);
    await expect(page.locator('#legend')).toHaveCount(0);
    const lines = await page.locator('#state__name').evaluateAll((all) => all.map((name) => Math.round(name.getBoundingClientRect().bottom)));
    expect(new Set(lines).size, 'one line').toBe(1);
    // As a tap on the legend: its columns are hidden, not Target's point nor Panel's column
    const drawn = async () => (await shapes(page)).length;
    await expect.poll(drawn).toBe(5);
    await states.first().click();
    await expect(states.first()).toHaveClass(/hidden/);
    await expect.poll(drawn).toBe(2);
    // Without dots, the names stay
    await mountCard(page, { ...FAST, chart_type: 'bar', header: { ...header, show_dots: false }, series: [levels, target] }, MASONRY);
    await expect(states).toHaveText([/^\s*Levels\s*$/, /^\s*Target\s*$/]);
    await expect(page.locator('.legend-dot')).toHaveCount(0);
    // No legend without a header either, unless echarts_config asks for it
    const bare = { ...FAST, chart_type: 'bar', header: { show: false }, series: [levels, target] };
    await mountCard(page, bare, MASONRY);
    await expect.poll(drawn).toBe(4);
    await expect(page.locator('#legend')).toHaveCount(0);
    await mountCard(page, { ...bare, echarts_config: { legend: { show: true } } }, MASONRY);
    await expect(page.locator('#graph svg text', { hasText: /^(Levels|Target)$/ })).toHaveText(['Levels', 'Target']);
  });

  // Every hour of the last two days, its value the hour it is in the time zone of Home Assistant
  const hourly = 'return Array.from({ length: 48 }, (_, i) => new Date(end.getTime() - i * 3600000)).map((at) => [at.setMinutes(0, 0, 0), at.getUTCHours()]);';
  const day = { entity: 'sensor.temperature', name: 'Hour', cycle: 'day', data_generator: hourly, group_by: { func: 'last' }, unit: 'h' };
  const names = (page: Page) => page.locator('#graph svg text').evaluateAll((all) => all.map((t) => t.textContent ?? '').filter((name) => /^\d\d:00$/.test(name)));
  for (const [name, config] of Object.entries({
    columns: { series: [day] },
    'columns and a line': { series: [day, { ...day, name: 'Line', type: 'line' }] },
    'a line': { series: [{ ...day, type: 'line' }] },
    'the classic layout': { layout: 'classic', series: [day] },
    'the classic layout, a line': { layout: 'classic', series: [{ ...day, type: 'line' }] },
  }))
    test(`a cycle names the slots that fit under the axis, and the one under the mouse: ${name}`, async ({ page }) => {
      await open(page, { chart_type: 'bar', graph_span: '2d', hours_12: false, ...config });
      await expect.poll(() => names(page)).toEqual(['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']);
      // 13:00, which has no name under the axis
      const [x, y] = await page.evaluate(() => {
        const chart = (document.querySelector('echarts-ha-card') as any)._chart;
        const box = chart.getDom().getBoundingClientRect();
        return [box.x + chart.convertToPixel({ xAxisIndex: 0 }, 13), box.y + chart.getHeight() / 2];
      });
      await page.mouse.move(x - 4, y);
      await page.mouse.move(x, y);
      await expect(tooltip(page)).toHaveText(/^13:00\s*Hour:?\s*13 h/);
    });

  // The cells of a heatmap that show, row by row from the top: their value and their color
  const cells = (page: Page) =>
    page.evaluate(() => {
      const chart = (document.querySelector('echarts-ha-card') as any)._chart;
      const data = chart.getModel().getSeriesByIndex(0).getData();
      const rows: { value: number; color: string; x: number; y: number }[][] = [];
      const box = chart.getDom().getBoundingClientRect();
      data.eachItemGraphicEl((el: any, index: number) => {
        const rect = el.getBoundingRect();
        const at = { x: box.x + rect.x + rect.width / 2, y: box.y + rect.y + rect.height / 2 };
        (rows[data.get('y', index)] ??= []).push({ value: data.get('value', index), color: el.style.fill, ...at });
      });
      return rows.filter((row) => row);
    });
  const over = async (page: Page, row: number, column: number) => {
    const { x, y, value } = (await cells(page))[row][column];
    await page.mouse.move(x - 2, y);
    await page.mouse.move(x, y);
    return value;
  };

  test('a heatmap has its first row at the top, its highest value in the full color, and no cell without a value', async ({ page }) => {
    const data_generator = "return [['Kitchen', 'Door', 0], ['Kitchen', 'Light', 50], ['Hall', 'Light', 100]];";
    await open(page, { chart_type: 'heatmap', series: [{ entity: 'sensor.temperature', name: 'Battery', unit: '%', color: '#ff0000', data_generator }] });
    await expect.poll(async () => (await cells(page)).map((row) => row.map(({ value }) => value))).toEqual([[0, 50], [100]]);
    // From a tint to the color itself
    const drawn = await cells(page);
    expect(drawn.flat().map(({ color }) => color)).toEqual(['#ffeaea', '#ff7575', '#ff0000']);
    expect(drawn[0][0].y).toBeLessThan(drawn[1][0].y);
    const texts = await page.locator('#graph svg text').evaluateAll((all) => all.map((text) => text.textContent));
    for (const name of ['Kitchen', 'Hall', 'Door', 'Light', '0 %', '100 %']) expect(texts).toContain(name);
    await over(page, 0, 1);
    await expect(tooltip(page)).toHaveText(/^Kitchen · Light\s*Battery\s*50 %/);
  });

  test('the tooltip of a heatmap follows the mouse while another period loads', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    // Its values: the day of the month
    const data_generator = `if (window.slow) await new Promise((done) => setTimeout(done, 4000));
      const points = []; for (let t = start.getTime(); t < end.getTime(); t += 3600000) points.push([t, new Date(t).getUTCDate()]); return points;`;
    const range_selector = { presets: ['last_7d', 'last_30d'], default: 'last_7d' };
    await open(page, { chart_type: 'heatmap', range_selector, series: [{ entity: 'sensor.temperature', name: 'Day', cycle: 'day', rows: 'day', data_generator }] });
    await expect.poll(async () => (await cells(page)).length).toBe(7);
    await page.evaluate(() => ((window as any).slow = true));
    await page.locator('.range-preset').nth(1).click();
    for (const row of [4, 2]) {
      const value = await over(page, row, 5);
      await expect(tooltip(page)).toHaveText(new RegExp(`Day\\s*${value} `));
    }
    expect(errors).toEqual([]);
    expect((await cells(page)).length, 'the period before still shows').toBe(7);
  });

  // What an xy chart draws: where its points are on the page, the texts of its axes, and each series, `faded` or not
  const xy = (page: Page) =>
    page.evaluate(() => {
      const chart = (document.querySelector('echarts-ha-card') as any)._chart;
      const model = chart.getModel();
      const box = chart.getDom().getBoundingClientRect();
      const plot = model.getComponent('grid', 0).coordinateSystem.getRect();
      const shown: any[] = [];
      model.eachSeries((serie: any) => shown.push(serie));
      const series = shown.map((serie: any) => {
        const data = serie.getData();
        const points = data.mapArray((index: number) => {
          const [x, y] = data.getItemLayout(index) ?? serie.coordinateSystem.dataToPoint([data.get('x', index), data.get('y', index)]);
          return { x: box.x + x, y: box.y + y };
        });
        const states = new Set<string>();
        chart.getViewOfSeriesModel(serie).group.traverse((el: any) => el.currentStates?.forEach((state: string) => states.add(state)));
        return { name: serie.name, points, faded: states.has('blur') };
      });
      return { series, plot: { width: plot.width, height: plot.height } };
    });
  const point = async (page: Page, serie: number, index: number) => {
    const { x, y } = (await xy(page)).series[serie].points[index];
    await page.mouse.move(x - 3, y);
    await page.mouse.move(x, y);
  };
  const drawnSeries = async (page: Page) => (await xy(page)).series.length;
  const texts = (page: Page) => page.locator('#graph svg text').evaluateAll((all) => all.map((text) => text.textContent ?? ''));

  test('an xy chart draws its pairs, their trend line and a curve, and names both values of a point', async ({ page }) => {
    // y = 30 - 2x from 0 to 10
    const pairs = 'return Array.from({ length: 11 }, (_, i) => [i, 30 - 2 * i]);';
    const days = { entity: 'sensor.temperature', name: 'Days', unit: 'kWh', data_generator: pairs, x: { name: 'Outside', unit: '°C' }, trend: true };
    await open(page, { chart_type: 'xy', series: [days, { ...days, name: 'Curve', type: 'line', trend: false }] });
    await expect.poll(async () => (await xy(page)).series.map(({ points }: { points: unknown[] }) => points.length)).toEqual([11, 11, 2]);
    const written = await texts(page);
    for (const text of ['0', '2', '4', '6', '8', '10', 'Outside (°C)', 'kWh']) expect(written).toContain(text);
    // The trend line goes through its points, from the first to the last
    const [{ points }, , { points: ends }] = (await xy(page)).series;
    for (const [end, mark] of [[ends[0], points[0]], [ends[1], points[10]]]) {
      expect(Math.abs(end.x - mark.x)).toBeLessThan(2);
      expect(Math.abs(end.y - mark.y)).toBeLessThan(2);
    }
    await point(page, 0, 3);
    await expect(tooltip(page)).toHaveText(/(Days|Curve)\s*24 kWh\s*Outside\s*3 °C/);
    // Under the mouse, the points of a series don't fade its trend line
    expect((await xy(page)).series.map(({ faded }: { faded: boolean }) => faded)).toEqual([false, false, false]);
  });

  test('the header of an xy chart is its legend: the names of its own points, which a tap hides', async ({ page }) => {
    const pairs = { entity: 'sensor.temperature', data_generator: 'return [[0, 1], [5, 9], [10, 12]];' };
    const config = { chart_type: 'xy', series: [{ ...pairs, name: 'Days', trend: true }, { ...pairs, name: 'Curve', type: 'line' }] };
    await open(page, config);
    const states = page.locator('#states__state');
    await expect(states).toHaveText([/^\s*Days\s*$/, /^\s*Curve\s*$/]);
    await expect(page.locator('#legend')).toHaveCount(0);
    await expect.poll(() => drawnSeries(page)).toBe(3);
    // The points and their trend line
    await states.first().click();
    await expect.poll(() => drawnSeries(page)).toBe(1);
    await states.first().click();
    await expect.poll(() => drawnSeries(page)).toBe(3);
    // The legend of the other layouts, without the trend line
    await mountCard(page, { ...FAST, ...config, layout: 'classic' }, MASONRY);
    await expect(page.locator('#legend .legend__name')).toHaveText(['Days', 'Curve']);
  });

  test('an xy chart keeps the trend lines of the series it shows, isolated or shown again', async ({ page }) => {
    const pairs = { entity: 'sensor.temperature', data_generator: 'return [[0, 1], [5, 9], [10, 12]];', trend: true, show: { in_header: true } };
    const isolate = { header_actions: { tap_action: { action: 'isolate-series' } } };
    await open(page, { chart_type: 'xy', series: [{ ...pairs, ...isolate, name: 'A' }, { ...pairs, name: 'B' }] });
    await expect.poll(() => drawnSeries(page)).toBe(4);
    await page.locator('#states__state').first().click();
    await expect.poll(() => drawnSeries(page)).toBe(2);
    await page.locator('#states__state').last().click();
    await expect.poll(() => drawnSeries(page)).toBe(4);
    // Under the mouse in the header, only the other series and its line fade
    await page.locator('#states__state').first().hover();
    const faded = async () => (await xy(page)).series.map((serie: { name: string; faded: boolean }) => [serie.name, serie.faded]);
    await expect.poll(faded).toEqual([['A', false], ['B', true], ['A', false], ['B', true]]);
    await page.mouse.move(0, 0);
    await expect.poll(async () => (await xy(page)).series.some((serie: { faded: boolean }) => serie.faded)).toBe(false);
  });

  test('an xy chart cuts the names of its axes that are longer than its plot, and has none with an empty one', async ({ page }) => {
    const long = { name: 'Weather station in the garden, average temperature', unit: 'kWh' };
    const serie = { entity: 'sensor.temperature', ...long, data_generator: 'return [[0, 1], [5, 9], [10, 12]];', x: { ...long, unit: '°C' } };
    const small = { kind: 'section', rows: 4, columns: 6, width: 242 } as const;
    await openHarness(page);
    await mountCard(page, { ...FAST, chart_type: 'xy', series: [serie] }, small);
    const titles = page.locator('#graph svg text').filter({ hasText: /^Weather/ });
    await expect(titles).toHaveCount(2);
    await expect(titles.filter({ hasText: /… \(°C\)$/ })).toHaveCount(1);
    await expect(titles.filter({ hasText: /… \(kWh\)$/ })).toHaveCount(1);
    const card = (await page.locator('ha-card').boundingBox())!;
    for (const box of [(await titles.first().boundingBox())!, (await titles.last().boundingBox())!]) {
      expect(box.x).toBeGreaterThanOrEqual(card.x);
      expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width);
      expect(box.y).toBeGreaterThanOrEqual(card.y);
      expect(box.y + box.height).toBeLessThanOrEqual(card.y + card.height);
    }
    // Wide enough again
    await mountCard(page, { ...FAST, chart_type: 'xy', series: [serie] }, MASONRY);
    await expect(titles.filter({ hasText: 'Weather station in the garden, average temperature (°C)' })).toHaveCount(1);
    // Without them, more room for the plot
    const { plot: before } = await xy(page);
    await mountCard(page, { ...FAST, chart_type: 'xy', echarts_config: { xAxis: { name: '' }, yAxis: { name: '' } }, series: [serie] }, MASONRY);
    await expect.poll(async () => (await xy(page)).plot.width).toBeGreaterThan(before.width + 5);
    expect((await xy(page)).plot.height).toBeGreaterThan(before.height + 5);
  });

  test('an xy chart keeps its tooltip inside a narrow card', async ({ page }) => {
    const names = { name: 'Living Room Sensor Temperature', unit: '°C' };
    const serie = { entity: 'sensor.temperature', ...names, data_generator: 'return Array.from({ length: 9 }, (_, i) => [i, i * 3]);', x: { ...names, name: 'Outdoor Sensor Temperature' } };
    await openHarness(page);
    await mountCard(page, { ...FAST, chart_type: 'xy', series: [serie] }, { kind: 'masonry', width: 300 });
    await expect.poll(async () => (await xy(page)).series[0].points.length).toBe(9);
    const card = (await page.locator('ha-card').boundingBox())!;
    for (const index of [0, 4, 8]) {
      await point(page, 0, index);
      await expect(tooltip(page)).toHaveText(new RegExp(`Outdoor Sensor Temperature\\s*${index} °C`));
      await expect
        .poll(async () => {
          const box = (await tooltip(page).boundingBox())!;
          return box.x >= card.x - 1 && box.x + box.width <= card.x + card.width + 1;
        })
        .toBe(true);
    }
  });

  test('an xy chart does not send the value under the mouse to its sync group as a time', async ({ page }) => {
    const pairs = 'return Array.from({ length: 11 }, (_, i) => [i, 30 - 2 * i]);';
    await open(page, { chart_type: 'xy', sync: { group: 'xy' }, series: [{ entity: 'sensor.temperature', data_generator: pairs }] });
    await expect.poll(async () => (await xy(page)).series[0].points.length).toBe(11);
    await page.evaluate(() => {
      const card = document.querySelector('echarts-ha-card') as any;
      (window as any).sent = [];
      card._syncSend = (kind: string, value: unknown) => (window as any).sent.push([kind, value]);
    });
    await point(page, 0, 3);
    await expect(tooltip(page)).toHaveText(/24/);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as any).sent.filter(([, value]: [string, unknown]) => value !== undefined))).toEqual([]);
  });

  test('a time chart in place of a bar chart has the tooltip of its own series', async ({ page }) => {
    await open(page, { chart_type: 'bar', series: [{ name: 'Rooms', entities: ROOMS.slice(0, 2) }] });
    await expect.poll(async () => (await shapes(page)).length).toBe(2);
    await page.evaluate(() => {
      const card = document.querySelector('echarts-ha-card') as any;
      const data_generator = 'return [[start.getTime(), 3], [end.getTime(), 3]];';
      card.setConfig({ ...card._givenConfig, chart_type: 'line', series: [{ entity: 'sensor.humidity', name: 'Own', data_generator }, { entity: 'sensor.temperature', name: 'Other', data_generator }] });
    });
    const types = () => page.evaluate(() => (document.querySelector('echarts-ha-card') as any)._chart?.getOption()?.series?.map((serie: any) => serie.type));
    await expect.poll(async () => (await types())?.[0]).toBe('line');
    const box = (await page.locator('#graph').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2 - 4, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(tooltip(page)).toHaveText(/Own\s*3 %\s*Other\s*3 °C/);
  });

  test('a heatmap of the days, hour by hour, names the hours that fit', async ({ page }) => {
    const serie = { ...day, rows: 'day' };
    await open(page, { chart_type: 'heatmap', graph_span: '2d', hours_12: false, series: [serie] });
    await expect.poll(() => names(page)).toEqual(['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']);
    expect((await cells(page))[0]?.map(({ value }) => value)).toEqual(Array.from({ length: 24 }, (_, hour) => hour));
    await over(page, 0, 13);
    await expect(tooltip(page)).toHaveText(/· 13:00\s*Hour\s*13 h/);
  });

  // ECharts keeps a place for every series in every slot
  test('the columns of a slot close up in its middle', async ({ page }) => {
    await open(page, { chart_type: 'bar', series: [{ name: 'A', entities: ROOMS.slice(0, 2) }, { name: 'B', entities: [ROOMS[0]] }] });
    const centers = (await shapes(page)).map((shape) => ({ slot: shape.slot, x: shape.x + shape.width / 2 }));
    const of = (slot: string) => centers.filter((center) => center.slot === slot).map((center) => center.x);
    const label = async (slot: string) => {
      const box = (await page.locator('#graph svg text', { hasText: slot }).boundingBox())!;
      return box.x + box.width / 2;
    };
    expect(of('Kitchen')).toHaveLength(2);
    expect(Math.abs((of('Kitchen')[0] + of('Kitchen')[1]) / 2 - (await label('Kitchen'))), 'both columns of Kitchen around its label').toBeLessThan(2);
    expect(Math.abs(of('Bedroom')[0] - (await label('Bedroom'))), "Bedroom's only column on its label").toBeLessThan(2);
  });

  // ECharts draws a circle's room, a triangle used little more than half of it
  test('a radar fills the height of its chart', async ({ page }) => {
    await open(page, { chart_type: 'radar', series: [levels] });
    const share = await page.evaluate(() => {
      const chart = (document.querySelector('echarts-ha-card') as any)._chart;
      const radar = chart.getModel().getComponent('radar').coordinateSystem;
      // Its first point is up, the others as far under its centre as cos(60°) of its radius
      return (radar.r * 1.5) / chart.getHeight();
    });
    expect(share).toBeGreaterThan(0.8);
  });
});

test('a series left out of the header keeps the dots of the others (#1423)', async ({ page }) => {
  await openHarness(page);
  await fakeHistory(page);
  const series = [SENSOR, { ...SENSOR, name: 'Hidden', show: { in_header: false } }];
  await mountCard(page, { ...FAST, series }, MASONRY);
  await expect(page.locator('#state__name')).toHaveCount(1);
  await expect(page.locator('#state__name .legend-dot')).toBeVisible();
  await mountCard(page, { ...FAST, series, header: { show_dots: false } }, MASONRY);
  await expect(page.locator('#state__name')).toHaveCount(1);
  await expect(page.locator('.legend-dot')).toHaveCount(0);
});

test('show_dots: true shows the dots with the other layouts too', async ({ page }) => {
  await openHarness(page);
  await fakeHistory(page);
  const config = { ...FAST, layout: 'classic', series: [SENSOR] };
  await mountCard(page, config, MASONRY);
  await expect(page.locator('#state__name')).toHaveCount(1);
  await expect(page.locator('.legend-dot')).toHaveCount(0);
  await mountCard(page, { ...config, header: { show_dots: true } }, MASONRY);
  await expect(page.locator('#state__name .legend-dot')).toBeVisible();
});

test('highlight_on_hover: true fades the other series with the other layouts too', async ({ page }) => {
  await openHarness(page);
  await fakeHistory(page);
  const card = (show = {}) => ({ ...FAST, layout: 'classic', series: [{ ...SENSOR, show }, { ...SENSOR, name: 'Other' }] });
  const faded = () =>
    page.evaluate(() => {
      const chart = (document.querySelector('echarts-ha-card') as any)._chart;
      const names: string[] = [];
      chart?.getModel().eachSeries((serie: any) => {
        let blurred = false;
        chart.getViewOfSeriesModel(serie).group.traverse((el: any) => (blurred ||= !!el.currentStates?.includes('blur')));
        if (blurred) names.push(serie.name);
      });
      return names;
    });
  await mountCard(page, card(), MASONRY);
  await expect(page.locator('#states__state')).toHaveCount(2);
  await page.locator('#states__state').first().hover();
  await page.waitForTimeout(200);
  expect(await faded()).toEqual([]);
  await page.mouse.move(0, 0);
  await mountCard(page, card({ highlight_on_hover: true }), MASONRY);
  await expect(page.locator('#states__state')).toHaveCount(2);
  await page.locator('#states__state').first().hover();
  await expect.poll(faded).toEqual(['Other']);
  await page.mouse.move(0, 0);
  await expect.poll(faded).toEqual([]);
});
