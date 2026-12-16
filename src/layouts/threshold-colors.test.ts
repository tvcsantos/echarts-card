import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { getPercentFromValue, seriesShowWithDefaults } from '../utils/utils';

const GREEN = '#00ff00';
const RED = '#ff0000';
const hass = { states: {}, locale: { language: 'en', number_format: 'language', time_format: '24' } } as unknown as HomeAssistant;

// The option of a chart of one series, whose thresholds turn red at 50
function build(serie: Partial<ChartCardSeriesConfig>, chart_type?: string, value = 0) {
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
    type: 'custom:echarts-card',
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
    seriesMinMax: [],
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
