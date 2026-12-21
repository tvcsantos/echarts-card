import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import echarts from '../card/echarts';
import { buildChartOption, ChartRenderData, timelineHeight } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';
import { StateColors, timelineSeries, toSegments, TIMELINE_AXIS_HEIGHT, TIMELINE_ROW_HEIGHT } from '../series/timeline';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const END = START + 24 * H;

function makeConfig(series: Partial<ChartCardSeriesConfig>[]): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `binary_sensor.s${index}`,
        name: `Row ${index}`,
        group_by: { func: 'raw', duration: '1h', fill: 'last' },
        ...serie,
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    chart_type: 'timeline',
    graph_span: '24h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: [],
  } as unknown as ChartCardConfig;
}

function renderData(config: ChartCardConfig): ChartRenderData {
  const colors = new StateColors(['#ff0000', '#00ff00', '#0000ff']);
  const rows = config.series_in_graph.map((serie) => ({
    name: serie.name as string,
    segments: toSegments(
      [
        [START + 2 * H, 'on'],
        [START + 8 * H, 'off'],
        [START + 20 * H, 'on'],
      ],
      START,
      END,
    ),
  }));
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: [],
    brushColors: [],
    series: [],
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: END,
    now: { x: START + 22 * H, color: '#ff9800' },
    timeline: timelineSeries(rows, colors),
  };
}

// Home Assistant with the entities of the series, which name them
function makeHass(config: ChartCardConfig): HomeAssistant {
  const states = Object.fromEntries(
    config.series.map((serie) => [serie.entity, { entity_id: serie.entity, state: 'on', attributes: {} }]),
  );
  return { states, locale: { language: 'en', number_format: 'language', time_format: '12' } } as unknown as HomeAssistant;
}

function render(config: ChartCardConfig): string {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 600, height: timelineHeight(config) });
  try {
    chart.setOption({ ...buildChartOption(config, makeHass(config), undefined, renderData(config)), animation: false });
    return chart.renderToSVGString();
  } finally {
    chart.dispose();
  }
}

describe('timeline chart', () => {
  it('draws a bar per state of each row, in its color', () => {
    const svg = render(makeConfig([{}, {}]));
    // 3 states on 2 rows
    expect(svg.match(/fill="#ff0000"/g)?.length).toBe(4);
    expect(svg.match(/fill="#00ff00"/g)?.length).toBe(2);
  });

  it('names each row on the y-axis, in the order of the series', () => {
    const svg = render(makeConfig([{}, { name: 'Second' }]));
    expect(svg.indexOf('Row 0')).toBeGreaterThan(-1);
    expect(svg.indexOf('Row 0')).toBeLessThan(svg.indexOf('Second'));
  });

  it('writes the states on the bars with show.datalabels', () => {
    expect(render(makeConfig([{}]))).not.toMatch(/>off</);
    expect(render(makeConfig([{ show: { datalabels: true } as ChartCardSeriesConfig['show'] }]))).toMatch(/>off</);
  });

  it('merges now.echarts_config into the now marker', () => {
    const config = {
      ...makeConfig([{}]),
      now: { show: true, echarts_config: { markLine: { label: { position: 'insideEndBottom' } } } },
    };
    const option = buildChartOption(config, makeHass(config), undefined, renderData(config));
    const marker = option.series.find((s: { id: string }) => s.id === 'annotations');
    expect(marker.markLine.label.position).toBe('insideEndBottom');
    expect(marker.markLine.data).toEqual([{ xAxis: START + 22 * H }]);
  });

  describe('barWidth in echarts_config', () => {
    /** The first bar of the chart, in a row 40px high */
    const bar = (echarts_config?: object) => {
      const config = { ...makeConfig([{ show: { datalabels: true } as ChartCardSeriesConfig['show'] }]), echarts_config };
      const option = buildChartOption(config, makeHass(config), undefined, renderData(config));
      // An hour is 10px wide
      const coord = ([ts, row]: number[]) => [((ts - START) / H) * 10, row * 40 + 20];
      return option.series[0].renderItem({ dataIndex: 0, coordSys: { x: 0, width: 240 } }, { coord, size: () => [0, 40] });
    };
    const series = (barWidth: unknown) => ({ series: { barWidth } });

    it('takes 70% of the row without it, or with one that is not a size', () => {
      expect(bar().shape.height).toBe(28);
      for (const barWidth of ['auto', 0, -5, '']) expect(bar(series(barWidth)).shape.height).toBe(28);
    });

    it('is a percentage of the row or a number of px, in the middle of the row', () => {
      expect(bar(series('50%')).shape).toMatchObject({ y: 10, height: 20 });
      expect(bar(series(16)).shape).toMatchObject({ y: 12, height: 16 });
      expect(bar(series('16')).shape.height).toBe(16);
      expect(bar({ series: [{ barWidth: '50%' }] }).shape.height).toBe(20);
    });

    it('is at most the row', () => {
      expect(bar(series(100)).shape.height).toBe(40);
      expect(bar(series('150%')).shape.height).toBe(40);
    });

    it('leaves out the text of bars too thin for it', () => {
      expect(bar(series(12)).textContent).toBeDefined();
      expect(bar(series(8)).textContent).toBeUndefined();
    });
  });

  it('draws the now marker', () => {
    expect(render(makeConfig([{}]))).toMatch(/#ff9800/);
  });

  it('is a row high per series, with room for the time axis', () => {
    expect(timelineHeight(makeConfig([{}, {}, {}]))).toBe(3 * TIMELINE_ROW_HEIGHT + TIMELINE_AXIS_HEIGHT);
    expect(timelineHeight(makeConfig([]))).toBe(TIMELINE_ROW_HEIGHT + TIMELINE_AXIS_HEIGHT);
  });

  it('has no HTML legend', async () => {
    const { getLegendItems } = await import('./chart-options');
    const config = makeConfig([{}]);
    expect(getLegendItems(config, undefined, renderData(config))).toEqual([]);
  });
});
