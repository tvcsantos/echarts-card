import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { withoutStyled } from '../data/compare';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { ChartCardCompareStyle } from '../types/types-config';
import { seriesShowWithDefaults } from '../utils/utils';
import { buildChartOption, ChartRenderData, comparedSeries } from './chart-options';

const START = new Date(2026, 11, 7).getTime();
const hass = { states: {}, locale: { language: 'en' } } as unknown as HomeAssistant;

// A series and its previous period with this look, as compareSeries makes it
const config = (type: ChartCardSeriesConfig['type'], look: ChartCardCompareStyle, extra: object = {}, own: object = {}) => {
  const serie = (more: object) => ({ entity: 'sensor.a', name: 'A', type, show: seriesShowWithDefaults(undefined), ...own, ...more });
  const series = [serie({ index: 0 }), serie({ index: 1, offset: '-1d', compare_of: 0, compare_style: look, ...look })];
  return { type: 'custom:echarts-ha-card', graph_span: '1d', series, series_in_graph: series, series_in_brush: [], ...extra } as unknown as ChartCardConfig;
};
const drawn = (card: ChartCardConfig) => {
  const points = [[START, 10], [START + 3600e3, 12]];
  const data = {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff9800', '#888888'],
    brushColors: [],
    series: [points, points],
    brushSeries: [],
    candles: [[], []],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 86400e3,
  } as unknown as ChartRenderData;
  const { series } = buildChartOption(card, hass, undefined, data);
  return [0, 1].map((index) => series.find(({ id }: { id: string }) => id === `main-${index}`));
};
const LOOK = { color: 'grey', opacity: 0.9, stroke_width: 2, stroke_dash: 4 };

describe('compare_styles and echarts_config', () => {
  it("come before the item of the card's list for their series, which keeps its own", () => {
    const series = [{ smooth: false, lineStyle: { color: 'red', width: 6, type: 'dotted', opacity: 0.4 } }];
    const [own, copy] = drawn(config('line', LOOK, { echarts_config: { series } }));
    expect(own.lineStyle).toEqual({ color: 'red', width: 6, type: 'dotted', opacity: 0.4 });
    expect(copy.lineStyle).toEqual({ width: 2, type: [4, 4], opacity: 0.9 });
    expect([copy.color, copy.smooth]).toEqual(['#888888', false]);
  });

  it('come before one set of options for all the series, but for what they leave out', () => {
    const [own, copy] = drawn(config('line', { stroke_width: 1 }, { echarts_config: { series: { lineStyle: { width: 5, type: [2, 2] } } } }));
    expect(own.lineStyle).toMatchObject({ width: 5, type: [2, 2] });
    expect(copy.lineStyle).toMatchObject({ width: 1, type: [2, 2] });
  });

  it('leave the opacity of the line around an area, theirs is the fill', () => {
    const own = { color: 'red', areaStyle: { color: 'red', opacity: 0.2 }, lineStyle: { opacity: 0.5 }, z: 5 };
    expect(withoutStyled(own, { color: 'grey', opacity: 0.6 }, true)).toEqual({ areaStyle: {}, lineStyle: { opacity: 0.5 }, z: 5 });
    expect(own.areaStyle).toEqual({ color: 'red', opacity: 0.2 });
    expect(withoutStyled(own, {}, true)).toEqual(own);
    expect(withoutStyled(undefined, LOOK, false)).toBeUndefined();
  });

  it('dash the lines of candles', () => {
    const [own, copy] = drawn(config('candlestick', { stroke_width: 2, stroke_dash: 4 }));
    expect(own.itemStyle.borderType).toBeUndefined();
    expect(copy.itemStyle).toMatchObject({ borderWidth: 2, borderType: [4, 4] });
  });
});

describe('the sample of a compared period in the tooltip', () => {
  const sample = (type: ChartCardSeriesConfig['type'], look: ChartCardCompareStyle) => {
    const { dash, opacity } = comparedSeries(config(type, look), ['#ff9800', '#888888'])[1] ?? {};
    return [dash, opacity];
  };

  it('is a line for a line, or the one around an area or a band', () => {
    expect(sample('line', LOOK)).toEqual([4, 0.9]);
    expect(sample('area', LOOK)).toEqual([4, undefined]);
    expect(sample('rangeArea', LOOK)).toEqual([4, undefined]);
  });

  it('is a square without a line in the chart, whatever the dash', () => {
    (['column', 'scatter', 'candlestick'] as const).forEach((type) => expect(sample(type, LOOK), type).toEqual([undefined, 0.9]));
    expect(sample('area', { ...LOOK, stroke_width: 0 })).toEqual([undefined, 0.9]);
    expect(sample('rangeArea', { opacity: 0.9, stroke_dash: 0 })).toEqual([undefined, 0.9]);
  });
});
