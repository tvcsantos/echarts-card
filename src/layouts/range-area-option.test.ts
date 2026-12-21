import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData, getLegendItems } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, RangePoint } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';
import { invertRange } from '../series/range-area';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();

const BAND: RangePoint[] = [
  [START, [10, 20]],
  [START + H, [12, 25]],
  [START + 2 * H, [null, null]],
  [START + 3 * H, [8, 18]],
];

function makeConfig(series: Partial<ChartCardSeriesConfig>[]): ChartCardConfig {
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
    graph_span: '4h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: [],
  } as unknown as ChartCardConfig;
}

function makeHass(config: ChartCardConfig): HomeAssistant {
  const states = Object.fromEntries(
    config.series.map((serie) => [
      serie.entity,
      { entity_id: serie.entity, state: '42', attributes: { unit_of_measurement: '°C' } },
    ]),
  );
  return {
    states,
    locale: { language: 'en', number_format: 'language', time_format: '24' },
  } as unknown as HomeAssistant;
}

function renderData(ranges: (RangePoint[] | undefined)[], extra: Partial<ChartRenderData> = {}): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000', '#00ff00'],
    brushColors: [],
    series: ranges.map(() => []),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 4 * H,
    ranges,
    ...extra,
  };
}

describe('rangeArea series', () => {
  it('is its lower edge, and the height of the band stacked on it', () => {
    const config = makeConfig([{ type: 'rangeArea' }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([BAND]));
    const [lower, band] = option.series;
    expect(lower.id).toBe('main-0-low');
    expect(band.id).toBe('main-0');
    expect(lower.stack).toBe(band.stack);
    // a band whose lower edge goes below 0 is still drawn from that edge
    expect(lower.stackStrategy).toBe('all');
    expect(band.stackStrategy).toBe('all');
    expect(lower.name).toBe(band.name);
    expect(lower.data).toEqual([
      [START, 10],
      [START + H, 12],
      [START + 2 * H, null],
      [START + 3 * H, 8],
    ]);
    expect(band.data).toEqual([
      [START, 10],
      [START + H, 13],
      [START + 2 * H, null],
      [START + 3 * H, 10],
    ]);
    expect(band.areaStyle).toBeDefined();
    expect(lower.areaStyle).toBeUndefined();
    expect(lower.tooltip).toEqual({ show: false });
  });

  it('is drawn the right way up when inverted', () => {
    const config = makeConfig([{ type: 'rangeArea', invert: true }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([invertRange(BAND)]));
    const [lower, band] = option.series;
    expect(lower.data[0]).toEqual([START, -20]);
    expect(band.data[0]).toEqual([START, 10]);
  });

  it('shows `min - max` in the tooltip, as the config gives it', () => {
    const config = makeConfig([{ type: 'rangeArea', invert: true, float_precision: 0 }, {}]);
    const data = renderData([invertRange(BAND), undefined], {
      series: [[], [[START + H, 15]]],
    });
    const option = buildChartOption(config, makeHass(config), undefined, data);
    const html: string = option.tooltip.formatter([{ seriesId: 'main-0', value: [START + H, 13] }]);
    expect(html).toContain('12 - 25 °C');
    expect(html).toContain('15 °C');
  });

  it('keeps the other series one per series of the card', () => {
    const config = makeConfig([{}, { type: 'rangeArea' }]);
    const option = buildChartOption(
      config,
      makeHass(config),
      undefined,
      renderData([undefined, BAND], { series: [[[START, 1]], []] }),
    );
    expect(option.series.map((s: { id: string }) => s.id)).toEqual(['main-0', 'main-1-low', 'main-1']);
  });
});

describe('legend_value', () => {
  it('shows the value the card computed for raw, before_now, after_now and rangeArea series', () => {
    const config = makeConfig([
      { show: { legend_value: 'raw' } as ChartCardSeriesConfig['show'] },
      { type: 'rangeArea', float_precision: 1 },
      { show: { legend_value: 'before_now' } as ChartCardSeriesConfig['show'] },
      {},
    ]);
    const data = renderData([undefined, BAND, undefined, undefined], {
      colors: ['#f00', '#0f0', '#00f', '#000'],
      series: [[[START, 1]], [], [[START, 2]], [[START, 3]]],
      legendStates: [42, 17.25, null, undefined],
    });
    const values = getLegendItems(config, makeHass(config), data).map((item) => item.value);
    expect(values).toEqual(['42 °C', '17.3 °C', 'N/A °C', '3 °C']);
  });
});
