import { describe, expect, it } from 'vitest';
import * as echarts from 'echarts';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { getPercentFromValue, seriesShowWithDefaults } from '../utils/utils';

const GREEN = '#00ff00';
const RED = '#ff0000';
const hass = { states: {}, locale: { language: 'en', number_format: 'language', time_format: '24' } } as unknown as HomeAssistant;

// The option of a chart of one series, whose thresholds turn red at 50
function build(serie: Partial<ChartCardSeriesConfig>, chart_type?: string, value = 0, minMax?: { min: number; max: number }) {
  const full = {
    entity: 'sensor.a',
    index: 0,
    thresholds: [
      { value: 0, color: GREEN },
      { value: 50, color: RED },
    ],
    ...serie,
    show: seriesShowWithDefaults(undefined),
  } as unknown as ChartCardSeriesConfig;
  const config = {
    type: 'custom:echarts-ha-card',
    graph_span: '4h',
    chart_type,
    series: [full],
    series_in_graph: [full],
    series_in_brush: [],
  } as unknown as ChartCardConfig;
  const data = {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#0000ff'],
    brushColors: [],
    resolveColor: (color: string) => color,
    series: [[[0, value]]],
    brushSeries: [],
    values: [value],
    seriesMinMax: minMax ? [minMax] : [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: 0,
    xMax: 1,
  } as unknown as ChartRenderData;
  return buildChartOption(config, hass, undefined, data);
}

describe('color_threshold of a column series', () => {
  // The color of a column, whose `value` is the one drawn
  const color = (value: number, serie: Partial<ChartCardSeriesConfig> = {}) =>
    build({ type: 'column', ...serie }).series[0].itemStyle.color({ value: [0, value] });

  it('compares the value of the series, also when invert draws it below zero', () => {
    expect([color(10), color(80)]).toEqual([GREEN, RED]);
    expect([color(-10, { invert: true }), color(-80, { invert: true })]).toEqual([GREEN, RED]);
  });
});

describe('color_threshold of a radialBar', () => {
  const color = (value: number, serie: Partial<ChartCardSeriesConfig> = {}) => {
    const option = build(serie, 'radialBar', getPercentFromValue(value, serie.min, serie.max));
    return option.series.find((s: any) => s.id === 'main-0').data[0].itemStyle.color;
  };

  it('compares the value of the series, which is drawn as a percentage of min..max', () => {
    expect([color(40), color(60)]).toEqual([GREEN, RED]);
    expect([color(40, { max: 1000 }), color(80, { max: 1000 })]).toEqual([GREEN, RED]);
    expect([color(30, { min: -100 }), color(60, { min: -100 })]).toEqual([GREEN, RED]);
  });
});

// #4: without a finite end in its visualMap, ECharts throws on a line
describe('color_threshold of a series of one value', () => {
  const visualMap = (serie: Partial<ChartCardSeriesConfig>, value = 50) =>
    [build(serie, undefined, value, { min: value, max: value }).visualMap].flat()[0];

  // The colors ECharts gives a line of `value`s, or the area under it, with the card's visualMap
  const drawn = (type: 'line' | 'area', value: number, serie: Partial<ChartCardSeriesConfig> = {}) => {
    const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 400, height: 300 });
    const shown = serie.invert ? -value : value;
    try {
      chart.setOption({
        animation: false,
        xAxis: { type: 'value', show: false },
        yAxis: { type: 'value', show: false },
        visualMap: [visualMap({ type, opacity: 1, ...serie }, value)],
        series: [{ type: 'line', data: [[0, shown], [1, shown]], showSymbol: false, ...(type === 'area' && { areaStyle: {} }) }],
      });
      const stops = [...chart.renderToSVGString().matchAll(/<stop [^>]*stop-color="([^"]+)"[^>]*>/g)];
      return { colors: [...new Set(stops.map(([, color]) => color.replace(/ /g, '')))], seeThrough: stops.some(([stop]) => stop.includes('stop-opacity="0"')) };
    } finally {
      chart.dispose();
    }
  };

  for (const type of ['line', 'area'] as const) {
    it(`draws the whole ${type} in the color of its value`, () => {
      const red = { colors: ['rgb(255,0,0)'], seeThrough: false };
      const green = { colors: ['rgb(0,255,0)'], seeThrough: false };
      expect(drawn(type, 50)).toEqual(red);
      expect(drawn(type, 0)).toEqual(green);
      expect(drawn(type, -20)).toEqual(green);
      expect(drawn(type, 50, { invert: true })).toEqual(red);
    });
  }

  it('keeps the opacity of the series', () => {
    expect(visualMap({ type: 'area', opacity: 0.3 }).pieces[0].color).toBe('rgba(255, 0, 0, 0.3)');
  });

  it('is for lines and areas: columns and candles have none', () => {
    expect([visualMap({ type: 'column' }), visualMap({ type: 'candlestick' })]).toEqual([undefined, undefined]);
  });
});
