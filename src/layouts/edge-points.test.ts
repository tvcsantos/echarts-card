import { describe, expect, it } from 'vitest';
import * as echarts from 'echarts';
import { HomeAssistant } from 'custom-card-helpers';
import { keepEdgePoints } from './edge-points';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const at = (hours: number) => START + hours * H;

describe('keepEdgePoints', () => {
  it('adds the times of the points before and after each point, its own at the ends', () => {
    const series = [
      {
        type: 'line',
        data: [
          [at(0), 1],
          [at(1), 2],
          [at(2), 3],
        ],
      },
    ];
    keepEdgePoints(series);
    expect(series[0].data).toEqual([
      [at(0), 1, at(0), at(1)],
      [at(1), 2, at(0), at(2)],
      [at(2), 3, at(1), at(2)],
    ]);
    expect(series[0]).toMatchObject({ encode: { x: [0, 2, 3], y: 1 } });
  });

  it('puts them after the values data_generator added, at the same place in every point', () => {
    const series = [
      {
        type: 'bar',
        data: [
          [at(0), 1, 'a', 'b'],
          [at(1), 2],
        ],
      },
    ];
    keepEdgePoints(series);
    expect(series[0].data).toEqual([
      [at(0), 1, 'a', 'b', at(0), at(1)],
      [at(1), 2, undefined, undefined, at(0), at(1)],
    ]);
    expect(series[0]).toMatchObject({ encode: { x: [0, 4, 5], y: 1 } });
  });

  it('keeps the options of a point given as an object', () => {
    const series = [{ type: 'bar', data: [{ value: [at(0), 1], itemStyle: { color: 'red' } }, [at(1), 2]] }];
    keepEdgePoints(series);
    expect(series[0].data[0]).toEqual({ value: [at(0), 1, at(0), at(1)], itemStyle: { color: 'red' } });
  });

  it("keeps the y values of a candle, and leaves the brush's series and the others alone", () => {
    const candles = {
      type: 'candlestick',
      encode: { x: 0, y: [1, 2, 3, 4] },
      data: [
        [at(0), 1, 2, 0, 3],
        [at(1), 2, 3, 1, 4],
      ],
    };
    const brush = {
      type: 'line',
      xAxisIndex: 1,
      data: [
        [at(0), 1],
        [at(1), 2],
      ],
    };
    const marker = { type: 'line', data: [] };
    keepEdgePoints([candles, brush, marker]);
    expect(candles.encode).toEqual({ x: [0, 5, 6], y: [1, 2, 3, 4] });
    expect(brush).toEqual({
      type: 'line',
      xAxisIndex: 1,
      data: [
        [at(0), 1],
        [at(1), 2],
      ],
    });
    expect(marker).toEqual({ type: 'line', data: [] });
  });
});

// ECharts' data of a series, as far as read here
interface SeriesData {
  count(): number;
  mapDimension(dim: string): string;
  get(dim: string, index: number): number;
}
type Model = { eachSeries(cb: (serie: { getData(): SeriesData }) => void): void };

// What ECharts keeps of each series once its dataZoom left the points out of the window
function kept(option: echarts.EChartsCoreOption): number[][] {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 600, height: 400 });
  chart.setOption(option);
  const result: number[][] = [];
  (chart as unknown as { getModel(): Model }).getModel().eachSeries((serie) => {
    const data = serie.getData();
    const x = data.mapDimension('x');
    result.push(Array.from({ length: data.count() }, (_, i) => (data.get(x, i) - START) / H));
  });
  chart.dispose();
  return result;
}

function makeConfig(serie: Partial<ChartCardSeriesConfig>, extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = [
    { entity: 'sensor.s0', ...serie, index: 0, show: seriesShowWithDefaults(serie.show) } as ChartCardSeriesConfig,
  ];
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '1d',
    series: all,
    series_in_graph: all.filter((s) => s.show.in_chart),
    series_in_brush: all.filter((s) => s.show.in_brush),
    ...extra,
  } as unknown as ChartCardConfig;
}

const hass = {
  states: {},
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;

const HOURLY: EntityCachePoints = Array.from({ length: 24 }, (_, i) => [at(i), i]);

function renderData(extra: Partial<ChartRenderData>): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000'],
    brushColors: ['#ff0000'],
    series: [HOURLY],
    brushSeries: [HOURLY],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: at(0),
    xMax: at(24),
    ...extra,
  };
}

describe('the points just outside a window', () => {
  it('are kept by the brush, so the line reaches its edges', () => {
    const config = makeConfig({ show: { in_brush: true } as ChartCardSeriesConfig['show'] });
    const option = buildChartOption(config, hass, undefined, renderData({ brushWindow: [at(5.5), at(8.5)] }));
    const [main, brush] = kept(option);
    expect(main).toEqual([5, 6, 7, 8, 9]);
    // The brush shows them all
    expect(brush).toHaveLength(24);
  });

  it('are kept by the brush over a window without points, so the chart is not empty', () => {
    const config = makeConfig({ type: 'column', show: { in_brush: true } as ChartCardSeriesConfig['show'] });
    const option = buildChartOption(config, hass, undefined, renderData({ brushWindow: [at(5.25), at(5.75)] }));
    expect(kept(option)[0]).toEqual([5, 6]);
  });

  it('are kept by the zoom with downsample, which leaves the others out', () => {
    const config = makeConfig({}, { layout: 'modern', downsample: true });
    const option = buildChartOption(config, hass, undefined, renderData({ zoomWindow: [at(5.25), at(5.75)] }));
    expect(kept(option)[0]).toEqual([5, 6]);
  });

  it('are not needed by the zoom without downsample, which keeps every point', () => {
    const config = makeConfig({}, { layout: 'modern' });
    const option = buildChartOption(config, hass, undefined, renderData({ zoomWindow: [at(5.25), at(5.75)] }));
    expect(option.series[0].encode).toBeUndefined();
    expect(kept(option)[0]).toHaveLength(24);
  });
});
