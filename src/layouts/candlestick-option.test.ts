import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import echarts from '../card/echarts';
import { buildChartOption, CANDLE_DOWN_COLOR, CANDLE_UP_COLOR, ChartRenderData } from './chart-options';
import { CandlePoint, ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';
import { invertCandles } from '../series/candlestick';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();

const CANDLES: CandlePoint[] = [
  [START, [10, 14, 9, 12]],
  [START + H, [12, 13, 7, 8]],
  [START + 2 * H, [null, null, null, null]],
  [START + 3 * H, [8, 11, 8, 11]],
];

function makeConfig(series: Partial<ChartCardSeriesConfig>[], extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
        group_by: { func: 'last', duration: '1h', fill: 'last' },
        ...serie,
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '4h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: all.filter((serie) => serie.show.in_brush),
    ...extra,
  } as unknown as ChartCardConfig;
}

function makeHass(config: ChartCardConfig): HomeAssistant {
  const states = Object.fromEntries(
    config.series.map((serie) => [
      serie.entity,
      { entity_id: serie.entity, state: '8', attributes: { unit_of_measurement: 'c€' } },
    ]),
  );
  return {
    states,
    locale: { language: 'en', number_format: 'language', time_format: '24' },
  } as unknown as HomeAssistant;
}

function renderData(candles: (CandlePoint[] | undefined)[], extra: Partial<ChartRenderData> = {}): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000', '#00ff00'],
    brushColors: ['#ff0000'],
    series: candles.map(() => []),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START - H / 2,
    xMax: START + 3.5 * H,
    candles,
    ...extra,
  };
}

describe('candlestick series', () => {
  it("is ECharts' candlestick series on the time axis, open, close, low and high", () => {
    const config = makeConfig([{ type: 'candlestick' }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([CANDLES]));
    const [candles] = option.series;
    expect(candles.type).toBe('candlestick');
    expect(candles.id).toBe('main-0');
    expect(candles.data).toEqual([
      [START, 10, 12, 9, 14],
      [START + H, 12, 8, 7, 13],
      [START + 2 * H, '-', '-', '-', '-'],
      [START + 3 * H, 8, 11, 8, 11],
    ]);
    expect(candles.itemStyle).toMatchObject({
      color: CANDLE_UP_COLOR,
      color0: CANDLE_DOWN_COLOR,
      borderColor: CANDLE_UP_COLOR,
      borderColor0: CANDLE_DOWN_COLOR,
      borderWidth: 1,
    });
  });

  it('takes its colors and the width of its wick from the config', () => {
    const config = makeConfig([
      { type: 'candlestick', stroke_width: 2, echarts_config: { itemStyle: { color: '#2196f3', color0: '#ff9800' } } },
    ]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([CANDLES]));
    expect(option.series[0].itemStyle).toMatchObject({ color: '#2196f3', color0: '#ff9800', borderWidth: 2 });
  });

  it('lists the open, high, low and close in the tooltip, as the config gives them, and the change in percent', () => {
    const config = makeConfig([{ type: 'candlestick', invert: true }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([invertCandles(CANDLES)]));
    const html: string = option.tooltip.formatter([{ seriesId: 'main-0', value: [START + H, -12] }]);
    const values = [...html.matchAll(/<span>(\w+)<\/span><strong>([^<]*)<\/strong>/g)].map((m) => `${m[1]} ${m[2]}`);
    expect(values).toEqual(['Open 12 c€', 'High 13 c€', 'Low 7 c€', 'Close 8 c€', 'Change -33.3%']);
  });

  it('has no row in the tooltip in a gap', () => {
    const config = makeConfig([{ type: 'candlestick' }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([CANDLES]));
    expect(option.tooltip.formatter([{ seriesId: 'main-0', value: [START + 2 * H, null] }])).not.toContain('Open');
  });

  it('is drawn by ECharts, in the chart and in the brush', () => {
    const config = makeConfig([{ type: 'candlestick', show: { in_brush: true } as ChartCardSeriesConfig['show'] }], {
      experimental: { brush: true },
    } as Partial<ChartCardConfig>);
    const option = buildChartOption(
      config,
      makeHass(config),
      undefined,
      renderData([CANDLES], { brushCandles: [CANDLES], brushWindow: [START, START + 3 * H] }),
    );
    expect(option.series.map((s: { type: string }) => s.type)).toEqual(['candlestick', 'candlestick']);
    const chart = echarts.init(null as unknown as HTMLElement, undefined, {
      renderer: 'svg',
      ssr: true,
      width: 600,
      height: 400,
    });
    chart.setOption(option);
    const svg = chart.renderToSVGString();
    // A candle that closed higher, and one that closed lower
    expect(svg.toLowerCase()).toContain(CANDLE_UP_COLOR.toLowerCase());
    expect(svg.toLowerCase()).toContain(CANDLE_DOWN_COLOR.toLowerCase());
    chart.dispose();
  });
});
