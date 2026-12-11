import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from './types';
import { seriesShowWithDefaults } from './utils';
import { headerIsLegend, MODERN_BAR_RADIUS, MODERN_STROKE_WIDTH } from './layouts/modern';
import { withCardDefaults } from './card-defaults';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const POINTS: EntityCachePoints = [
  [START, 10],
  [START + H, 12],
  [START + 2 * H, 8],
];

function makeConfig(series: Partial<ChartCardSeriesConfig>[], extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
        ...serie,
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-card',
    graph_span: '4h',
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

function renderData(count: number): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000', '#00ff00', '#0000ff'].slice(0, count),
    brushColors: [],
    series: Array.from({ length: count }, () => POINTS),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 3 * H,
  };
}

const option = (series: Partial<ChartCardSeriesConfig>[], extra: Partial<ChartCardConfig> = {}) =>
  buildChartOption(makeConfig(series, extra), hass, undefined, renderData(series.length));

describe('layout: modern', () => {
  it('draws thin lines, unless the series sets its stroke_width', () => {
    const modern = option([{ type: 'line' }, { type: 'line', stroke_width: 4 }], { layout: 'modern' });
    expect(modern.series.map((serie: any) => serie.lineStyle.width)).toEqual([MODERN_STROKE_WIDTH, 4]);
    const classic = option([{ type: 'line' }], { layout: 'classic' });
    expect(classic.series[0].lineStyle.width).toBe(5);
  });

  it('fades areas out towards the bottom, in their own color', () => {
    const [area] = option([{ type: 'area' }], { layout: 'modern' }).series;
    expect(area.areaStyle.color.type).toBe('linear');
    expect(area.areaStyle.color.colorStops).toEqual([
      { offset: 0, color: 'rgba(255, 0, 0, 0.5)' },
      { offset: 1, color: 'rgba(255, 0, 0, 0)' },
    ]);
    const [own] = option([{ type: 'area', opacity: 0.8 }], { layout: 'modern' }).series;
    expect(own.areaStyle.color.colorStops[0].color).toBe('rgba(255, 0, 0, 0.8)');
    const [classic] = option([{ type: 'area' }]).series;
    expect(classic.areaStyle.color).toBeUndefined();
  });

  it('leaves the color of an area with color_threshold to its thresholds', () => {
    const thresholds = [{ value: 0, color: '#000000' }] as unknown as ChartCardSeriesConfig['thresholds'];
    const [area] = option([{ type: 'area', thresholds }], { layout: 'modern' }).series;
    expect(area.areaStyle.color).toBeUndefined();
  });

  it('rounds the end of the columns, not of stacked ones', () => {
    const [column] = option([{ type: 'column' }], { layout: 'modern' }).series;
    expect(column.itemStyle.borderRadius).toEqual([MODERN_BAR_RADIUS, MODERN_BAR_RADIUS, 0, 0]);
    const [inverted] = option([{ type: 'column', invert: true }], { layout: 'modern' }).series;
    expect(inverted.itemStyle.borderRadius).toEqual([0, 0, MODERN_BAR_RADIUS, MODERN_BAR_RADIUS]);
    const [stacked] = option([{ type: 'column' }], { layout: 'modern', stacked: true }).series;
    expect(stacked.itemStyle.borderRadius).toBeUndefined();
  });

  it('draws faint solid grid lines and axes without lines or ticks', () => {
    const modern = option([{ type: 'line' }], { layout: 'modern' });
    expect(modern.xAxis[0].axisLine.show).toBe(false);
    expect(modern.xAxis[0].axisTick.show).toBe(false);
    expect(modern.xAxis[0].axisLabel.fontSize).toBe(11);
    expect(modern.yAxis[0].splitLine.lineStyle.type).toBe('solid');
    const classic = option([{ type: 'line' }], { layout: 'classic' });
    expect(classic.xAxis[0].axisLine.show).toBe(true);
    expect(classic.yAxis[0].splitLine.lineStyle.type).toBe('dashed');
  });
});

describe('z_index', () => {
  it('draws a series with a higher z_index in front of the others', () => {
    const series = option([{ type: 'area', z_index: 1 }, { type: 'column' }, { type: 'line', z_index: -1 }]).series;
    expect(series.map((serie: any) => serie.z)).toEqual([3, undefined, 1]);
  });
});

describe('modern_tooltip', () => {
  it("is the card's tooltip, unless enabled is false", () => {
    expect(option([{ type: 'line' }]).tooltip.formatter).toBeTypeOf('function');
    expect(option([{ type: 'line' }], { modern_tooltip: { enabled: false } }).tooltip.formatter).toBeUndefined();
  });

  it('writes the time with time_format', () => {
    const tooltip = option([{ type: 'line' }], { modern_tooltip: { time_format: '[at] HH:mm' } }).tooltip;
    const html = tooltip.formatter([{ seriesId: 'main-0', value: [START + H, 12], axisValue: START + H }]);
    expect(html).toContain('at 01:00');
  });
});

describe('headerIsLegend', () => {
  it('is true with the modern layout when the header shows the state of every series of the chart', () => {
    expect(headerIsLegend(makeConfig([{}, {}], withCardDefaults({}) as Partial<ChartCardConfig>))).toBe(true);
  });

  it('is false with another layout, without the states, or when a series is not in the header', () => {
    const states = { show: true, show_states: true };
    expect(headerIsLegend(makeConfig([{}], { layout: 'classic', header: states }))).toBe(false);
    expect(headerIsLegend(makeConfig([{}], { layout: 'modern', header: { show: true } }))).toBe(false);
    expect(headerIsLegend(makeConfig([{}, { show: { in_header: false } as ChartCardSeriesConfig['show'] }], { layout: 'modern', header: states }))).toBe(
      false,
    );
  });
});
