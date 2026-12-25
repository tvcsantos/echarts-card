import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The rows, columns and colours of `chart_type: heatmap` drawn by the card. Same browser stubs as card-hass.test.ts
let Card: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({}), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  g.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
  const defined: Record<string, any> = {};
  g.customElements ??= { define: (name: string, c: any) => (defined[name] = c), get: (name: string) => defined[name] };
  await import('../echarts-card');
  Card = g.customElements.get('echarts-ha-card');
});

const DAY = 24 * 3600 * 1000;
// A Wednesday
const now = Date.UTC(2026, 5, 10, 9, 30);
beforeEach(() => vi.useFakeTimers({ now, toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const state = (entity_id: string, value: string, attributes = {}) => ({ entity_id, state: value, attributes, last_changed: new Date(now).toISOString(), last_updated: new Date(now).toISOString() });
const hass = {
  states: {
    'sensor.energy': state('sensor.energy', '500', { friendly_name: 'Energy', unit_of_measurement: 'kWh' }),
    'sensor.kitchen_door': state('sensor.kitchen_door', '80'),
    'sensor.kitchen_motion': state('sensor.kitchen_motion', '20'),
    'sensor.hall_door': state('sensor.hall_door', '100'),
  },
  language: 'en',
  locale: { time_zone: 'server', first_weekday: 'monday' },
  config: { time_zone: 'UTC' },
  // The energy of each day: its date
  callWS: async ({ start_time, end_time }: { start_time: string; end_time: string }) => {
    const [from, to] = [start_time, end_time].map((time) => new Date(time).getTime());
    const rows: { start: number; end: number; change: number }[] = [];
    for (let day = Math.ceil(from / DAY) * DAY; day < Math.min(to, now); day += DAY) rows.push({ start: day, end: day + DAY, change: new Date(day).getUTCDate() });
    return { 'sensor.energy': rows };
  },
};
const energy = { entity: 'sensor.energy', statistics: { type: 'change' }, cycle: 'week' };

const drawn = async (config: Record<string, unknown>) => {
  const card = new Card();
  card._initialLoad = vi.fn();
  card.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'heatmap', cache: false, color_list: ['#ff0000', '#0000ff'], ...config });
  card.hass = hass;
  const { start, end } = card._getSpanDates();
  await card._loadSeries(start, end, Date.now());
  const { slots, heatmap } = card._categoryData();
  const scale = card._heatmapScale(slots.data.flat());
  const rows = heatmap.map(({ name }: { name: string }, row: number) => ({ name, data: slots.data[row] }));
  return { card, columns: slots.labels, rows, scale, colorOf: scale.colorOf };
};

describe('a heatmap', () => {
  it('has a row for each week of its only series, its days the columns', async () => {
    const { columns, rows, card } = await drawn({ graph_span: '2w', span: { end: 'day' }, series: [{ ...energy, rows: 'week' }] });
    expect(columns).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(rows).toEqual([
      { name: 'May 25', data: [null, null, null, 28, 29, 30, 31] },
      { name: 'Jun 1', data: [1, 2, 3, 4, 5, 6, 7] },
      { name: 'Jun 8', data: [8, 9, 10, null, null, null, null] },
    ]);
    expect(card._slotSerie(2, 1).entity).toBe('sensor.energy');
    expect(card._inChart(card._config.series[0])).toBe(-1);
  });

  it('leaves out the first week of a period that starts during a day', async () => {
    const { rows } = await drawn({ graph_span: '2w', series: [{ ...energy, rows: 'week' }] });
    expect(rows.map(({ name }: { name: string }) => name)).toEqual(['Jun 1', 'Jun 8']);
  });

  it('has a 29 February only with a value, over several years too', async () => {
    const { columns, rows } = await drawn({ graph_span: '2y', span: { end: 'year' }, series: [{ ...energy, cycle: 'year', rows: 'year', group_by: { duration: '1d' } }] });
    expect(rows.map(({ name }: { name: string }) => name)).toEqual(['2025', '2026']);
    expect(columns).toHaveLength(365);
    expect(columns.slice(58, 60)).toEqual(['Feb 28', 'Mar 1']);
  });

  it('has a row for each series, named after it', async () => {
    const { rows } = await drawn({ graph_span: '1w', series: [{ ...energy, name: 'This' }, { ...energy, name: 'Before', offset: '-1w' }] });
    expect(rows.map(({ name }: { name: string }) => name)).toEqual(['This', 'Before (-1w)']);
    expect(rows[0].data).toEqual([8, 9, 10, 4, 5, 6, 7]);
  });

  it('has the entries of its series as columns, a cell empty where a series has none', async () => {
    const series = [
      { name: 'Kitchen', entities: [{ entity: 'sensor.kitchen_door', name: 'Door' }, { entity: 'sensor.kitchen_motion', name: 'Motion' }] },
      { name: 'Hall', entities: [{ entity: 'sensor.hall_door', name: 'Door' }] },
    ];
    const { columns, rows, card } = await drawn({ categories: ['Motion', 'Door'], series });
    expect(columns).toEqual(['Motion', 'Door']);
    expect(rows).toEqual([{ name: 'Kitchen', data: [20, 80] }, { name: 'Hall', data: [null, 100] }]);
    expect(card._slotSerie(0, 0).entity).toBe('sensor.kitchen_motion');
    expect(card._slotSerie(1, 0)).toBeUndefined();
  });

  it('has the rows and the columns a data_generator gives', async () => {
    const data_generator = "return [['Kitchen', 'Door', 80], ['Hall', 'Door', 100], ['Hall', 'Motion', 20]];";
    const { columns, rows, card } = await drawn({ series: [{ entity: 'sensor.energy', data_generator }] });
    expect(columns).toEqual(['Door', 'Motion']);
    expect(rows).toEqual([{ name: 'Kitchen', data: [80, null] }, { name: 'Hall', data: [100, 20] }]);
    expect(card._dataErrors()).toEqual([]);
  });

  it('goes from a tint to the colour of its first series, over all its rows', async () => {
    const { scale, colorOf } = await drawn({ graph_span: '2w', span: { end: 'day' }, series: [{ ...energy, rows: 'week' }] });
    expect([scale.min, scale.max]).toEqual([1, 31]);
    expect(colorOf(1)).toMatch(/^#ffe[0-9a-f]e[0-9a-f]$/);
    expect(colorOf(31)).toMatch(/^#ff0[0-9a-f]0[0-9a-f]$/);
  });

  it('blends its color_threshold, percentages of all its values', async () => {
    const color_threshold = [{ value: '0%', color: '#0000ff' }, { value: '50%', color: '#00ff00' }, { value: '50%', color: '#ff0000' }];
    const { colorOf } = await drawn({ graph_span: '2w', span: { end: 'day' }, series: [{ ...energy, rows: 'week', color_threshold }] });
    // 1 to 31: 16 is the middle
    expect([colorOf(1), colorOf(16), colorOf(31)]).toEqual([expect.stringMatching(/^#000[0-9a-f]f[0-9a-f]$/), '#ff0000', '#ff0000']);
    expect(colorOf(15.9)).toMatch(/^#000[0-9a-f]|^#00f/);
  });

  it('gives its rows once a chart of another type becomes a heatmap', async () => {
    const data_generator = "return [['Kitchen', 'Door', 80], ['Hall', 'Door', 100]];";
    const card = new Card();
    card._initialLoad = vi.fn();
    const show = async (chart_type: string) => {
      card.setConfig({ type: 'custom:echarts-ha-card', chart_type, cache: false, series: [{ entity: 'sensor.energy', data_generator }] });
      card.hass = hass;
      const { start, end } = card._getSpanDates();
      await card._loadSeries(start, end, Date.now());
      return card._categoryData().slots.labels;
    };
    await show('radar');
    expect(await show('heatmap')).toEqual(['Door']);
  });

  it('shows the value its code gives a series of the header only', async () => {
    const now42 = { entity: 'sensor.energy', name: 'Now', show: { in_chart: false }, data_generator: 'return [[Date.now(), 42]];' };
    const { card } = await drawn({ graph_span: '1w', series: [energy, now42] });
    expect(card._dataErrors()).toEqual([]);
    expect(card._headerState[1]).toBe(42);
    expect(card._stateShown(card._config.series[1])).toBe(true);
  });

  it('is updated when the theme changes: its tints are of the card behind them', async () => {
    const refreshed = async (config: Record<string, unknown>) => {
      const { card } = await drawn(config);
      card._refreshForEval = vi.fn();
      const [light, dark] = [{ darkMode: false }, { darkMode: true }];
      for (const themes of [light, light, dark, dark]) card.hass = { ...hass, themes };
      // The first themes, then the dark ones
      return card._refreshForEval.mock.calls;
    };
    expect(await refreshed({ graph_span: '1w', series: [energy] })).toEqual([['update'], ['update']]);
  });

  it('asks for room for its scale in a section', () => {
    const rows = (config: Record<string, unknown>) => {
      const card = new Card();
      card.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'heatmap', header: { show: true, title: 'Energy' }, range_selector: { presets: ['last_7d'] }, series: [energy], ...config });
      return card.getGridOptions().min_rows;
    };
    const without = rows({ echarts_config: { visualMap: { show: false } } });
    expect(rows({})).toBe(without + 1);
    expect(rows({ layout: 'minimal' })).toBeLessThanOrEqual(without);
  });

  it('draws nothing before its data, nor a value of its series in the header', async () => {
    const { card } = await drawn({ graph_span: '1w', series: [energy, { entity: 'sensor.energy', name: 'Meter', show: { in_chart: false, in_header: 'raw' } }] });
    card._graphs[0].slots = undefined;
    expect(card._categoryData().slots.labels).toEqual([]);
    expect(card._stateShown(card._config.series[0])).toBe(false);
    expect(card._stateShown(card._config.series[1])).toBe(true);
  });
});
