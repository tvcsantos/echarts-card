import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const POINTS: EntityCachePoints = [
  [START, 10],
  [START + H, 12],
];

function makeConfig(count: number, extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = Array.from(
    { length: count },
    (_, index) =>
      ({
        entity: `sensor.s${index}`,
        group_by: { func: 'raw', duration: '1h', fill: 'last' },
        index,
        show: seriesShowWithDefaults(undefined),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '2h',
    series: all,
    series_in_graph: all,
    series_in_brush: [],
    ...extra,
  } as unknown as ChartCardConfig;
}

const hass = {
  states: {},
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;

function renderData(config: ChartCardConfig): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: config.series_in_graph.map(() => '#ff0000'),
    brushColors: [],
    series: config.series_in_graph.map(() => POINTS),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 2 * H,
    now: { x: START + H, color: '#ff5722', label: 'Now' },
  };
}

// The series of the now marker, as the chart draws it
function nowOf(now: ChartCardConfig['now'], extra: Partial<ChartCardConfig> = {}, count = 3) {
  const config = makeConfig(count, { now, ...extra });
  const option = buildChartOption(config, hass, undefined, renderData(config));
  return option.series.find((s: { id: string }) => s.id === 'annotations');
}

describe('now.echarts_config', () => {
  it('leaves the marker as it was without it', () => {
    const marker = nowOf({ show: true, label: 'Now' });
    expect(marker.markLine.label.position).toBe('insideEndTop');
    expect(marker.markLine.lineStyle).toEqual({ color: '#ff5722', type: 'dashed', width: 1 });
  });

  it('is merged into the marker, keeping the options it leaves out', () => {
    const marker = nowOf({
      show: true,
      label: 'Now',
      echarts_config: {
        markLine: { label: { position: 'insideEndBottom', distance: 2 }, lineStyle: { type: 'solid', width: 2 } },
      },
    });
    expect(marker.markLine.label).toMatchObject({
      position: 'insideEndBottom',
      distance: 2,
      backgroundColor: '#ff5722',
      fontSize: 11,
    });
    expect(marker.markLine.lineStyle).toEqual({ color: '#ff5722', type: 'solid', width: 2 });
  });

  it('reaches the marker whatever the number of series', () => {
    const echarts_config = { markLine: { label: { distance: 2 } } };
    for (const count of [1, 5]) expect(nowOf({ show: true, echarts_config }, {}, count).markLine.label.distance).toBe(2);
  });

  it('keeps the place of the line, the text of its label and its id', () => {
    const marker = nowOf({
      show: true,
      label: 'Now',
      echarts_config: { id: 'mine', markLine: { data: [{ xAxis: 0 }], label: { formatter: 'other' } } },
    });
    expect(marker.id).toBe('annotations');
    expect(marker.markLine.data).toEqual([{ xAxis: START + H }]);
    expect(marker.markLine.label.formatter()).toBe('Now');
  });

  it("comes before the card's echarts_config, which still reaches the marker", () => {
    const marker = nowOf(
      { show: true, echarts_config: { markLine: { label: { distance: 2, fontSize: 14 } } } },
      { echarts_config: { series: [null, null, null, { markLine: { label: { distance: 6 } } }] } },
    );
    expect(marker.markLine.label).toMatchObject({ distance: 6, fontSize: 14 });
  });

  it("doesn't change the config it is merged from", () => {
    const echarts_config = { markLine: { label: { position: 'insideEndBottom' } } };
    nowOf({ show: true, echarts_config });
    expect(echarts_config).toEqual({ markLine: { label: { position: 'insideEndBottom' } } });
  });
});
