import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints, RangePoint } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const POINTS: EntityCachePoints = [
  [START, 10],
  [START + H, 12],
];
const BAND: RangePoint[] = [
  [START, [8, 12]],
  [START + H, [9, 14]],
];

type Serie = Partial<ChartCardSeriesConfig>;

function makeConfig(series: Serie[], extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${serie.compare_of ?? index}`,
        group_by: { func: 'raw', duration: '1h', fill: 'last' },
        ...serie,
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '2h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: all.filter((serie) => serie.show.in_brush),
    ...extra,
  } as unknown as ChartCardConfig;
}

const hass = {
  states: {},
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;

function renderData(config: ChartCardConfig, extra: Partial<ChartRenderData> = {}): ChartRenderData {
  const graph = config.series_in_graph;
  const brush = config.series_in_brush;
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: graph.map(() => '#ff0000'),
    brushColors: brush.map(() => '#ff0000'),
    series: graph.map((serie) => (serie.type === 'rangeArea' ? [] : POINTS)),
    ranges: graph.map((serie) => (serie.type === 'rangeArea' ? BAND : undefined)),
    brushSeries: brush.map(() => POINTS),
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 2 * H,
    ...extra,
  };
}

// The `z` the card's echarts_config gave each series of the chart, by its id
function zOf(
  series: Serie[],
  list: unknown[],
  extra: Partial<ChartCardConfig> = {},
  data: Partial<ChartRenderData> = {},
) {
  const config = makeConfig(series, { echarts_config: { series: list }, ...extra });
  const option = buildChartOption(config, hass, undefined, renderData(config, data));
  return Object.fromEntries(option.series.map((s: { id: string; z?: number }) => [s.id, s.z]));
}

const COPY = { stroke_dash: 4 } as Serie;

describe("the card's echarts_config.series list", () => {
  it('gives each series the item at its place in the config, and its compared copies too', () => {
    const series = [{}, {}, { ...COPY, compare_of: 0 }, { ...COPY, compare_of: 1 }];
    // The chart's series: Consumption, Consumption (-1d), Production, Production (-1d)
    expect(zOf(series, [{ z: 10 }, { z: 20 }])).toEqual({ 'main-0': 10, 'main-2': 10, 'main-1': 20, 'main-3': 20 });
  });

  it('keeps the items on the same series with comparing on or off', () => {
    const on = zOf([{}, {}, { ...COPY, compare_of: 0 }, { ...COPY, compare_of: 1 }], [{ z: 10 }, { z: 20 }]);
    const off = zOf([{}, {}], [{ z: 10 }, { z: 20 }]);
    expect([on['main-0'], on['main-1']]).toEqual([off['main-0'], off['main-1']]);
  });

  it("counts a band once: its lower edge doesn't take an item", () => {
    const z = zOf([{ type: 'rangeArea' }, {}], [{ z: 10 }, { z: 20 }]);
    expect(z['main-0']).toBe(10);
    expect(z['main-0-low']).not.toBe(20);
    expect(z['main-1']).toBe(20);
  });

  it('gives the brush series the items after those of the chart, then the now marker', () => {
    const inBrush = { show: { in_brush: true } as ChartCardSeriesConfig['show'] };
    const now = { now: { x: START + H, color: '#000' } } as unknown as Partial<ChartRenderData>;
    const z = zOf([{}, inBrush], [{ z: 10 }, { z: 20 }, { z: 30 }, { z: 40 }], {}, now);
    expect(z).toMatchObject({ 'main-0': 10, 'main-1': 20, 'brush-0': 30, annotations: 40 });
  });

  it('adds the items past those as series of their own, after the card', () => {
    const config = makeConfig([{}], {
      echarts_config: { series: [{ z: 10 }, { id: 'mine', type: 'line', data: [] }] },
    });
    const option = buildChartOption(config, hass, undefined, renderData(config));
    expect(option.series.map((s: { id: string }) => s.id)).toEqual(['main-0', 'mine']);
  });

  it('still applies a single object to every series', () => {
    const series = [{}, { ...COPY, compare_of: 0 }];
    const config = makeConfig(series, { echarts_config: { series: { z: 7 } } });
    const option = buildChartOption(config, hass, undefined, renderData(config));
    expect(option.series.map((s: { z?: number }) => s.z)).toEqual([7, 7]);
  });
});
