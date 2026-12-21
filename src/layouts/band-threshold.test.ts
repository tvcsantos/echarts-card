import { describe, expect, it } from 'vitest';
import * as echarts from 'echarts';
import { HomeAssistant } from 'custom-card-helpers';
import { bandMinMax, buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints, RangePoint } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

// color_threshold on a rangeArea band: the band and its lower edge are colored by their values on the y axis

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
const THRESHOLDS = [
  { value: 0, color: '#0000ff' },
  { value: 20, color: '#ff0000' },
];

type Serie = Partial<ChartCardSeriesConfig>;

// The band as `invert` draws it: each edge negated
const invertBand = (band: RangePoint[]): RangePoint[] =>
  band.map(([x, edges]) => [x, edges.map((edge) => (edge === null ? null : -edge)) as RangePoint[1]]);

function makeConfig(series: Serie[]): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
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
  } as unknown as ChartCardConfig;
}

const hass = {
  states: {},
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;

function renderData(config: ChartCardConfig, band = BAND): ChartRenderData {
  const graph = config.series_in_graph;
  const brush = config.series_in_brush;
  const ranges = (series: ChartCardSeriesConfig[]) =>
    series.map((serie) => (serie.type === 'rangeArea' ? band : undefined));
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: graph.map(() => '#ff9800'),
    brushColors: brush.map(() => '#ff9800'),
    series: graph.map((serie) => (serie.type === 'rangeArea' ? [] : POINTS)),
    ranges: ranges(graph),
    brushSeries: brush.map((serie) => (serie.type === 'rangeArea' ? [] : POINTS)),
    brushRanges: ranges(brush),
    values: [],
    // The history of a band is the value of its header: not what the band draws
    seriesMinMax: graph.map(() => ({ min: 100, max: 200 })),
    brushMinMax: brush.map(() => ({ min: 100, max: 200 })),
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 2 * H,
  };
}

interface VisualMap {
  seriesIndex: number;
  min: number;
  max: number;
}

// The ids of the series each visualMap colors, with its range
function colored(series: Serie[], band = BAND) {
  const config = makeConfig(series);
  const option = buildChartOption(config, hass, undefined, renderData(config, band));
  return [option.visualMap ?? []]
    .flat()
    .map(({ seriesIndex, min, max }: VisualMap) => ({ id: option.series[seriesIndex].id, min, max }));
}

describe('bandMinMax', () => {
  it('spans both edges of every point', () => {
    expect(bandMinMax(BAND)).toEqual({ min: 8, max: 14 });
  });

  it('gives the values as the config does, before `invert`', () => {
    expect(bandMinMax(invertBand(BAND), true)).toEqual({ min: 8, max: 14 });
  });

  it('skips the gaps, and is empty without values', () => {
    expect(bandMinMax([[START, [null, null]], ...BAND])).toEqual({ min: 8, max: 14 });
    expect(bandMinMax([[START, [null, null]]])).toEqual({});
    expect(bandMinMax(undefined)).toEqual({});
  });
});

describe('color_threshold on a band', () => {
  it('colors the band and its lower edge, over the values the band draws', () => {
    expect(colored([{ type: 'rangeArea', thresholds: THRESHOLDS }])).toEqual([
      { id: 'main-0-low', min: 8, max: 14 },
      { id: 'main-0', min: 8, max: 14 },
    ]);
  });

  it('goes by the drawn values of an inverted band', () => {
    const inverted = invertBand(BAND);
    expect(colored([{ type: 'rangeArea', invert: true, thresholds: THRESHOLDS }], inverted)).toEqual([
      { id: 'main-0-low', min: -14, max: -8 },
      { id: 'main-0', min: -14, max: -8 },
    ]);
  });

  it('colors the band of the brush too', () => {
    const show = { in_brush: true };
    expect(colored([{ type: 'rangeArea', thresholds: THRESHOLDS, show } as Serie]).map(({ id }) => id)).toEqual([
      'main-0-low',
      'main-0',
      'brush-0-low',
      'brush-0',
    ]);
  });

  it('leaves a band without color_threshold in its color', () => {
    expect(colored([{ type: 'rangeArea' }])).toEqual([]);
  });
});

// What the card relies on: ECharts lays the colors of a stacked line's visualMap out along the y axis, by value
describe("ECharts' colors of a stacked band", () => {
  it('fill the band with one gradient laid out on the y axis', () => {
    // A 0–100 y axis 300px high, a band from 20–30 to 60–70, blue at 0 and red at 100
    const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 400, height: 300 });
    const lows = [
      [0, 20],
      [1, 60],
    ];
    const heights = [
      [0, 10],
      [1, 10],
    ];
    const option: echarts.EChartsCoreOption = {
      animation: false,
      grid: { top: 0, bottom: 0, left: 0, right: 0 },
      xAxis: { type: 'value', min: 0, max: 1, show: false },
      yAxis: { type: 'value', min: 0, max: 100, show: false },
      visualMap: [0, 1].map((seriesIndex) => ({
        type: 'continuous',
        show: false,
        dimension: 1,
        seriesIndex,
        min: 0,
        max: 100,
        inRange: { color: ['#0000ff', '#ff0000'] },
      })),
      series: [
        { type: 'line', stack: 'b', stackStrategy: 'all', data: lows, showSymbol: false },
        { type: 'line', stack: 'b', stackStrategy: 'all', data: heights, areaStyle: {}, showSymbol: false },
      ],
    };
    chart.setOption(option);
    const svg = chart.renderToSVGString();
    chart.dispose();
    // The band: 30 to 70 on top, 20 to 60 under it
    const band = svg.match(/<path d="M0 210L400 90L400 120L0 240Z" fill="url\(#([^)]+)\)"/);
    expect(band).not.toBeNull();
    // In the chart's own pixels, from the top of the axis to its bottom (a little past them), red on top
    const gradient = svg.match(new RegExp(`<linearGradient ([^>]*) id="${band?.[1]}">([\\s\\S]*?)</linearGradient>`));
    expect(gradient?.[1]).toBe('gradientUnits="userSpaceOnUse" x1="0" y1="-10" x2="0" y2="310"');
    const colors = [...(gradient?.[2] ?? '').matchAll(/stop-color="([^"]+)"/g)].map(([, color]) => color);
    expect([colors[0], colors.at(-1)]).toEqual(['rgb(255,0,0)', 'rgb(0,0,255)']);
  });
});
