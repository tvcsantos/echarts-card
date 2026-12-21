import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { ChartCardConfig, ChartCardSeriesConfig, ChartCardYAxis, minmax_type } from '../types/types';
import { liveHass } from '../data/eval-hass';
import {
  axisSeries,
  applyYAxisBound,
  niceMinMax,
  niceYAxisRanges,
  parseYAxisBound,
  stackedMinMax,
  stackedPoints,
} from './yaxis';

type SerieOptions = Partial<Omit<ChartCardSeriesConfig, 'show'>> & { show?: Partial<ChartCardSeriesConfig['show']> };

// A config as setConfig leaves it: every series has its `index` in `series`, and `series_in_graph` only keeps
// those shown in the chart.
function makeConfig(series: SerieOptions[], options: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
        ...serie,
        index,
        show: { in_chart: true, ...serie.show },
      }) as unknown as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    chart_type: 'line',
    graph_span: '1h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: [],
    ...options,
  } as unknown as ChartCardConfig;
}

const TWO_AXES = { yaxis: [{ id: 'left' }, { id: 'right', opposite: true }] };

// The card's y-axes as setConfig leaves them: `series_id` lists the positions in `series_in_graph` of their series
function generateYAxes(config: ChartCardConfig): { axes: ChartCardYAxis[] } | undefined {
  const yaxes = config.yaxis;
  if (!yaxes) return undefined;
  const axes: ChartCardYAxis[] = yaxes.map((yaxis) => ({ ...yaxis, series_id: [] }));
  config.series_in_graph.forEach((serie, serieIndex) => {
    const idx = yaxes.length === 1 ? 0 : yaxes.findIndex((yaxis) => yaxis.id === serie.yaxis_id);
    axes[idx].series_id?.push(serieIndex);
  });
  return { axes };
}

describe('axisSeries', () => {
  it('returns the series of the axis, with their position in `series`', () => {
    // The 2nd series isn't in the chart: the axis of the 3rd one must not read the data of the 2nd one (#898)
    const config = makeConfig(
      [{ yaxis_id: 'left' }, { yaxis_id: 'left', show: { in_chart: false } }, { yaxis_id: 'right' }],
      TWO_AXES,
    );
    const yaxes = generateYAxes(config);
    if (!yaxes) throw new Error('no yaxes');
    expect(axisSeries(config, yaxes.axes[0]).map((serie) => serie.index)).toEqual([0]);
    expect(axisSeries(config, yaxes.axes[1]).map((serie) => serie.index)).toEqual([2]);
  });

  it('leaves out the series hidden in the chart', () => {
    const config = makeConfig([{ yaxis_id: 'left' }, { yaxis_id: 'right' }, { yaxis_id: 'left' }], TWO_AXES);
    const yaxes = generateYAxes(config);
    if (!yaxes) throw new Error('no yaxes');
    // `hidden` counts the series in the chart
    expect(axisSeries(config, yaxes.axes[0], [0]).map((serie) => serie.index)).toEqual([2]);
    expect(axisSeries(config, yaxes.axes[0], [0, 2])).toEqual([]);
    expect(axisSeries(config, yaxes.axes[1], [0]).map((serie) => serie.index)).toEqual([1]);
  });

  it('counts `hidden` among the series in the chart, skipping those with `in_chart: false`', () => {
    const config = makeConfig(
      [{ yaxis_id: 'left', show: { in_chart: false } }, { yaxis_id: 'left' }, { yaxis_id: 'left' }],
      TWO_AXES,
    );
    const yaxes = generateYAxes(config);
    if (!yaxes) throw new Error('no yaxes');
    // Position 0 in the chart is `series[1]`
    expect(axisSeries(config, yaxes.axes[0], [0]).map((serie) => serie.index)).toEqual([2]);
  });
});

describe('stackedPoints', () => {
  const serie = { index: 0, entity: 'sensor.a', show: {} } as unknown as ChartCardSeriesConfig;
  const history: [number, number | null][] = [
    [0, 1],
    [10, 2],
    [20, null],
    [30, 4],
  ];

  it('keeps the points between start and end', () => {
    expect(stackedPoints(serie, history, 10, 20).data).toEqual([
      [10, 2],
      [20, null],
    ]);
  });

  it('moves the points to the time they are drawn at', () => {
    // `offset: -10`: the series shows the data of 10 earlier, so the history to read is 10 earlier too
    expect(stackedPoints(serie, history, 10, 20, -10).data).toEqual([
      [10, 1],
      [20, 2],
    ]);
    // The card gives where each point is drawn (time_delta, calendar offsets)
    expect(stackedPoints(serie, history, 10, 20, 0, (ts) => ts + 5).data).toEqual([
      [15, 2],
      [25, null],
    ]);
  });

  it('leaves out the points the chart has no date for', () => {
    expect(stackedPoints(serie, history, 0, 30, 0, (ts) => (ts === 10 ? undefined : ts)).data).toEqual([
      [0, 1],
      [20, null],
      [30, 4],
    ]);
  });

  it('inverts the values of an inverted series', () => {
    expect(stackedPoints({ ...serie, invert: true }, history, 0, 10).data).toEqual([
      [0, -1],
      [10, -2],
    ]);
  });

  it('only gives a column its stack group', () => {
    expect(stackedPoints({ ...serie, type: 'column', stack_group: 'a' }, history, 0, 0).group).toBe('a');
    expect(stackedPoints({ ...serie, type: 'line', stack_group: 'a' }, history, 0, 0).group).toBeUndefined();
  });
});

describe('stackedMinMax', () => {
  it('adds up the values drawn at the same time', () => {
    const range = stackedMinMax([
      {
        data: [
          [1, 60],
          [2, 10],
        ],
      },
      {
        data: [
          [1, 99],
          [2, 95],
        ],
      },
    ]);
    expect(range).toEqual({ min: 0, max: 159 });
  });

  it('does not add up values drawn at different times', () => {
    expect(stackedMinMax([{ data: [[1, 60]] }, { data: [[2, 99]] }])).toEqual({ min: 0, max: 99 });
  });

  it('stacks negative values below zero, apart from the positive ones', () => {
    const range = stackedMinMax([
      {
        data: [
          [1, 5],
          [2, -3],
        ],
      },
      {
        data: [
          [1, -2],
          [2, -4],
        ],
      },
    ]);
    expect(range).toEqual({ min: -7, max: 5 });
  });

  it('only adds up series of the same stack group', () => {
    const range = stackedMinMax([
      { group: 'a', data: [[1, 10]] },
      { group: 'a', data: [[1, 20]] },
      { group: 'b', data: [[1, 25]] },
    ]);
    expect(range).toEqual({ min: 0, max: 30 });
  });

  it('ignores null values and has no range without data', () => {
    expect(stackedMinMax([])).toBeUndefined();
    expect(stackedMinMax([{ data: [[1, null]] }])).toBeUndefined();
    expect(
      stackedMinMax([
        {
          data: [
            [1, null],
            [2, 4],
          ],
        },
        { data: [[2, 3]] },
      ]),
    ).toEqual({ min: 0, max: 7 });
  });
});

describe('niceMinMax', () => {
  it('rounds both ends out to a nice step', () => {
    expect(niceMinMax(18.3, 24.7)).toMatchObject({ min: 18, max: 26 });
    expect(niceMinMax(-3.2, 7.9)).toMatchObject({ min: -4, max: 8 });
  });

  it('snaps the bottom to zero when it is close to it', () => {
    expect(niceMinMax(0.4, 23)).toMatchObject({ min: 0, max: 25 });
    expect(niceMinMax(120, 4870)).toMatchObject({ min: 0, max: 5000 });
  });

  it('snaps the top to zero when it is close to it', () => {
    expect(niceMinMax(-23, -0.4)).toMatchObject({ min: -25, max: 0 });
  });

  it('works with small and large values without float noise', () => {
    expect(niceMinMax(0.113, 0.187)).toMatchObject({ min: 0.1, max: 0.2 });
    expect(niceMinMax(1013.2, 1027.9)).toMatchObject({ min: 1010, max: 1030 });
  });

  it('keeps an end that must not move', () => {
    expect(niceMinMax(0, 87.3, { keepMin: true })).toMatchObject({ min: 0, max: 100 });
    expect(niceMinMax(12.3, 100, { keepMax: true })).toMatchObject({ min: 0, max: 100 });
    expect(niceMinMax(52.3, 100, { keepMax: true })).toMatchObject({ min: 50, max: 100 });
    expect(niceMinMax(3.3, 7.7, { keepMin: true, keepMax: true })).toMatchObject({ min: 3.3, max: 7.7 });
  });

  it('leaves a flat range alone', () => {
    expect(niceMinMax(5, 5)).toMatchObject({ min: 5, max: 5 });
  });

  it('tells how many ticks the range has', () => {
    expect(niceMinMax(18.3, 24.7).ticks).toBe(4);
    expect(niceMinMax(0.4, 23).ticks).toBe(5);
  });

  it('fits exactly `ticks` nice steps when the ticks are shared with another axis', () => {
    // 41.2–63.8 on 4 ticks: steps of 10, centred on the data
    expect(niceMinMax(41.2, 63.8, { ticks: 4, exactTicks: true })).toMatchObject({ min: 30, max: 70, ticks: 4 });
    expect(niceMinMax(18.3, 24.7, { ticks: 4, exactTicks: true })).toMatchObject({ min: 18, max: 26, ticks: 4 });
  });

  it('prefers to start from zero when the shared ticks allow it', () => {
    expect(niceMinMax(41.2, 100, { ticks: 5, exactTicks: true })).toMatchObject({ min: 0, max: 100, ticks: 5 });
  });

  it('keeps an end that must not move with shared ticks', () => {
    expect(niceMinMax(0, 87.3, { keepMin: true, ticks: 4, exactTicks: true })).toMatchObject({ min: 0, max: 100, ticks: 4 });
    expect(niceMinMax(52.3, 100, { keepMax: true, ticks: 4, exactTicks: true })).toEqual({
      min: 20,
      max: 100,
      ticks: 4,
    });
  });
});

// Upstream's #738 test cards: temperature 18.3–24.7 on the left, humidity 41.2–63.8 on the right
describe('niceYAxisRanges', () => {
  const axis = (options: Partial<ChartCardYAxis> = {}) =>
    ({ min_type: minmax_type.AUTO, max_type: minmax_type.AUTO, force_nice_scale: true, ...options }) as ChartCardYAxis;
  const temperature = { min: 18.3, max: 24.7 };
  const humidity = { min: 41.2, max: 63.8 };

  it('gives every axis the ticks of the first one', () => {
    expect(niceYAxisRanges([axis(), axis()], [temperature, humidity], [true, true])).toEqual([
      { min: 18, max: 26, interval: 2 },
      { min: 30, max: 70, interval: 10 },
    ]);
  });

  it('takes the ticks of the first axis with visible series', () => {
    expect(niceYAxisRanges([axis(), axis()], [{}, humidity], [false, true])).toEqual([
      {},
      { min: 40, max: 65, interval: 5 },
    ]);
  });

  it('keeps a fixed bound, and rounds a soft one', () => {
    const axes = [axis({ min_type: minmax_type.FIXED, min: 0 }), axis({ max_type: minmax_type.SOFT, max: 100 })];
    const ranges = [
      { min: 0, max: 24.7 },
      { min: 41.2, max: 100 },
    ];
    expect(niceYAxisRanges(axes, ranges, [true, true])).toEqual([
      { min: 0, max: 25, interval: 5 },
      { min: 0, max: 100, interval: 20 },
    ]);
  });

  it('keeps a bound set by an entity', () => {
    const axes = [axis({ max_type: minmax_type.ENTITY })];
    expect(niceYAxisRanges(axes, [{ min: 18.3, max: 24.7 }], [true])).toEqual([{ min: 18, max: 24.7 }]);
  });

  it('rounds a single axis without setting its ticks', () => {
    expect(niceYAxisRanges([axis()], [temperature], [true])).toEqual([{ min: 18, max: 26 }]);
  });

  it('leaves the axes without force_nice_scale, and those without data, alone', () => {
    expect(niceYAxisRanges([axis({ force_nice_scale: false }), axis()], [temperature, {}], [true, false])).toEqual([
      temperature,
      {},
    ]);
  });

  it('keeps the ticks of echarts_config.splitNumber', () => {
    const axes = [axis({ force_nice_scale: false, echarts_config: { splitNumber: 4 } }), axis()];
    expect(niceYAxisRanges(axes, [temperature, { min: 0.4, max: 23 }], [true, true])).toEqual([
      temperature,
      { min: 0, max: 40, interval: 10 },
    ]);
  });
});

describe('parseYAxisBound and applyYAxisBound', () => {
  const noHass = liveHass(() => undefined).hass;
  const bound = (value: unknown, data: number, isMin = false, hass = noHass) =>
    applyYAxisBound(isMin, data, parseYAxisBound(value as string, hass));

  it('keeps the formats the card already had', () => {
    expect(parseYAxisBound(undefined, noHass)).toEqual({ type: minmax_type.AUTO });
    expect(parseYAxisBound('auto', noHass)).toEqual({ type: minmax_type.AUTO });
    expect(parseYAxisBound(5, noHass)).toEqual({ value: 5, type: minmax_type.FIXED });
    expect(parseYAxisBound('~90', noHass)).toEqual({ value: 90, type: minmax_type.SOFT });
    expect(parseYAxisBound('|-20|', noHass)).toEqual({ value: -20, type: minmax_type.ABSOLUTE });
    expect(bound('auto', 32)).toBe(32);
    expect(bound('~90', 120, true)).toBe(90);
    expect(bound('~90', 60, true)).toBe(60);
    expect(bound('~40', 30)).toBe(40);
    expect(bound('~40', 60)).toBe(60);
    expect(bound('|+10|', 32)).toBe(42);
    expect(() => parseYAxisBound('nope', noHass)).toThrow('Bad yaxis min/max format: nope');
  });

  it('reads the whole number, and refuses anything else around it', () => {
    const values = (...bounds: string[]) => bounds.map((value) => parseYAxisBound(value, noHass).value);
    expect(values('~.5', '~-.5', '|.5|', '|+.25|', '~0.5')).toEqual([0.5, -0.5, 0.5, 0.25, 0.5]);
    expect(values('~ 5', '~5.', ' ~5 ', '| 10 |', '|- 20|')).toEqual([5, 5, 5, 10, -20]);
    ['~5%', '~5kWh', '~temp5', '|5%|', '|5', '~', '~.', '~1 2', '~1e3'].forEach((value) =>
      expect(() => parseYAxisBound(value, noHass), value).toThrow(`Bad yaxis min/max format: ${value}`),
    );
  });

  it('gives an EVAL: function the automatic bound and uses what it returns', () => {
    const cap = 'EVAL:function (max) { return Math.min(max, 200); }';
    expect(parseYAxisBound(cap, noHass).type).toBe(minmax_type.FUNCTION);
    expect(bound(cap, 150)).toBe(150);
    expect(bound(cap, 2000)).toBe(200);
    expect(bound('EVAL:function (min) { return Math.min(min, 0); }', 12, true)).toBe(0);
    expect(bound('  EVAL:function (min) { return Math.min(min, 0); }', -5, true)).toBe(-5);
  });

  it('lets the function read the states of the moment', () => {
    let state = '30';
    const hass = liveHass(
      () => ({ states: { 'input_number.max': { state } } }) as unknown as HomeAssistant,
    ).hass;
    const parsed = parseYAxisBound("EVAL:function () { return parseFloat(hass.states['input_number.max'].state); }", hass);
    expect(applyYAxisBound(false, 12, parsed)).toBe(30);
    state = '45';
    expect(applyYAxisBound(false, 12, parsed)).toBe(45);
  });

  it('keeps the automatic bound when the function returns no number', () => {
    expect(bound('EVAL:function () { return undefined; }', 12)).toBe(12);
    expect(bound("EVAL:function () { return 'abc'; }", 12)).toBe(12);
    expect(bound('EVAL:function () { return NaN; }', 12)).toBe(12);
    expect(bound('EVAL:function () { return null; }', 12)).toBe(12);
    expect(bound("EVAL:function () { return ''; }", 12)).toBe(12);
    expect(bound('EVAL:function () { return "25"; }', 12)).toBe(25);
  });

  it('keeps the automatic bound when the function throws', () => {
    expect(bound('EVAL:function () { return hass.states.x.y; }', 12)).toBe(12);
  });

  it('runs a [[[ ]]] body with the automatic bound as `value`', () => {
    const cap = '[[[ return Math.min(value, 200); ]]]';
    expect(parseYAxisBound(cap, noHass).type).toBe(minmax_type.FUNCTION);
    expect(bound(cap, 150)).toBe(150);
    expect(bound(cap, 2000)).toBe(200);
    expect(bound('[[[ return 5 ]]]', 12)).toBe(5);
  });

  it('takes an EVAL: that gives a number as a fixed bound, and refuses anything else', () => {
    expect(parseYAxisBound('EVAL:2 * 21', noHass)).toEqual({ value: 42, type: minmax_type.FIXED });
    expect(() => parseYAxisBound("EVAL:'x'", noHass)).toThrow("Bad yaxis min/max format: EVAL:'x'");
  });
});

describe('an entity as y-axis bound', () => {
  let state: string | undefined = '30';
  const tracked = liveHass(
    () =>
      ({
        states: state === undefined ? {} : { 'input_number.chart_max': { state } },
      }) as unknown as HomeAssistant,
  );

  it('uses the state of the entity of the moment, and follows it', () => {
    const parsed = parseYAxisBound('input_number.chart_max', tracked.hass);
    expect(parsed.type).toBe(minmax_type.ENTITY);
    state = '30';
    expect(applyYAxisBound(false, 12, parsed)).toBe(30);
    state = '45.5';
    expect(applyYAxisBound(false, 12, parsed)).toBe(45.5);
    expect([...tracked.entities]).toEqual(['input_number.chart_max']);
  });

  it('keeps the automatic bound while the state is not a number or the entity is missing', () => {
    const parsed = parseYAxisBound(' input_number.chart_max ', tracked.hass);
    state = 'unavailable';
    expect(applyYAxisBound(true, 12, parsed)).toBe(12);
    state = undefined;
    expect(applyYAxisBound(true, 12, parsed)).toBe(12);
  });

  it('does not take numbers or other strings for entities', () => {
    expect(() => parseYAxisBound('12.5', tracked.hass)).toThrow('Bad yaxis min/max format: 12.5');
    expect(() => parseYAxisBound('sensor', tracked.hass)).toThrow('Bad yaxis min/max format: sensor');
    expect(parseYAxisBound('sensor.power_2', tracked.hass).type).toBe(minmax_type.ENTITY);
  });
});

describe('an entity in a soft or relative y-axis bound', () => {
  let state: string | undefined = '30';
  const tracked = liveHass(
    () =>
      ({
        states: state === undefined ? {} : { 'input_number.bound': { state } },
      }) as unknown as HomeAssistant,
  );
  const bound = (value: string, data: number, isMin = false) =>
    applyYAxisBound(isMin, data, parseYAxisBound(value, tracked.hass));

  it('takes `~<entity_id>` as a soft bound at the state of the entity', () => {
    state = '30';
    expect(parseYAxisBound('~input_number.bound', tracked.hass).type).toBe(minmax_type.SOFT);
    expect(bound('~input_number.bound', 12)).toBe(30);
    expect(bound('~input_number.bound', 50)).toBe(50);
    expect(bound('~input_number.bound', 40, true)).toBe(30);
    expect(bound('~input_number.bound', 12, true)).toBe(12);
    expect(bound('~-input_number.bound', -50, true)).toBe(-50);
    expect(bound('~-input_number.bound', 12, true)).toBe(-30);
    expect(bound('~+input_number.bound', 12)).toBe(30);
    state = '45';
    expect(bound('~input_number.bound', 12)).toBe(45);
    expect([...tracked.entities]).toEqual(['input_number.bound']);
  });

  it('takes `|<entity_id>|` with or without a sign as an offset by the state of the entity', () => {
    state = '10';
    expect(parseYAxisBound('|+input_number.bound|', tracked.hass).type).toBe(minmax_type.ABSOLUTE);
    expect(bound('|+input_number.bound|', 32)).toBe(42);
    expect(bound('|input_number.bound|', 32)).toBe(42);
    expect(bound('|-input_number.bound|', 32, true)).toBe(22);
  });

  it('keeps the automatic bound while the state is not a number', () => {
    state = 'unavailable';
    expect(bound('~input_number.bound', 12)).toBe(12);
    expect(bound('|-input_number.bound|', 12)).toBe(12);
    state = undefined;
    expect(bound('~input_number.bound', 12)).toBe(12);
  });

  it('refuses what is neither a number nor an entity', () => {
    expect(() => parseYAxisBound('~sensor', tracked.hass)).toThrow('Bad yaxis min/max format: ~sensor');
    expect(() => parseYAxisBound('|+sensor.a', tracked.hass)).toThrow('Bad yaxis min/max format: |+sensor.a');
    expect(() => parseYAxisBound('~-+sensor.a', tracked.hass)).toThrow('Bad yaxis min/max format: ~-+sensor.a');
  });
});
