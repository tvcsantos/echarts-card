import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The points, trend lines and axes of `chart_type: xy` drawn by the card. Same browser stubs as card-hass.test.ts
let Card: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({ getContext: () => null }), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  g.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
  const defined: Record<string, any> = {};
  g.customElements ??= { define: (name: string, c: any) => (defined[name] = c), get: (name: string) => defined[name] };
  await import('../echarts-card');
  Card = g.customElements.get('echarts-ha-card');
});

const DAY = 24 * 3600 * 1000;
const now = Date.UTC(2026, 5, 10, 9, 30);
beforeEach(() => vi.useFakeTimers({ now, toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const state = (entity_id: string, value: string, attributes = {}) => ({ entity_id, state: value, attributes, last_changed: new Date(now).toISOString(), last_updated: new Date(now).toISOString() });
// Of each day of the month d: the temperature d, the energy 30 - 2d, and 10 more a month before. No temperature on the 5th
const hass = {
  states: { 'sensor.energy': state('sensor.energy', '500', { friendly_name: 'Heat pump', unit_of_measurement: 'kWh' }), 'sensor.outside': state('sensor.outside', '10', { unit_of_measurement: '°C' }) },
  language: 'en',
  locale: { time_zone: 'server', first_weekday: 'monday' },
  config: { time_zone: 'UTC' },
  callWS: async ({ statistic_ids: [id], start_time, end_time }: { statistic_ids: string[]; start_time: string; end_time: string }) => {
    const [from, to] = [start_time, end_time].map((time) => new Date(time).getTime());
    const rows: Record<string, number>[] = [];
    for (let day = Math.ceil(from / DAY) * DAY; day < Math.min(to, now); day += DAY) {
      const at = new Date(day);
      const d = at.getUTCDate();
      if (id === 'sensor.outside' && d === 5) continue;
      rows.push({ start: day, end: day + DAY, change: 30 - 2 * d + (at.getUTCMonth() === 4 ? 10 : 0), mean: d });
    }
    return { [id]: rows };
  },
};
const energy = { entity: 'sensor.energy', statistics: { type: 'change' }, group_by: { duration: '1d' }, x: { entity: 'sensor.outside', statistics: { type: 'mean' } } };

const drawn = async (config: Record<string, unknown>, own: unknown = hass) => {
  const card = new Card();
  card._initialLoad = vi.fn();
  card.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'xy', cache: false, graph_span: '10d', ...config });
  card.hass = own;
  const { start, end } = card._getSpanDates();
  await card._loadSeries(start, end, Date.now());
  // The option, as built from the data of an update
  let option: any;
  card._chart = { setOption: vi.fn(), getWidth: () => 540, getHeight: () => 300, dispatchAction: vi.fn(), dispose: vi.fn(), resize: vi.fn() };
  Object.defineProperty(card, 'updateComplete', { value: Promise.resolve(true) });
  card._getTheme = () => ({ text: '#000', background: '#fff', fontFamily: 'Roboto' });
  card._draw = (data: unknown) => (option = card._buildOption(data));
  await card._updateData('loaded');
  const [xaxis] = option.xAxis;
  return { card, option, xaxis, series: option.series.map(({ data }: any) => data.map((point: any) => point.value ?? point)), times: card._lastRenderData.xy.times };
};

describe('an xy chart', () => {
  it('has a point for each whole day with both values, over an axis of round numbers', async () => {
    const { card, series, xaxis, times } = await drawn({ series: [energy] });
    expect(series).toHaveLength(1);
    // From June 1 to 9: today isn't over, the 5th has no temperature
    expect(series[0]).toEqual([1, 2, 3, 4, 6, 7, 8, 9].map((d) => [d, 30 - 2 * d]));
    expect(xaxis.min).toBeLessThanOrEqual(1);
    expect(xaxis.max).toBeGreaterThanOrEqual(9);
    expect(xaxis.interval).toBe(1);
    // The header has the last point's
    expect(card._headerState[0]).toBe(12);
    expect(times[0][0]).toBe(new Date(2026, 5, 1).getTime());
  });

  it('draws a trend line through the points of its series, with its name: they hide and show together', async () => {
    const { series, option } = await drawn({ series: [{ ...energy, trend: true }] });
    expect(series).toHaveLength(2);
    expect(series[1].map((point: number[]) => point.map((value) => +value.toFixed(6)))).toEqual([[1, 28], [9, 12]]);
    expect(option.series.map(({ name }: { name: string }) => name)).toEqual(['Heat pump', 'Heat pump']);
    expect(option.legend.data).toEqual(['Heat pump']);
  });
  it('draws the trend line of an inverted series through its opposite points', async () => {
    const { series } = await drawn({ series: [{ ...energy, invert: true, trend: true }] });
    expect(series[1].map((point: number[]) => point.map((value) => +value.toFixed(6)))).toEqual([[1, -28], [9, -12]]);
  });

  it('leaves a gap in a line for a day without a temperature, not for one after its last point', async () => {
    const { card, series, times } = await drawn({ series: [{ ...energy, type: 'line', invert: true, trend: true }] });
    expect(series[0]).toEqual([[1, -28], [2, -26], [3, -24], [4, -22], [4, null], [6, -18], [7, -16], [8, -14], [9, -12]]);
    // Each point keeps its time, for the tooltip
    expect(times[0][5]).toBe(new Date(2026, 5, 6).getTime());
    expect(series[1]).toHaveLength(2);
    expect(card._headerState[0]).toBe(12);
  });

  it("has the days of Home Assistant's time zone on both sides, whatever the browser's", async () => {
    // Midnight in Kolkata is 18:30 the day before in UTC, the time zone of these tests
    const away = 5.5 * 3600 * 1000;
    const kolkata = {
      ...hass,
      locale: { time_zone: 'local', first_weekday: 'monday' },
      config: { time_zone: 'Asia/Kolkata' },
      callWS: async ({ statistic_ids: [id], start_time, end_time, period }: { statistic_ids: string[]; start_time: string; end_time: string; period: string }) => {
        const step = period === 'day' ? DAY : 3600 * 1000;
        const [from, to] = [start_time, end_time].map((time) => new Date(time).getTime());
        const rows: Record<string, number>[] = [];
        for (let at = Math.ceil((from + away) / step) * step - away; at < Math.min(to, now); at += step) {
          const d = new Date(at + away).getUTCDate();
          rows.push({ start: at, end: at + step, change: 30 - 2 * d, mean: d });
        }
        return { [id]: rows };
      },
    };
    // Days on one side, hours on the other
    const mixed = { ...energy, x: { entity: 'sensor.outside', statistics: { type: 'mean', period: 'hour' } } };
    const { series, times } = await drawn({ series: [mixed] }, kolkata);
    expect(series[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => [d, 30 - 2 * d]));
    // The tooltip names the day of Home Assistant
    expect(times[0][0]).toBe(new Date(2026, 5, 1).getTime());
  });

  it('compares the previous period at its own temperatures, each with its trend', async () => {
    const { card, series } = await drawn({ series: [{ ...energy, compare: '-1month', trend: true }] });
    const [own, before, trend, trendBefore] = series;
    expect(own[0]).toEqual([1, 28]);
    expect(before[0]).toEqual([1, 38]);
    expect([trend.length, trendBefore.length]).toEqual([2, 2]);
    expect(trendBefore[0][1] - trend[0][1]).toBeCloseTo(10);
    expect(card._comparedValues[0]).toBe(22);
  });

  it('shows the value of the last point in the header, not of a later day without a temperature', async () => {
    // Until the 5th
    const span = { offset: '-4d' };
    const { card, series } = await drawn({ span, series: [{ ...energy, invert: true, compare: '-1month' }] });
    expect(series[0][series[0].length - 1]).toEqual([4, -22]);
    expect(card._headerState[0]).toBe(22);
    expect(card._comparedValues[0]).toBe(32);
    // Nor of a day without an energy, eg. the elevation of the sun once it is down
    const sun = await drawn({ series: [{ ...energy, transform: 'return x > 16 ? x : null;' }] });
    expect(sun.card._headerState[0]).toBe(18);
  });

  it('draws the pairs of a data_generator, their name in the header', async () => {
    const { card, series, xaxis, times } = await drawn({ series: [energy, { entity: 'sensor.energy', name: 'Curve', type: 'line', data_generator: 'return [[-5.5, 40], [20.25, 3]];' }] });
    expect(series[1]).toEqual([[-5.5, 40], [20.25, 3]]);
    expect(xaxis.min).toBeLessThanOrEqual(-5.5);
    expect(xaxis.max).toBeGreaterThanOrEqual(20.25);
    expect(times[1][0]).toBeUndefined();
    // After the sensor and its value, on one line
    expect(card._config.series.slice(0, 2).map((serie: unknown) => [card._stateShown(serie), card._onlyName(serie)])).toEqual([[true, false], [true, true]]);
    expect(card._statesHeader()).toMatchObject({ mode: 'compact', states_align: 'start' });
  });

  it('draws the pairs of a data_generator with a name for their x', async () => {
    const { card, series } = await drawn({ series: [{ entity: 'sensor.energy', data_generator: 'return [[1, 2], [3, 5]];', x: { name: 'Charge', unit: '%' }, trend: true }] });
    expect(series).toEqual([[[1, 2], [3, 5]], [[1, 2], [3, 5]]]);
    expect(card._graphs.map((graph: unknown) => !!graph)).toEqual([true, false, false]);
  });

  it('keeps the bounds of echarts_config, round numbers around the others', async () => {
    const axis = async (xAxis: Record<string, number>) => {
      const { xaxis } = await drawn({ series: [energy], echarts_config: { xAxis } });
      return [xaxis.min, xaxis.max, xaxis.interval];
    };
    // Its points are from 1 to 9
    expect(await axis({ min: -4 })).toEqual([-4, 10, 2]);
    expect(await axis({ max: 20 })).toEqual([0, 20, 2.5]);
    expect(await axis({ min: 0, interval: 5 })).toEqual([0, 10, 5]);
    // Past the points
    const [min, max] = await axis({ min: 12 });
    expect([min, max > 12]).toEqual([12, true]);
  });
  it("titles the side axis of the card's yaxis too, unless it has its own", async () => {
    const texts = async (yaxis: Record<string, unknown>[], series: Record<string, unknown>[]) =>
      (await drawn({ yaxis, series })).option.yAxis.map((axis: { name?: string }) => axis.name);
    expect(await texts([{ min: 0 }], [{ ...energy, trend: true, compare: '-1month' }])).toEqual(['Heat pump (kWh)']);
    const outside = { ...energy, entity: 'sensor.outside', name: 'Outside', statistics: { type: 'mean' }, yaxis_id: 'right' };
    expect(await texts([{ id: 'left' }, { id: 'right', opposite: true }], [{ ...energy, yaxis_id: 'left' }, outside])).toEqual(['Heat pump (kWh)', 'Outside (°C)']);
    expect(await texts([{ min: 0, echarts_config: { name: '' } }], [energy])).toEqual(['']);
    expect(await texts([{ min: 0, echarts_config: { nameTextStyle: { fontSize: 14 } } }], [energy])).toEqual(['Heat pump (kWh)']);
  });

  it("doesn't draw a chart from statistics again at each state of its entity", async () => {
    const { card } = await drawn({ series: [{ ...energy, trend: true }] });
    card._dataLoaded = true;
    card._dataChanged = vi.fn();
    const next = (id: string, value: string) => (card.hass = { ...hass, states: { ...hass.states, [id]: state(id, value, { unit_of_measurement: 'kWh' }) } });
    next('sensor.energy', '501');
    expect(card._dataChanged).not.toHaveBeenCalled();
  });

  it('asks for room for the title of its axis in a section', () => {
    const rows = (config: Record<string, unknown>) => {
      const card = new Card();
      card.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'xy', header: { title: 'Energy' }, range_selector: { presets: ['last_7d'] }, series: [energy], ...config });
      return card.getGridOptions().min_rows;
    };
    expect(rows({})).toBeGreaterThan(rows({ layout: 'minimal' }));
    // The pairs of a data_generator aren't in the header: no room for them
    const pairs = { entity: 'sensor.energy', data_generator: 'return [[1, 2]];' };
    const own = (show: Record<string, unknown>) => rows({ header: { show: true }, series: [{ ...pairs, show }] });
    expect(own({})).toBe(own({ in_header: false }));
    expect(own({})).toBeLessThan(own({ in_header: true }));
  });

  it('names an entity that is missing once, not for its trend line and its previous period too', () => {
    const card = new Card();
    card._initialLoad = vi.fn();
    card.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'xy', series: [{ ...energy, entity: 'sensor.nope', trend: true, compare: true }] });
    card.hass = hass;
    const { values } = card._renderWarnings();
    expect(values.flat().map((line: { values: unknown[] }) => line.values)).toEqual([['sensor.nope']]);
  });

  it('fits a yaxis of the card to its points', async () => {
    const { option } = await drawn({ yaxis: [{ min: 0, max: '|+5|' }], series: [energy] });
    expect(option.yAxis[0]).toMatchObject({ min: 0, max: 33 });
  });
});
